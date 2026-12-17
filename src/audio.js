/**
 * Pixel Turismo — Multi-Layer Web Audio API Engine & Racing Synthesizer
 * Distinct per-car harmonic profiles (19k RPM NA F1 V8/V10, Turbo F1, 4-Rotor 787B,
 * V12/Flat-6 supercars, V8/V10 muscle, JDM street & turbo), rev-limiter staccato,
 * rev-match downshift blips, exhaust crackles, BOV, and Master DynamicsCompressor.
 */

export function getEngineAudioProfile(carDef) {
  const engineType = carDef?.engineType || "i6_turbo";
  const id = carDef?.id || "";

  // Classic 1988 McLaren MP4/4 1.5L V6 Turbo F1
  if (id === "mclaren_mp4_4" || (carDef?.isOpenWheel && engineType === "v6_turbo")) {
    return {
      key: "f1_v6_turbo",
      rpmMult: 1.68,
      minFreq: 68,
      maxFreq: 380,
      h2: 1.5,
      h3: 2.0,
      h4: 3.0,
      gSub: 0.34,
      g1: 0.56,
      g2: 0.38,
      g3: 0.24,
      g4: 0.14,
      cutMin: 420,
      cutMax: 4100,
      filterQ: 1.65,
      formantFreq: 1180,
      formantGain: 4.5,
      formantQ: 2.1,
      bassGain: 3.2,
      drive: 11,
      turboWhistle: true,
      turboMaxFreq: 2450,
      turboGainScale: 0.22,
      bovStyle: "f1_turbo",
    };
  }

  switch (engineType) {
    case "f1_v8":
      // Ferrari F2007 (19,000 RPM), Brawn BGP 001 (18,000 RPM) — Celestial screaming NA V8
      return {
        key: "f1_v8",
        rpmMult: 2.45,
        minFreq: 86,
        maxFreq: 790,
        h2: 2.0,
        h3: 3.0,
        h4: 4.0,
        gSub: 0.16,
        g1: 0.58,
        g2: 0.44,
        g3: 0.34,
        g4: 0.22,
        cutMin: 560,
        cutMax: 7800,
        filterQ: 2.1,
        formantFreq: 2150,
        formantGain: 6.5,
        formantQ: 2.4,
        bassGain: 1.2,
        drive: 14,
        turboWhistle: false,
      };
    case "f1_v10":
      // Williams FW14B (14,200 RPM) — Legendary Renault V10 harmonic wail
      return {
        key: "f1_v10",
        rpmMult: 2.88,
        minFreq: 82,
        maxFreq: 710,
        h2: 2.0,
        h3: 2.5,
        h4: 4.0,
        gSub: 0.18,
        g1: 0.58,
        g2: 0.42,
        g3: 0.34,
        g4: 0.20,
        cutMin: 520,
        cutMax: 7200,
        filterQ: 2.0,
        formantFreq: 1880,
        formantGain: 6.0,
        formantQ: 2.3,
        bassGain: 1.5,
        drive: 13,
        turboWhistle: false,
      };
    case "f1_2026":
      // 2026 F1 Prototype (13,500 RPM) — V6 Hybrid + MGU-K electric whine
      return {
        key: "f1_2026",
        rpmMult: 1.92,
        minFreq: 74,
        maxFreq: 460,
        h2: 1.5,
        h3: 2.0,
        h4: 3.0,
        gSub: 0.26,
        g1: 0.56,
        g2: 0.38,
        g3: 0.26,
        g4: 0.16,
        cutMin: 460,
        cutMax: 4800,
        filterQ: 1.8,
        formantFreq: 1550,
        formantGain: 4.8,
        formantQ: 2.2,
        bassGain: 2.2,
        drive: 11,
        mgukWhine: true,
      };
    case "rotary_4":
      // Mazda 787B (9,000 RPM) — Iconic metallic 4-rotor Le Mans scream
      return {
        key: "rotary_4",
        rpmMult: 2.75,
        minFreq: 78,
        maxFreq: 440,
        h2: 1.5,
        h3: 2.667,
        h4: 4.0,
        gSub: 0.18,
        g1: 0.56,
        g2: 0.40,
        g3: 0.36,
        g4: 0.24,
        cutMin: 460,
        cutMax: 6400,
        filterQ: 2.2,
        formantFreq: 2350,
        formantGain: 6.8,
        formantQ: 2.8,
        bassGain: 1.4,
        drive: 14,
        turboWhistle: false,
      };
    case "rotary":
      // Mazda RX-7 Spirit R (8,500 RPM) — High-rev twin-rotor metallic buzz + turbo
      return {
        key: "rotary",
        rpmMult: 1.85,
        minFreq: 64,
        maxFreq: 280,
        h2: 1.333,
        h3: 2.0,
        h4: 3.0,
        gSub: 0.30,
        g1: 0.54,
        g2: 0.38,
        g3: 0.26,
        g4: 0.14,
        cutMin: 340,
        cutMax: 3400,
        filterQ: 1.75,
        formantFreq: 1620,
        formantGain: 4.5,
        formantQ: 2.4,
        bassGain: 3.0,
        drive: 11,
        turboWhistle: true,
        turboMaxFreq: 1850,
        turboGainScale: 0.14,
      };
    case "v12_na":
      // McLaren F1 LM, Zonda C12, CLK GTR, Countach — Soaring exotic V12
      return {
        key: "v12_na",
        rpmMult: 2.15,
        minFreq: 66,
        maxFreq: 325,
        h2: 1.5,
        h3: 2.0,
        h4: 3.0,
        gSub: 0.28,
        g1: 0.56,
        g2: 0.40,
        g3: 0.26,
        g4: 0.16,
        cutMin: 360,
        cutMax: 4100,
        filterQ: 1.65,
        formantFreq: 1420,
        formantGain: 4.8,
        formantQ: 2.0,
        bassGain: 2.8,
        drive: 11,
        turboWhistle: false,
      };
    case "flat6_na":
      // Porsche 911 GT3 RS (9,000 RPM) — Metallic motorsport flat-6 howl
      return {
        key: "flat6_na",
        rpmMult: 1.72,
        minFreq: 60,
        maxFreq: 270,
        h2: 1.5,
        h3: 2.0,
        h4: 3.0,
        gSub: 0.32,
        g1: 0.56,
        g2: 0.38,
        g3: 0.26,
        g4: 0.14,
        cutMin: 320,
        cutMax: 3500,
        filterQ: 1.6,
        formantFreq: 1320,
        formantGain: 4.2,
        formantQ: 2.0,
        bassGain: 3.4,
        drive: 10,
        turboWhistle: false,
      };
    case "v6_na":
      // Honda NSX Type R (8,400 RPM) — VTEC NA V6 sing
      return {
        key: "v6_na",
        rpmMult: 1.58,
        minFreq: 56,
        maxFreq: 235,
        h2: 1.5,
        h3: 2.0,
        h4: 3.0,
        gSub: 0.36,
        g1: 0.54,
        g2: 0.36,
        g3: 0.22,
        g4: 0.10,
        cutMin: 290,
        cutMax: 2800,
        filterQ: 1.5,
        formantFreq: 1150,
        formantGain: 3.6,
        formantQ: 1.8,
        bassGain: 4.0,
        drive: 9,
        turboWhistle: false,
      };
    case "v10_na":
    case "v8_na":
      // Dodge Viper GTS V10, Ford GT40 V8 — Deep muscular thunder
      return {
        key: engineType,
        rpmMult: 1.18,
        minFreq: 42,
        maxFreq: 165,
        h2: 1.5,
        h3: 1.25,
        h4: 2.0,
        gSub: 0.62,
        g1: 0.56,
        g2: 0.30,
        g3: 0.18,
        g4: 0.05,
        cutMin: 240,
        cutMax: 1550,
        filterQ: 1.15,
        formantFreq: 460,
        formantGain: 3.2,
        formantQ: 1.4,
        bassGain: 6.2,
        drive: 9,
        turboWhistle: false,
      };
    case "v8_turbo":
      // Ferrari F8 Tributo, F40, Toyota GT-One — Punchy twin-turbo V8
      return {
        key: "v8_turbo",
        rpmMult: 1.42,
        minFreq: 50,
        maxFreq: 210,
        h2: 1.5,
        h3: 2.0,
        h4: 2.5,
        gSub: 0.46,
        g1: 0.55,
        g2: 0.34,
        g3: 0.20,
        g4: 0.08,
        cutMin: 270,
        cutMax: 2350,
        filterQ: 1.35,
        formantFreq: 860,
        formantGain: 3.2,
        formantQ: 1.7,
        bassGain: 5.0,
        drive: 10,
        turboWhistle: true,
        turboMaxFreq: 1780,
        turboGainScale: 0.13,
      };
    case "i4_na": {
      // AE86, MX-5, BMW M3 E30, Honda Civic EK9 (VTEC 8,900 RPM)
      const isVtec = id === "honda_civic_ek9";
      return {
        key: isVtec ? "i4_vtec" : "i4_na",
        rpmMult: isVtec ? 1.48 : 1.28,
        minFreq: 48,
        maxFreq: isVtec ? 230 : 185,
        h2: 1.5,
        h3: 2.0,
        h4: 3.0,
        gSub: isVtec ? 0.40 : 0.48,
        g1: 0.55,
        g2: 0.34,
        g3: isVtec ? 0.22 : 0.16,
        g4: isVtec ? 0.10 : 0.04,
        cutMin: 255,
        cutMax: isVtec ? 2250 : 1520,
        filterQ: isVtec ? 1.45 : 1.25,
        formantFreq: isVtec ? 980 : 620,
        formantGain: isVtec ? 3.5 : 2.6,
        formantQ: 1.6,
        bassGain: isVtec ? 4.4 : 5.4,
        drive: 9,
        turboWhistle: false,
      };
    }
    case "boxer_turbo":
      // Subaru Impreza 22B — Deep uneven boxer rumble + turbo
      return {
        key: "boxer_turbo",
        rpmMult: 1.18,
        minFreq: 44,
        maxFreq: 175,
        h2: 1.46,
        h3: 1.96,
        h4: 2.5,
        gSub: 0.58,
        g1: 0.54,
        g2: 0.32,
        g3: 0.14,
        g4: 0.04,
        cutMin: 245,
        cutMax: 1380,
        filterQ: 1.2,
        formantFreq: 480,
        formantGain: 3.0,
        formantQ: 1.5,
        bassGain: 6.0,
        drive: 9,
        turboWhistle: true,
        turboMaxFreq: 1680,
        turboGainScale: 0.12,
      };
    case "i4_turbo":
      // Evo VI, Delta HF, Silvia S15
      return {
        key: "i4_turbo",
        rpmMult: 1.26,
        minFreq: 46,
        maxFreq: 182,
        h2: 1.5,
        h3: 2.0,
        h4: 2.5,
        gSub: 0.52,
        g1: 0.54,
        g2: 0.32,
        g3: 0.15,
        g4: 0.05,
        cutMin: 250,
        cutMax: 1480,
        filterQ: 1.25,
        formantFreq: 580,
        formantGain: 2.8,
        formantQ: 1.6,
        bassGain: 5.6,
        drive: 9,
        turboWhistle: true,
        turboMaxFreq: 1720,
        turboGainScale: 0.13,
      };
    case "i6_turbo":
    case "v6_turbo":
    default:
      // GT-R R34/R35, Supra A80, XJ220 — Deep silky I6/V6 turbo growl
      return {
        key: engineType,
        rpmMult: 1.34,
        minFreq: 48,
        maxFreq: 198,
        h2: 1.5,
        h3: 2.0,
        h4: 2.5,
        gSub: 0.50,
        g1: 0.55,
        g2: 0.34,
        g3: 0.16,
        g4: 0.05,
        cutMin: 255,
        cutMax: 1650,
        filterQ: 1.3,
        formantFreq: 680,
        formantGain: 3.0,
        formantQ: 1.6,
        bassGain: 5.5,
        drive: 9,
        turboWhistle: true,
        turboMaxFreq: 1760,
        turboGainScale: 0.13,
      };
  }
}

/**
 * Pure helper computing instantaneous pitch, harmonics, and filter cutoff
 * from car definition, live RPM, throttle load, and downshift blip factor.
 */
export function computeEngineAudioParams(carDef, rpm, throttle = 0, blipBoost = 0) {
  const prof = getEngineAudioProfile(carDef);
  const redline = Math.max(4000, carDef?.redlineRPM || 8000);
  const safeRpm = Math.max(850, rpm || 1100);
  const rpmFrac = Math.max(0.06, Math.min(1.06, safeRpm / redline));
  const load = Math.max(0, Math.min(1, throttle || 0));

  const rawFreq = (safeRpm / 60) * prof.rpmMult * (1 + blipBoost);
  const baseFreq = Math.max(prof.minFreq, Math.min(prof.maxFreq * 1.12, rawFreq));

  // Lowpass opens progressively with RPM and throttle load
  const cutProgress = Math.pow(rpmFrac, 1.15) * (0.58 + load * 0.42);
  const cutoff = Math.min(9200, prof.cutMin + (prof.cutMax - prof.cutMin) * cutProgress);

  // Formant shifts subtly upward at high RPM to emulate exhaust pipe resonance
  const formantFreq = prof.formantFreq * (0.82 + rpmFrac * 0.34);

  return {
    profile: prof,
    rpmFrac,
    baseFreq,
    subFreq: baseFreq * 0.5,
    h2Freq: baseFreq * prof.h2,
    h3Freq: baseFreq * prof.h3,
    h4Freq: baseFreq * prof.h4,
    cutoff,
    formantFreq,
  };
}

export class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.75;
    this.bgmEnabled = true;
    this.engineActive = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.unlocked = false;
    this.shiftCutUntil = 0;
    this.blipUntil = 0;
    this.blipStrength = 0;
    this.lastCrashAt = -1;
    this.lastBovAt = -1;
    this.lastCrackleAt = -1;
    this.prevThrottle = 0;
    this._currentDriveAmount = 10;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this._setupEngineNodes();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.unlocked && this.ctx) {
      try {
        // Silent 1-sample warm-up unlocks audio playback on iOS Safari
        const buf = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
        this.unlocked = true;
      } catch (_) {}
    }
    return this.ctx;
  }

  _makeSaturationCurve(amount = 10) {
    const n = 256;
    const curve = new Float32Array(n);
    const k = amount;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  _setupEngineNodes() {
    const ctx = this.ctx;

    // Master limiter / compressor prevents clipping during 19k RPM multi-layer screams + FX
    this.masterCompressor = ctx.createDynamicsCompressor();
    this.masterCompressor.threshold.value = -14;
    this.masterCompressor.knee.value = 18;
    this.masterCompressor.ratio.value = 6;
    this.masterCompressor.attack.value = 0.004;
    this.masterCompressor.release.value = 0.12;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this._effectiveMasterGain();
    this.masterCompressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Pre-computed 1.5s white noise buffer shared across screech, gravel, BOV, backfire & collision
    const bufLen = Math.floor(ctx.sampleRate * 1.5);
    this.noiseBuffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    // 5-oscillator engine synth -> WaveShaper -> Dynamic Lowpass -> Formant EQ -> Bass Shelf -> Engine Gain
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineDrive = ctx.createWaveShaper();
    this.engineDrive.curve = this._makeSaturationCurve(10);
    this.engineDrive.oversample = "2x";

    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 380;
    this.engineFilter.Q.value = 1.4;

    this.engineFormant = ctx.createBiquadFilter();
    this.engineFormant.type = "peaking";
    this.engineFormant.frequency.value = 1200;
    this.engineFormant.Q.value = 2.0;
    this.engineFormant.gain.value = 3.0;

    this.engineBassBoost = ctx.createBiquadFilter();
    this.engineBassBoost.type = "lowshelf";
    this.engineBassBoost.frequency.value = 120;
    this.engineBassBoost.gain.value = 4.5;

    this.oscSub = ctx.createOscillator();
    this.osc1 = ctx.createOscillator();
    this.osc2 = ctx.createOscillator();
    this.osc3 = ctx.createOscillator();
    this.osc4 = ctx.createOscillator();

    this.oscSub.type = "triangle";
    this.osc1.type = "sawtooth";
    this.osc2.type = "sawtooth";
    this.osc3.type = "sawtooth";
    this.osc4.type = "triangle";

    this.gainSub = ctx.createGain();
    this.gain1 = ctx.createGain();
    this.gain2 = ctx.createGain();
    this.gain3 = ctx.createGain();
    this.gain4 = ctx.createGain();

    this.gainSub.gain.value = 0.35;
    this.gain1.gain.value = 0.55;
    this.gain2.gain.value = 0.35;
    this.gain3.gain.value = 0.20;
    this.gain4.gain.value = 0.08;

    this.oscSub.connect(this.gainSub);
    this.osc1.connect(this.gain1);
    this.osc2.connect(this.gain2);
    this.osc3.connect(this.gain3);
    this.osc4.connect(this.gain4);

    this.gainSub.connect(this.engineDrive);
    this.gain1.connect(this.engineDrive);
    this.gain2.connect(this.engineDrive);
    this.gain3.connect(this.engineDrive);
    this.gain4.connect(this.engineDrive);

    this.engineDrive.connect(this.engineFilter);
    this.engineFilter.connect(this.engineFormant);
    this.engineFormant.connect(this.engineBassBoost);
    this.engineBassBoost.connect(this.engineGain);
    this.engineGain.connect(this.masterCompressor);

    this.oscSub.start();
    this.osc1.start();
    this.osc2.start();
    this.osc3.start();
    this.osc4.start();

    // Turbo spool whistle / 2026 F1 MGU-K electric whine
    this.whineOsc = ctx.createOscillator();
    this.whineOsc.type = "sine";
    this.whineGain = ctx.createGain();
    this.whineGain.gain.value = 0;
    this.whineOsc.connect(this.whineGain);
    this.whineGain.connect(this.masterCompressor);
    this.whineOsc.start();

    // Tire screech & gravel rumble loop
    this.screechSrc = ctx.createBufferSource();
    this.screechSrc.buffer = this.noiseBuffer;
    this.screechSrc.loop = true;
    this.screechFilter = ctx.createBiquadFilter();
    this.screechFilter.type = "bandpass";
    this.screechFilter.frequency.value = 1020;
    this.screechFilter.Q.value = 1.9;
    this.screechGain = ctx.createGain();
    this.screechGain.gain.value = 0;
    this.screechSrc.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.masterCompressor);
    this.screechSrc.start();
  }

  _effectiveMasterGain() {
    return this.muted ? 0 : Math.max(0, Math.min(1, this.volume)) * 0.46;
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this._effectiveMasterGain(), this.ctx.currentTime, 0.03);
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol)));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this._effectiveMasterGain(), this.ctx.currentTime, 0.03);
    }
  }

  startEngine() {
    this.ensureContext();
    this.engineActive = true;
    this.prevThrottle = 0;
  }

  stopEngine() {
    this.engineActive = false;
    if (!this.ctx || !this.engineGain) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(0, t, 0.04);
    this.whineGain.gain.setTargetAtTime(0, t, 0.04);
    this.screechGain.gain.setTargetAtTime(0, t, 0.04);
  }

  updateEngine(car) {
    if (!this.engineActive || !this.ctx || !car) return;

    // One-shot mechanical events synced tightly to physics frame
    if (car.pendingShift) {
      this.triggerShift(car.pendingShift, car);
      car.pendingShift = 0;
    }
    if (car.pendingBOV > 0) {
      this.triggerBlowOff(car.pendingBOV, car.def);
      car.pendingBOV = 0;
    }
    if (car.pendingCollision > 0) {
      this.triggerCollision(car.pendingCollision);
      car.pendingCollision = 0;
    }

    if (this.muted) return;
    const t = this.ctx.currentTime;
    const load = car.throttleInput ?? 0;

    // Downshift rev-match pitch blip envelope
    let blipBoost = 0;
    if (t < this.blipUntil) {
      const rem = (this.blipUntil - t) / 0.14;
      blipBoost = this.blipStrength * Math.max(0, Math.min(1, rem));
    }

    const params = computeEngineAudioParams(car.def, car.rpm, load, blipBoost);
    const prof = params.profile;
    const rpmFrac = params.rpmFrac;

    // Lift-off exhaust crackle / turbo BOV when snapping off throttle at high RPM
    if (this.prevThrottle > 0.55 && load < 0.12 && rpmFrac > 0.60 && Math.abs(car.speed) > 12) {
      if (prof.turboWhistle) {
        this.triggerBlowOff(Math.max(0.5, car.boostPressure || 0.6), car.def);
      }
      if (t - this.lastCrackleAt > 0.42 && Math.random() < 0.55) {
        this.lastCrackleAt = t;
        this.triggerBackfire(0.45 + rpmFrac * 0.35);
      }
    }
    this.prevThrottle = load;

    // Update WaveShaper saturation curve if engine character changed
    if (prof.drive !== this._currentDriveAmount) {
      this._currentDriveAmount = prof.drive;
      this.engineDrive.curve = this._makeSaturationCurve(prof.drive);
    }

    // Frequency tracking (tight 16ms time constant so shifts & blips snap accurately)
    this.oscSub.frequency.setTargetAtTime(params.subFreq, t, 0.016);
    this.osc1.frequency.setTargetAtTime(params.baseFreq, t, 0.016);
    this.osc2.frequency.setTargetAtTime(params.h2Freq, t, 0.016);
    this.osc3.frequency.setTargetAtTime(params.h3Freq, t, 0.016);
    this.osc4.frequency.setTargetAtTime(params.h4Freq, t, 0.016);

    // Harmonic mix rises dynamically toward redline (screams open up at high RPM!)
    const highRevBloom = 0.4 + 0.6 * Math.pow(rpmFrac, 1.25);
    this.gainSub.gain.setTargetAtTime(prof.gSub * (1.12 - rpmFrac * 0.25), t, 0.03);
    this.gain1.gain.setTargetAtTime(prof.g1, t, 0.03);
    this.gain2.gain.setTargetAtTime(prof.g2 * (0.7 + 0.3 * rpmFrac), t, 0.03);
    this.gain3.gain.setTargetAtTime(prof.g3 * highRevBloom, t, 0.03);
    this.gain4.gain.setTargetAtTime(prof.g4 * Math.pow(rpmFrac, 1.5), t, 0.03);

    // Dynamic Low-pass, Formant EQ & Bass Shelf
    this.engineFilter.frequency.setTargetAtTime(params.cutoff, t, 0.02);
    this.engineFilter.Q.setTargetAtTime(prof.filterQ + load * 0.45, t, 0.035);
    this.engineFormant.frequency.setTargetAtTime(params.formantFreq, t, 0.03);
    this.engineFormant.Q.setTargetAtTime(prof.formantQ, t, 0.04);
    this.engineFormant.gain.setTargetAtTime(prof.formantGain * (0.45 + 0.55 * rpmFrac), t, 0.035);
    this.engineBassBoost.gain.setTargetAtTime(prof.bassGain, t, 0.04);

    // Shift ignition cut + high-frequency staccato Rev Limiter bounce ("da-da-da-da")
    const isCutting = t < this.shiftCutUntil;
    const onLimiter = (car.revLimiterTimer > 0 || (rpmFrac >= 0.992 && load > 0.45)) && !isCutting;
    let limiterMult = 1.0;
    if (onLimiter) {
      const limiterHz = prof.key.startsWith("f1_") ? 22 : 16;
      limiterMult = Math.sin(t * Math.PI * 2 * limiterHz) > -0.15 ? 1.05 : 0.20;
    }

    const baseEngGain = 0.13 + rpmFrac * 0.14 + load * 0.07;
    const targetEngGain = isCutting ? 0.035 : baseEngGain * limiterMult;
    this.engineGain.gain.setTargetAtTime(targetEngGain, t, isCutting || onLimiter ? 0.008 : 0.024);

    // Turbo spool whistle (boost-tracked) or 2026 F1 MGU-K electric whine
    if (prof.mgukWhine) {
      const whineFreq = Math.min(2200, 520 + rpmFrac * 1250 + (car.momActive ? 320 : 0));
      const whineVol = Math.min(baseEngGain * 0.18, car.momActive ? 0.038 : 0.012 + rpmFrac * 0.014);
      this.whineOsc.frequency.setTargetAtTime(whineFreq, t, 0.025);
      this.whineGain.gain.setTargetAtTime(whineVol, t, 0.025);
    } else if (prof.turboWhistle) {
      const boost = Math.max(0, car.boostPressure || 0);
      const maxF = prof.turboMaxFreq || 1800;
      const scale = prof.turboGainScale || 0.13;
      const whineFreq = Math.min(maxF, 680 + boost * (maxF - 820) + rpmFrac * 220);
      const whineVol = boost > 0.15 ? Math.min(baseEngGain * scale, (boost - 0.15) * 0.038) : 0;
      this.whineOsc.frequency.setTargetAtTime(whineFreq, t, 0.03);
      this.whineGain.gain.setTargetAtTime(whineVol, t, 0.03);
    } else {
      this.whineGain.gain.setTargetAtTime(0, t, 0.04);
    }

    // Tire scrub / gravel rumble / kerb buzz
    const spd = Math.abs(car.speed);
    if (car.onGravel && spd > 5) {
      this.screechFilter.frequency.setTargetAtTime(320 + Math.min(360, spd * 7), t, 0.03);
      this.screechFilter.Q.setTargetAtTime(1.4, t, 0.03);
      this.screechGain.gain.setTargetAtTime(Math.min(0.14, spd * 0.004), t, 0.03);
    } else if (car.slipRatio > 0.24 && spd > 6) {
      this.screechFilter.frequency.setTargetAtTime(920 + Math.min(260, car.slipRatio * 240), t, 0.03);
      this.screechFilter.Q.setTargetAtTime(1.9, t, 0.03);
      this.screechGain.gain.setTargetAtTime(Math.min(0.085, (car.slipRatio - 0.24) * 0.14), t, 0.03);
    } else if (car.onKerb && spd > 10) {
      this.screechFilter.frequency.setTargetAtTime(180, t, 0.02);
      this.screechFilter.Q.setTargetAtTime(2.0, t, 0.02);
      this.screechGain.gain.setTargetAtTime(0.045, t, 0.02);
    } else {
      this.screechGain.gain.setTargetAtTime(0, t, 0.04);
    }
  }

  triggerShift(direction, car) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const shiftTime = car?.tunedPhysics?.shiftTime ?? car?.def?.physics?.shiftTime ?? 0.14;
    const prof = getEngineAudioProfile(car?.def);

    if (direction > 0) {
      // Ignition/clutch fuel-cut scaled to the car's gearbox speed + exhaust pop
      const cutDur = Math.max(0.028, Math.min(0.18, shiftTime * 0.65));
      this.shiftCutUntil = t + cutDur;
      if (prof.turboWhistle && (car?.boostPressure || 0) > 0.35) {
        this.triggerBlowOff(car.boostPressure, car.def);
      }
      if (car && car.rpm > car.def.redlineRPM * 0.68) {
        this.triggerBackfire(0.75);
      }
    } else if (direction < 0) {
      // Crisp downshift rev-match pitch blip + exhaust crackle
      this.blipUntil = t + 0.14;
      this.blipStrength = prof.key.startsWith("f1_") ? 0.18 : 0.13;
      this.triggerBackfire(0.62);
    }
  }

  triggerBackfire(strength = 0.7) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(260 + Math.random() * 180, t);
    bp.Q.value = 1.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.20 * strength, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterCompressor || this.masterGain);
    src.start(t, Math.random() * 0.4, 0.15);
  }

  triggerBlowOff(pressure = 0.6, carDef = null) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    if (t - this.lastBovAt < 0.32) return;
    this.lastBovAt = t;

    const isF1Turbo = carDef?.id === "mclaren_mp4_4";
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(isF1Turbo ? 2100 : 1550, t);
    bp.frequency.exponentialRampToValueAtTime(isF1Turbo ? 780 : 620, t + 0.16);
    bp.Q.value = isF1Turbo ? 2.8 : 1.9;

    const g = this.ctx.createGain();
    const peak = (isF1Turbo ? 0.068 : 0.048) * Math.min(1, pressure);
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterCompressor || this.masterGain);
    src.start(t, Math.random() * 0.5, 0.18);
  }

  triggerCollision(strength = 0.6) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    if (t - this.lastCrashAt < 0.18) return;
    this.lastCrashAt = t;

    const amp = Math.max(0.25, Math.min(1.0, strength));

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.18);
    og.gain.setValueAtTime(0.30 * amp, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(og);
    og.connect(this.masterCompressor || this.masterGain);
    osc.start(t);
    osc.stop(t + 0.21);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1800, t);
    lp.frequency.exponentialRampToValueAtTime(420, t + 0.22);

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.24 * amp, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.masterCompressor || this.masterGain);
    src.start(t, Math.random() * 0.4, 0.25);
  }

  playBeep(freq = 520, dur = 0.14, type = "square") {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.masterCompressor || this.masterGain || ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  startMenuBGM() {
    if (this.bgmTimer || !this.bgmEnabled) return;
    this.ensureContext();
    const chords = [
      [164.81, 196.0, 246.94, 293.66, 369.99],
      [110.0, 220.0, 277.18, 329.63, 392.0],
      [146.83, 174.61, 220.0, 261.63, 329.63],
      [98.0, 196.0, 246.94, 293.66, 329.63],
    ];
    this.bgmTimer = setInterval(() => {
      if (!this.ctx || this.muted || !this.bgmEnabled || this.engineActive) return;
      if (this.ctx.state !== "running") return;
      const chord = chords[this.bgmStep % chords.length];
      this.bgmStep++;
      const t = this.ctx.currentTime;
      chord.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.05 : 0.025, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.45);
        osc.connect(g);
        g.connect(this.masterCompressor || this.masterGain || this.ctx.destination);
        osc.start(t);
        osc.stop(t + 1.5);
      });
    }, 1500);
  }

  stopMenuBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
