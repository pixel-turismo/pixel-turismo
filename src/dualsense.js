/**
 * Pixel Turismo — Experimental PS5 DualSense Adaptive Triggers (WebHID)
 * Supports both USB (Report 0x02, 47B) and Bluetooth (Report 0x31, 77B + IEEE CRC32).
 * Gracefully degrades on browsers without WebHID (Safari, iOS, Firefox) with zero errors.
 */

export const DUALSENSE_FILTERS = [
  { vendorId: 0x054c, productId: 0x0ce6 }, // DualSense
  { vendorId: 0x054c, productId: 0x0df2 }, // DualSense Edge
];

// Precompute standard IEEE 802.3 CRC-32 table (polynomial 0xEDB88320)
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

/**
 * Computes Bluetooth HID CRC32 for DualSense Output Report 0x31.
 * Seed bytes are [0xA2, 0x31] followed by payload[0..72].
 */
export function computeDualSenseBluetoothCRC32(payload77) {
  let crc = 0xffffffff;
  const feed = (byte) => {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  };
  feed(0xa2);
  feed(0x31);
  for (let i = 0; i < 73; i++) {
    feed(payload77[i] & 0xff);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Encodes an 11-byte DualSense trigger block:
 * - Off mode (0x05): zero resistance
 * - Progressive 10-zone Feedback (0x21): rubber-band style increasing tension across travel
 */
export function encodeTriggerOff() {
  const b = new Uint8Array(11);
  b[0] = 0x05;
  return b;
}

export function encodeProgressiveTrigger(startZone = 1, endZone = 9, startStrength = 1, endStrength = 6) {
  const b = new Uint8Array(11);
  const sZ = Math.max(0, Math.min(9, Math.round(startZone)));
  const eZ = Math.max(sZ, Math.min(9, Math.round(endZone)));
  let activeZones = 0;
  let forceLow = 0;  // bits 0..23
  let forceHigh = 0; // bits 24..29

  for (let z = sZ; z <= eZ; z++) {
    const t = eZ === sZ ? 1 : (z - sZ) / (eZ - sZ);
    const strength = Math.max(0, Math.min(7, Math.round(startStrength + (endStrength - startStrength) * t)));
    if (strength > 0) {
      activeZones |= 1 << z;
      const bitPos = z * 3;
      if (bitPos < 24) {
        forceLow |= (strength & 0x7) << bitPos;
        if (bitPos + 3 > 24) {
          forceHigh |= (strength & 0x7) >>> (24 - bitPos);
        }
      } else {
        forceHigh |= (strength & 0x7) << (bitPos - 24);
      }
    }
  }

  if (activeZones === 0) return encodeTriggerOff();
  b[0] = 0x21; // 10-zone feedback (supported on USB + BT + Edge)
  b[1] = activeZones & 0xff;
  b[2] = (activeZones >>> 8) & 0x03;
  b[3] = forceLow & 0xff;
  b[4] = (forceLow >>> 8) & 0xff;
  b[5] = (forceLow >>> 16) & 0xff;
  b[6] = forceHigh & 0x3f;
  return b;
}

/**
 * Builds the USB (Report 0x02, 47B) or Bluetooth (Report 0x31, 77B with CRC32) packet.
 */
export function buildDualSenseReport(transport, r2Block, l2Block) {
  const usb = new Uint8Array(47);
  usb[0] = 0x0c; // valid_flag0: bit2 = R2 trigger (0x04), bit3 = L2 trigger (0x08)
  usb[1] = 0x00;
  for (let i = 0; i < 11; i++) {
    usb[10 + i] = r2Block[i] || 0;
    usb[21 + i] = l2Block[i] || 0;
  }

  if (transport === "bluetooth") {
    const bt = new Uint8Array(77);
    bt[0] = 0x02; // DualSense BT output tag
    bt.set(usb, 1);
    const crc = computeDualSenseBluetoothCRC32(bt);
    bt[73] = crc & 0xff;
    bt[74] = (crc >>> 8) & 0xff;
    bt[75] = (crc >>> 16) & 0xff;
    bt[76] = (crc >>> 24) & 0xff;
    return { reportId: 0x31, data: bt };
  }

  return { reportId: 0x02, data: usb };
}

export function isWebHIDSupported() {
  return (
    typeof navigator !== "undefined" &&
    !!navigator.hid &&
    typeof navigator.hid.requestDevice === "function"
  );
}

export function detectDualSenseTransport(device) {
  if (!device || !Array.isArray(device.collections)) return "usb";
  let hasBt31 = false;
  let hasUsb02 = false;
  for (const col of device.collections) {
    for (const rep of col.outputReports || []) {
      if (rep.reportId === 0x31) hasBt31 = true;
      if (rep.reportId === 0x02) hasUsb02 = true;
    }
    for (const rep of col.inputReports || []) {
      if (rep.reportId === 0x31) hasBt31 = true;
    }
  }
  if (hasBt31 && !hasUsb02) return "bluetooth";
  if (hasUsb02) return "usb";
  return hasBt31 ? "bluetooth" : "usb";
}

export class DualSenseController {
  constructor(onStatusChange = null) {
    this.device = null;
    this.transport = null; // "usb" | "bluetooth" | null
    this.enabled = true;
    this.onStatusChange = onStatusChange;
    this._lastSig = "";
    this._lastSendMs = 0;
    this._sending = false;
    this._boundDisconnect = (e) => {
      if (this.device && e.device === this.device) {
        this._handleDisconnect();
      }
    };
    if (isWebHIDSupported() && typeof navigator.hid.addEventListener === "function") {
      navigator.hid.addEventListener("disconnect", this._boundDisconnect);
    }
  }

  isSupported() {
    return isWebHIDSupported();
  }

  isConnected() {
    return !!(this.device && this.device.opened);
  }

  getStatusText() {
    if (!this.isSupported()) return "瀏覽器不支援 WebHID（僅限電腦 Chrome / Edge）";
    if (!this.isConnected()) return "未連接";
    return this.transport === "bluetooth" ? "已連接藍牙 (BT 0x31)" : "已連接 USB (0x02)";
  }

  _notify() {
    if (typeof this.onStatusChange === "function") {
      try {
        this.onStatusChange(this.getStatusText(), this.isConnected(), this.transport);
      } catch (_) {}
    }
  }

  async connect() {
    if (!this.isSupported()) {
      this._notify();
      return false;
    }
    try {
      const devices = await navigator.hid.requestDevice({ filters: DUALSENSE_FILTERS });
      if (!devices || devices.length === 0) return false;
      const dev = devices[0];
      if (!dev.opened) {
        await dev.open();
      }
      this.device = dev;
      this.transport = detectDualSenseTransport(dev);
      this._lastSig = "";
      await this.resetTriggers(true);
      this._notify();
      return true;
    } catch (_) {
      this._notify();
      return false;
    }
  }

  async disconnect() {
    if (!this.device) return;
    const dev = this.device;
    try {
      await this.resetTriggers(true);
    } catch (_) {}
    try {
      if (dev.opened) await dev.close();
    } catch (_) {}
    this._handleDisconnect();
  }

  _handleDisconnect() {
    this.device = null;
    this.transport = null;
    this._lastSig = "";
    this._notify();
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
    if (!this.enabled && this.isConnected()) {
      this.resetTriggers(true);
    }
    this._notify();
  }

  async _sendTriggerBlocks(r2Block, l2Block, sig, force = false) {
    if (!this.isConnected()) return false;
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (!force && (sig === this._lastSig || now - this._lastSendMs < 75 || this._sending)) {
      return false;
    }
    this._sending = true;
    this._lastSendMs = now;
    this._lastSig = sig;
    try {
      const { reportId, data } = buildDualSenseReport(this.transport || "usb", r2Block, l2Block);
      await this.device.sendReport(reportId, data);
      this._sending = false;
      return true;
    } catch (_) {
      this._sending = false;
      // Silently degrade back to standard Gamepad API on error/disconnect
      if (this.device && !this.device.opened) {
        this._handleDisconnect();
      }
      return false;
    }
  }

  async resetTriggers(force = false) {
    const off = encodeTriggerOff();
    return this._sendTriggerBlocks(off, off, "off", force);
  }

  /**
   * Dynamically updates R2 (progressive throttle tension) and L2 (firmer progressive trail-brake tension).
   */
  updateDrivingTriggers(car) {
    if (!this.isConnected() || !this.enabled || !car) return;

    const rpmFrac = Math.max(0, Math.min(1, (car.rpm || 1000) / (car.def?.redlineRPM || 8000)));
    const wheelspin = Math.max(0, Math.min(1, car.wheelspin || 0));
    const spdNorm = Math.max(0, Math.min(1, Math.abs(car.speed || 0) / 70));

    // R2: rubber-band progressive tension (light start -> firm end; slightly looser on wheelspin, taut at high RPM)
    const r2Start = 1;
    const r2End = Math.max(3, Math.min(6, Math.round(4 + rpmFrac * 1.6 - wheelspin * 1.5)));

    // L2: firmer progressive trail-braking resistance (scales slightly with speed for heavy braking zones)
    const l2Start = 2;
    const l2End = Math.max(5, Math.min(7, Math.round(5 + spdNorm * 2)));

    const sig = `drive:${r2Start}-${r2End}:${l2Start}-${l2End}`;
    if (sig === this._lastSig) return;

    const r2 = encodeProgressiveTrigger(1, 9, r2Start, r2End);
    const l2 = encodeProgressiveTrigger(1, 9, l2Start, l2End);
    this._sendTriggerBlocks(r2, l2, sig, false);
  }
}
