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
    case "v10_highrev":
      // Lexus LFA (9,000 RPM Yamaha V10) & Porsche Carrera GT (8,400 RPM Le Mans V10) — Angelic high-rev V10 wail
      return {
        key: "v10_highrev",
        rpmMult: 2.34,
        minFreq: 72,
        maxFreq: 420,
        h2: 2.0,
        h3: 2.5,
        h4: 3.0,
        gSub: 0.22,
        g1: 0.58,
        g2: 0.42,
        g3: 0.32,
        g4: 0.18,
        cutMin: 400,
        cutMax: 5400,
        filterQ: 1.9,
        formantFreq: 1760,
        formantGain: 5.6,
        formantQ: 2.3,
        bassGain: 2.2,
        drive: 12,
        turboWhistle: false,
      };
    case "i6_na":
      // Nissan Fairlady Z (S30 / 240Z) — Classic L24 carbureted straight-six mechanical rasp
      return {
        key: "i6_na",
        rpmMult: 1.46,
        minFreq: 52,
        maxFreq: 215,
        h2: 1.5,
        h3: 2.0,
        h4: 3.0,
        gSub: 0.42,
        g1: 0.56,
        g2: 0.36,
        g3: 0.20,
        g4: 0.08,
        cutMin: 270,
        cutMax: 2150,
        filterQ: 1.4,
        formantFreq: 880,
        formantGain: 3.4,
        formantQ: 1.7,
        bassGain: 4.5,
        drive: 10,
        turboWhistle: false,
      };
    case "i5_turbo":
      // Audi Sport quattro (B2) — Signature Group B 5-cylinder uneven harmonic warble + turbo boost
      return {
        key: "i5_turbo",
        rpmMult: 1.38,
        minFreq: 48,
        maxFreq: 205,
        h2: 1.25,
        h3: 2.5,
        h4: 3.0,
        gSub: 0.46,
        g1: 0.56,
        g2: 0.38,
        g3: 0.24,
        g4: 0.09,
        cutMin: 265,
        cutMax: 2100,
        filterQ: 1.45,
        formantFreq: 760,
        formantGain: 3.6,
        formantQ: 1.8,
        bassGain: 5.0,
        drive: 10,
        turboWhistle: true,
        turboMaxFreq: 1780,
        turboGainScale: 0.15,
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
      // AE86, MX-5, BMW M3 E30, Honda Civic EK9 & Honda S2000 AP1 (VTEC 9,000 RPM)
      const isVtec = id === "honda_civic_ek9" || id === "honda_s2000_ap1";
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

export function computeAudioBalanceScales(balance = 0) {
  const b = Math.max(-1, Math.min(1, Number(balance) || 0));
  if (b <= 0) {
    return {
      sfxScale: 1.0,
      bgmScale: Math.cos((-b) * Math.PI * 0.5),
    };
  }
  return {
    sfxScale: Math.cos(b * Math.PI * 0.5),
    bgmScale: 1.0,
  };
}

export class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.sfxMuted = false;
    this.bgmMuted = false;
    this.volume = 0.75;
    this.bgmEnabled = true;
    this.bgmVolume = 0.70;
    this.audioBalance = 0; // -1 = engine priority, 0 = balanced, +1 = music priority
    this.raceBgmEnabled = true;
    this.engineActive = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.currentBgmId = null;
    this._bgmChannelGain = null;
    this._bgmInRace = false;
    this._bgmPaused = false;
    this._bgmPreviewBoostTimer = null;
    this._bgmSessionId = 0;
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

    // Independent SFX / Engine master bus (scaled by volume, sfxMuted & balance slider)
    this.sfxMasterGain = ctx.createGain();
    this.sfxMasterGain.gain.value = this._effectiveSfxBusGain();
    this.sfxMasterGain.connect(this.masterCompressor);

    // Independent BGM master bus (scaled by bgmVolume, bgmMuted, balance & subtle in-race/pause ducking)
    this.bgmMasterGain = ctx.createGain();
    this.bgmMasterGain.gain.value = this._effectiveBgmBusGain();
    this.bgmMasterGain.connect(this.masterCompressor);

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
    this.engineGain.connect(this.sfxMasterGain);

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
    this.whineGain.connect(this.sfxMasterGain);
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
    this.screechGain.connect(this.sfxMasterGain);
    this.screechSrc.start();
  }

  _effectiveMasterGain() {
    return this.muted ? 0 : 0.46;
  }

  _effectiveSfxBusGain() {
    if (this.muted || this.sfxMuted) return 0;
    const v = Math.max(0, Math.min(1, this.volume));
    const { sfxScale } = computeAudioBalanceScales(this.audioBalance);
    return v * sfxScale;
  }

  _effectiveBgmBusGain() {
    if (this.muted || this.bgmMuted || !this.bgmEnabled) return 0;
    const v = Math.max(0, Math.min(1, this.bgmVolume));
    const { bgmScale } = computeAudioBalanceScales(this.audioBalance);
    // Slightly duck BGM during active racing so engine RPM, turbo & tire screech stay crisp and prominent.
    // While paused, keep a soft subtle level (unless user is actively dragging the mixer slider to preview).
    let contextScale = 1.0;
    if (this._bgmPaused) {
      contextScale = this._bgmPreviewBoostTimer ? 0.85 : 0.36;
    } else if (this._bgmInRace) {
      contextScale = 0.56;
    }
    return v * bgmScale * contextScale;
  }

  _updateBgmBusGain(tc = 0.05) {
    if (this.bgmMasterGain && this.ctx) {
      this.bgmMasterGain.gain.setTargetAtTime(this._effectiveBgmBusGain(), this.ctx.currentTime, tc);
    }
  }

  _updateSfxBusGain(tc = 0.04) {
    if (this.sfxMasterGain && this.ctx) {
      this.sfxMasterGain.gain.setTargetAtTime(this._effectiveSfxBusGain(), this.ctx.currentTime, tc);
    }
  }

  _updateMixerGains(tc = 0.04) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this._effectiveMasterGain(), this.ctx.currentTime, tc);
    }
    this._updateSfxBusGain(tc);
    this._updateBgmBusGain(tc);
  }

  setMuted(muted) {
    this.muted = !!muted;
    this._updateMixerGains(0.03);
  }

  setSfxMuted(muted) {
    this.sfxMuted = !!muted;
    this._updateSfxBusGain(0.03);
  }

  setBgmMuted(muted) {
    this.bgmMuted = !!muted;
    this._updateBgmBusGain(0.03);
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    this._updateSfxBusGain(0.03);
  }

  setBgmVolume(vol) {
    this.bgmVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    this._updateBgmBusGain(0.04);
  }

  setAudioBalance(balance) {
    this.audioBalance = Math.max(-1, Math.min(1, Number(balance) || 0));
    this._updateSfxBusGain(0.035);
    this._updateBgmBusGain(0.035);
  }

  setBgmPausedMode(paused) {
    this._bgmPaused = !!paused;
    if (!this._bgmPaused && this._bgmPreviewBoostTimer) {
      clearTimeout(this._bgmPreviewBoostTimer);
      this._bgmPreviewBoostTimer = null;
    }
    this._updateBgmBusGain(this._bgmPaused ? 0.14 : 0.18);
  }

  boostPauseBgmPreview(durationMs = 1600) {
    if (!this._bgmPaused) return;
    if (this._bgmPreviewBoostTimer) {
      clearTimeout(this._bgmPreviewBoostTimer);
    }
    this._bgmPreviewBoostTimer = setTimeout(() => {
      this._bgmPreviewBoostTimer = null;
      this._updateBgmBusGain(0.22);
    }, durationMs);
    this._updateBgmBusGain(0.04);
  }

  setRaceBgmEnabled(enabled) {
    this.raceBgmEnabled = !!enabled;
    if (!this.raceBgmEnabled && this._bgmInRace) {
      this.stopBGM(0.32);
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
    g.connect(this.sfxMasterGain || this.masterCompressor || this.masterGain);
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
    g.connect(this.sfxMasterGain || this.masterCompressor || this.masterGain);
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
    og.connect(this.sfxMasterGain || this.masterCompressor || this.masterGain);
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
    ng.connect(this.sfxMasterGain || this.masterCompressor || this.masterGain);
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
    g.connect(this.sfxMasterGain || this.masterCompressor || this.masterGain || ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  // PlayStation-inspired crisp dual-tone trophy unlock chime ("ding-ding!")
  playTrophyChime(tier = "bronze") {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || this.sfxMuted) return;
    const dest = this.sfxMasterGain || this.masterCompressor || this.masterGain || ctx.destination;
    const t = ctx.currentTime;
    const notes =
      tier === "platinum"
        ? [1046.5, 1318.5, 1568.0, 2093.0]
        : tier === "gold"
          ? [987.77, 1318.5, 1975.5]
          : tier === "silver"
            ? [932.33, 1396.9]
            : [880.0, 1318.5];
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.085;
      const dur = idx === notes.length - 1 ? 0.62 : 0.24;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, start);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.18, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.16, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      overtone.connect(og);
      og.connect(g);
      g.connect(dest);
      osc.start(start);
      overtone.start(start);
      osc.stop(start + dur + 0.02);
      overtone.stop(start + dur + 0.02);
    });
  }

  // === ORIGINAL MAIN MENU BGM (100% PRESERVED: exact chords, waveforms, 1500ms timing & envelopes) ===
  startMenuBGM() {
    this.playBGM("menu_original", { inRace: false });
  }

  stopMenuBGM() {
    this.stopBGM(0.38);
  }

  // Internal BGM synth helpers (routed strictly to channelGain so crossfades & stops never overlap or click)
  _bgmTone(dest, freq, type, startTime, dur, peakGain, attack = 0.015, filterFreq = 0) {
    if (!this.ctx || !dest || freq <= 0 || peakGain <= 0.0001) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(attack, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    if (filterFreq > 0) {
      const flt = this.ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(filterFreq, startTime);
      osc.connect(flt);
      flt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.03);
  }

  _bgmKick(dest, startTime, gain = 0.14, pitchStart = 128) {
    if (!this.ctx || !dest) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitchStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.11);
    g.gain.setValueAtTime(gain, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.15);
    osc.connect(g);
    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + 0.17);
  }

  _bgmNoiseHit(dest, startTime, dur, freq, q, gain) {
    if (!this.ctx || !dest || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(freq, startTime);
    bp.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(startTime, Math.random() * 0.5, dur + 0.02);
  }

  _bgmRhodesChord(dest, freqs, startTime, dur, gain = 0.032) {
    freqs.forEach((f, idx) => {
      this._bgmTone(dest, f, "sine", startTime, dur, idx === 0 ? gain * 1.15 : gain, 0.018);
      // Warm Rhodes bell tine harmonic
      this._bgmTone(dest, f * 2, "triangle", startTime, Math.min(0.24, dur * 0.35), gain * 0.24, 0.008, 2200);
    });
  }

  stopBGM(fadeSec = 0.36) {
    this._bgmSessionId++;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.currentBgmId = null;
    const oldChan = this._bgmChannelGain;
    this._bgmChannelGain = null;
    if (oldChan && this.ctx) {
      const t = this.ctx.currentTime;
      try {
        oldChan.gain.cancelScheduledValues(t);
        oldChan.gain.setValueAtTime(Math.max(0.0001, oldChan.gain.value), t);
        oldChan.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.04, fadeSec));
      } catch (_) {}
      setTimeout(() => {
        try { oldChan.disconnect(); } catch (_) {}
      }, Math.round(fadeSec * 1000) + 120);
    }
  }

  playBGM(trackId = "menu_original", opts = {}) {
    const inRace = !!opts.inRace;
    const forceRestart = !!opts.forceRestart;
    if (!this.bgmEnabled) return;
    if (inRace && !this.raceBgmEnabled) {
      this.stopBGM(0.32);
      return;
    }

    // Already playing the exact requested track cleanly? Just update ducking level and keep seamless loop!
    if (!forceRestart && this.currentBgmId === trackId && this.bgmTimer) {
      this._bgmInRace = inRace;
      this._updateBgmBusGain(0.18);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    // Smoothly fade out any previous BGM channel (0.38s crossfade, zero clicks, zero overlap)
    const fadeSec = 0.38;
    const prevChan = this._bgmChannelGain;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (prevChan) {
      const t0 = ctx.currentTime;
      try {
        prevChan.gain.cancelScheduledValues(t0);
        prevChan.gain.setValueAtTime(Math.max(0.0001, prevChan.gain.value), t0);
        prevChan.gain.linearRampToValueAtTime(0.0001, t0 + fadeSec);
      } catch (_) {}
      setTimeout(() => {
        try { prevChan.disconnect(); } catch (_) {}
      }, Math.round(fadeSec * 1000) + 140);
    }

    this._bgmSessionId++;
    const mySession = this._bgmSessionId;
    this.currentBgmId = trackId;
    this._bgmInRace = inRace;
    this.bgmStep = 0;
    this._updateBgmBusGain(0.06);

    const chan = ctx.createGain();
    const now = ctx.currentTime;
    chan.gain.setValueAtTime(0.0001, now);
    chan.gain.linearRampToValueAtTime(1.0, now + fadeSec);
    chan.connect(this.bgmMasterGain || this.masterCompressor || ctx.destination);
    this._bgmChannelGain = chan;

    // === TRACK 1: ORIGINAL MAIN MENU BGM (100% UNCHANGED CHORDS, TIMBRE & 1500ms CADENCE) ===
    if (trackId === "menu_original") {
      const chords = [
        [164.81, 196.0, 246.94, 293.66, 369.99],
        [110.0, 220.0, 277.18, 329.63, 392.0],
        [146.83, 174.61, 220.0, 261.63, 329.63],
        [98.0, 196.0, 246.94, 293.66, 329.63],
      ];
      const tickMenu = () => {
        if (mySession !== this._bgmSessionId || !this.ctx || this.muted || !this.bgmEnabled) return;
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
          g.connect(chan);
          osc.start(t);
          osc.stop(t + 1.5);
        });
      };
      this.bgmTimer = setInterval(tickMenu, 1500);
      return;
    }

    // === TRACK 2: GARAGE / SELECT / MISSIONS — Japanese Fusion Jazz / Lounge (100 BPM) ===
    if (trackId === "garage_lounge") {
      // 8th-note step = 300ms (100 BPM)
      const prog = [
        { chord: [174.61, 220.0, 261.63, 329.63, 392.0], bass: [87.31, 110.0, 130.81, 146.83] },  // Fmaj9
        { chord: [164.81, 196.0, 246.94, 293.66, 392.0], bass: [82.41, 98.0, 123.47, 138.59] },   // Em7
        { chord: [146.83, 174.61, 220.0, 261.63, 329.63], bass: [73.42, 87.31, 110.0, 123.47] },  // Dm9
        { chord: [196.0, 246.94, 293.66, 349.23, 440.0], bass: [98.0, 110.0, 123.47, 146.83] },   // G13
        { chord: [130.81, 196.0, 246.94, 293.66, 329.63], bass: [65.41, 82.41, 98.0, 110.0] },    // Cmaj9
        { chord: [110.0, 164.81, 196.0, 246.94, 293.66], bass: [110.0, 98.0, 87.31, 82.41] },     // Am9
        { chord: [146.83, 174.61, 220.0, 261.63, 329.63], bass: [73.42, 87.31, 98.0, 103.83] },   // Dm9
        { chord: [196.0, 246.94, 311.13, 349.23, 415.3], bass: [98.0, 123.47, 110.0, 92.5] },     // G7alt
      ];
      const leadNotes = [0, 0, 523.25, 0, 493.88, 0, 440.0, 392.0, 0, 0, 440.0, 0, 392.0, 0, 329.63, 0];
      const tickGarage = () => {
        if (mySession !== this._bgmSessionId || !this.ctx || this.muted || !this.bgmEnabled) return;
        if (this.ctx.state !== "running") return;
        const step = this.bgmStep++;
        const bar = Math.floor(step / 8) % prog.length;
        const beat = step % 8;
        const t = this.ctx.currentTime;
        const cur = prog[bar];
        // Syncopated Rhodes chords
        if (beat === 0) this._bgmRhodesChord(chan, cur.chord, t, 1.35, 0.028);
        if (beat === 5) this._bgmRhodesChord(chan, cur.chord.slice(1), t, 0.72, 0.018);
        // Warm walking bass on quarter notes
        if (beat % 2 === 0) {
          this._bgmTone(chan, cur.bass[beat / 2], "triangle", t, 0.52, 0.072, 0.014, 480);
        }
        // Subtle City-Pop melody sparkle
        const ln = leadNotes[step % leadNotes.length];
        if (ln > 0 && bar % 2 === 1) {
          this._bgmTone(chan, ln, "sine", t, 0.42, 0.020, 0.012);
        }
        // Soft brush hi-hat & light jazz rim/kick
        this._bgmNoiseHit(chan, t, beat % 2 === 0 ? 0.055 : 0.032, 6800, 2.2, beat % 2 === 0 ? 0.016 : 0.010);
        if (beat === 0 || beat === 5) this._bgmKick(chan, t, 0.068, 96);
        if (beat === 2 || beat === 6) this._bgmNoiseHit(chan, t, 0.075, 2200, 1.6, 0.024);
      };
      tickGarage();
      this.bgmTimer = setInterval(tickGarage, 300);
      return;
    }

    // === TRACK 3: HIGH-SPEED EURO CIRCUIT — 90s Euro-Rock / Breakbeat (140 BPM) ===
    if (trackId === "race_eurorock") {
      // 16th-note step = 107ms (~140 BPM)
      const roots = [82.41, 82.41, 65.41, 73.42]; // E2, E2, C2, D2
      const leadRiff = [
        329.63, 0, 392.0, 0, 440.0, 0, 392.0, 329.63,
        493.88, 0, 440.0, 392.0, 329.63, 0, 293.66, 0,
        261.63, 0, 329.63, 0, 392.0, 0, 329.63, 261.63,
        293.66, 0, 329.63, 0, 392.0, 440.0, 493.88, 0,
      ];
      const tickEuro = () => {
        if (mySession !== this._bgmSessionId || !this.ctx || this.muted || !this.bgmEnabled) return;
        if (this.ctx.state !== "running") return;
        const step = this.bgmStep++;
        const s16 = step % 16;
        const bar = Math.floor(step / 16) % roots.length;
        const root = roots[bar];
        const t = this.ctx.currentTime;
        // Driving 8th-note synth bassline
        if (s16 % 2 === 0) {
          const oct = s16 === 6 || s16 === 14 ? 2.0 : 1.0;
          this._bgmTone(chan, root * oct, "sawtooth", t, 0.19, 0.068, 0.008, 620);
        }
        // Breakbeat drum pattern
        if (s16 === 0 || s16 === 6 || s16 === 10) this._bgmKick(chan, t, 0.135, 138);
        if (s16 === 4 || s16 === 12) this._bgmNoiseHit(chan, t, 0.11, 1650, 1.1, 0.056);
        if (s16 % 2 === 0) this._bgmNoiseHit(chan, t, 0.035, 7600, 2.4, s16 % 4 === 2 ? 0.022 : 0.013);
        // Power-chord stab on bar start
        if (s16 === 0 || s16 === 8) {
          this._bgmTone(chan, root * 2, "sawtooth", t, 0.32, 0.026, 0.01, 1450);
          this._bgmTone(chan, root * 3, "sawtooth", t, 0.32, 0.022, 0.01, 1450);
        }
        // Soaring 90s synth lead melody
        const lNote = leadRiff[step % leadRiff.length];
        if (lNote > 0) {
          this._bgmTone(chan, lNote, "square", t, 0.21, 0.032, 0.01, 2100);
          this._bgmTone(chan, lNote * 1.004, "sawtooth", t, 0.21, 0.020, 0.01, 1900);
        }
      };
      tickEuro();
      this.bgmTimer = setInterval(tickEuro, 107);
      return;
    }

    // === TRACK 4: TECHNICAL / STREET CIRCUIT — J-Fusion / Synthwave (132 BPM) ===
    if (trackId === "race_jfusion") {
      // 16th-note step = 114ms (~132 BPM)
      const bars = [
        { bass: 73.42, chord: [293.66, 349.23, 440.0, 523.25] },   // Dm7
        { bass: 87.31, chord: [349.23, 440.0, 523.25, 659.25] },   // Fmaj7
        { bass: 98.0, chord: [392.0, 493.88, 587.33, 659.25] },    // G6
        { bass: 110.0, chord: [440.0, 523.25, 659.25, 783.99] },   // Am7
      ];
      const fmLead = [
        587.33, 0, 523.25, 587.33, 0, 659.25, 0, 523.25,
        440.0, 0, 523.25, 0, 587.33, 0, 0, 0,
        659.25, 0, 587.33, 523.25, 0, 440.0, 0, 523.25,
        587.33, 0, 659.25, 783.99, 0, 659.25, 0, 0,
      ];
      const tickFusion = () => {
        if (mySession !== this._bgmSessionId || !this.ctx || this.muted || !this.bgmEnabled) return;
        if (this.ctx.state !== "running") return;
        const step = this.bgmStep++;
        const s16 = step % 16;
        const bar = Math.floor(step / 16) % bars.length;
        const b = bars[bar];
        const t = this.ctx.currentTime;
        // Funky syncopated octave bass groove
        if (s16 === 0 || s16 === 3 || s16 === 6 || s16 === 8 || s16 === 11 || s16 === 14) {
          const mult = s16 === 6 || s16 === 14 ? 2.0 : 1.0;
          this._bgmTone(chan, b.bass * mult, "triangle", t, 0.16, 0.082, 0.008, 760);
        }
        // Bright FM synth pad stabs
        if (s16 === 0 || s16 === 10) {
          this._bgmRhodesChord(chan, b.chord, t, 0.42, 0.020);
        }
        // Bright J-Fusion FM lead
        const note = fmLead[step % fmLead.length];
        if (note > 0) {
          this._bgmTone(chan, note, "triangle", t, 0.22, 0.036, 0.008, 3200);
          this._bgmTone(chan, note * 2, "sine", t, 0.11, 0.015, 0.005);
        }
        // Four-on-the-floor disco-fusion beat
        if (s16 % 4 === 0) this._bgmKick(chan, t, 0.12, 125);
        if (s16 === 4 || s16 === 12) this._bgmNoiseHit(chan, t, 0.095, 2100, 1.3, 0.048);
        if (s16 % 2 === 1) this._bgmNoiseHit(chan, t, 0.032, 8200, 2.6, 0.016);
      };
      tickFusion();
      this.bgmTimer = setInterval(tickFusion, 114);
      return;
    }

    // === TRACK 4B: INTERLAGOS BRAZIL — Upbeat Samba-Fusion / Partido-Alto Jazz-Funk (136 BPM) ===
    if (trackId === "race_brazil") {
      // 16th-note step = 110ms (~136 BPM)
      const bars = [
        { bass: 110.0, fifth: 164.81, chord: [440.0, 554.37, 659.25, 830.61] },   // A6/9
        { bass: 92.50, fifth: 138.59, chord: [369.99, 440.0, 554.37, 659.25] },   // F#m7
        { bass: 123.47, fifth: 185.0, chord: [493.88, 587.33, 739.99, 880.0] },   // Bm7
        { bass: 82.41, fifth: 123.47, chord: [329.63, 415.30, 493.88, 587.33] },  // E9
      ];
      const sambaLead = [
        659.25, 0, 739.99, 880.0, 0, 830.61, 739.99, 0,
        659.25, 0, 554.37, 0, 659.25, 739.99, 0, 0,
        587.33, 0, 659.25, 739.99, 0, 880.0, 0, 739.99,
        830.61, 0, 880.0, 987.77, 0, 880.0, 0, 0,
      ];
      const tickBrazil = () => {
        if (mySession !== this._bgmSessionId || !this.ctx || this.muted || !this.bgmEnabled) return;
        if (this.ctx.state !== "running") return;
        const step = this.bgmStep++;
        const s16 = step % 16;
        const b = bars[Math.floor(step / 16) % bars.length];
        const t = this.ctx.currentTime;
        // Syncopated Brazilian surdo + partido-alto bass groove
        if (s16 === 0 || s16 === 3 || s16 === 7 || s16 === 8 || s16 === 11 || s16 === 15) {
          const bf = s16 === 7 || s16 === 15 ? b.fifth : b.bass;
          this._bgmTone(chan, bf, "triangle", t, 0.15, 0.086, 0.007, 880);
        }
        // Partido-alto brassy Rhodes chord comping (3-3-2 feel)
        if (s16 === 0 || s16 === 6 || s16 === 11) {
          this._bgmRhodesChord(chan, b.chord, t, 0.28, 0.022);
        }
        // Bright tropical flute/brass fusion melody
        const note = sambaLead[step % sambaLead.length];
        if (note > 0) {
          this._bgmTone(chan, note, "triangle", t, 0.19, 0.036, 0.008, 3400);
          this._bgmTone(chan, note * 1.5, "sine", t, 0.09, 0.012, 0.005);
        }
        // Surdo kick + tamborim / shaker 16th-note groove
        if (s16 === 0 || s16 === 7 || s16 === 8 || s16 === 15) this._bgmKick(chan, t, 0.13, s16 % 8 === 0 ? 118 : 142);
        if (s16 === 3 || s16 === 6 || s16 === 10 || s16 === 13) this._bgmNoiseHit(chan, t, 0.065, 2900, 1.8, 0.038);
        this._bgmNoiseHit(chan, t, 0.026, 8800, 2.8, s16 % 2 === 0 ? 0.017 : 0.011);
      };
      tickBrazil();
      this.bgmTimer = setInterval(tickBrazil, 110);
      return;
    }

    // === TRACK 4C: LAS VEGAS STRIP — Retro Outrun Neon Synthwave (134 BPM) ===
    if (trackId === "race_vegas") {
      // 16th-note step = 112ms (~134 BPM)
      const seq = [
        { root: 87.31, pad: [349.23, 415.30, 523.25, 622.25] },   // Fm7
        { root: 69.30, pad: [277.18, 349.23, 415.30, 523.25] },   // Dbmaj7
        { root: 103.83, pad: [415.30, 523.25, 622.25, 783.99] },  // Abmaj7
        { root: 77.78, pad: [311.13, 392.0, 466.16, 622.25] },    // Eb6
      ];
      const neonLead = [
        523.25, 0, 622.25, 0, 698.46, 0, 622.25, 523.25,
        466.16, 0, 523.25, 0, 415.30, 0, 0, 0,
        523.25, 0, 622.25, 0, 783.99, 0, 698.46, 622.25,
        587.33, 0, 622.25, 0, 698.46, 0, 0, 0,
      ];
      const tickVegas = () => {
        if (mySession !== this._bgmSessionId || !this.ctx || this.muted || !this.bgmEnabled) return;
        if (this.ctx.state !== "running") return;
        const step = this.bgmStep++;
        const s16 = step % 16;
        const cur = seq[Math.floor(step / 16) % seq.length];
        const t = this.ctx.currentTime;
        // Rolling 16th-note Outrun octave synthwave bassline
        const oct = s16 % 2 === 1 ? 2.0 : 1.0;
        this._bgmTone(chan, cur.root * oct, "sawtooth", t, 0.11, s16 % 4 === 0 ? 0.074 : 0.052, 0.006, 740);
        // Lush shimmering neon polysynth pad chords
        if (s16 === 0) {
          cur.pad.forEach((pf) => {
            this._bgmTone(chan, pf, "sawtooth", t, 1.65, 0.017, 0.14, 1550);
          });
        }
        // Electric neon dual-oscillator lead
        const nl = neonLead[step % neonLead.length];
        if (nl > 0) {
          this._bgmTone(chan, nl, "sawtooth", t, 0.23, 0.030, 0.010, 2600);
          this._bgmTone(chan, nl * 1.005, "square", t, 0.23, 0.020, 0.010, 2200);
        }
        // Punchy 80s four-on-the-floor kick + gated snare
        if (s16 % 4 === 0) this._bgmKick(chan, t, 0.14, 132);
        if (s16 === 4 || s16 === 12) this._bgmNoiseHit(chan, t, 0.135, 1750, 1.05, 0.060);
        if (s16 % 2 === 0) this._bgmNoiseHit(chan, t, 0.032, 8400, 2.5, 0.015);
      };
      tickVegas();
      this.bgmTimer = setInterval(tickVegas, 112);
      return;
    }

    // === TRACK 5: LEGEND DUEL: VS SENNA — Dark Turbo Synth-Orchestral (146 BPM) ===
    if (trackId === "race_senna") {
      // 16th-note step = 103ms (~146 BPM)
      const seq = [
        { arp: [65.41, 130.81, 155.56, 196.0], pad: [261.63, 311.13, 392.0] },  // Cm
        { arp: [51.91, 103.83, 130.81, 155.56], pad: [207.65, 261.63, 311.13] }, // Ab
        { arp: [87.31, 174.61, 207.65, 261.63], pad: [174.61, 207.65, 261.63] }, // Fm
        { arp: [98.0, 196.0, 246.94, 293.66], pad: [196.0, 246.94, 293.66] },    // G
      ];
      const dramaLead = [
        523.25, 0, 523.25, 0, 622.25, 0, 587.33, 523.25,
        466.16, 0, 415.30, 0, 392.0, 0, 0, 0,
        349.23, 0, 415.30, 0, 523.25, 0, 466.16, 415.30,
        392.0, 0, 493.88, 0, 587.33, 0, 622.25, 0,
      ];
      const tickSenna = () => {
        if (mySession !== this._bgmSessionId || !this.ctx || this.muted || !this.bgmEnabled) return;
        if (this.ctx.state !== "running") return;
        const step = this.bgmStep++;
        const s16 = step % 16;
        const bar = Math.floor(step / 16) % seq.length;
        const cur = seq[bar];
        const t = this.ctx.currentTime;
        // Relentless dark 16th-note arpeggio bass
        const arpF = cur.arp[s16 % 4];
        this._bgmTone(chan, arpF, "sawtooth", t, 0.11, s16 % 4 === 0 ? 0.082 : 0.056, 0.006, 780);
        // Tense brass/string synth pad swells every bar
        if (s16 === 0) {
          cur.pad.forEach((pf) => {
            this._bgmTone(chan, pf, "sawtooth", t, 1.55, 0.022, 0.16, 1350);
          });
        }
        // Urgent high-tension lead motif
        const dl = dramaLead[step % dramaLead.length];
        if (dl > 0) {
          this._bgmTone(chan, dl, "sawtooth", t, 0.22, 0.032, 0.012, 2400);
        }
        // Double-time urgent percussion
        if (s16 === 0 || s16 === 3 || s16 === 8 || s16 === 10) this._bgmKick(chan, t, 0.145, 148);
        if (s16 === 4 || s16 === 12) this._bgmNoiseHit(chan, t, 0.105, 1850, 1.15, 0.062);
        this._bgmNoiseHit(chan, t, 0.028, 8600, 2.8, s16 % 2 === 0 ? 0.018 : 0.011);
      };
      tickSenna();
      this.bgmTimer = setInterval(tickSenna, 103);
      return;
    }

    // === TRACK 6: FINISH / RESULTS — Bright Victory Jingle + Mellow Lo-Fi Electric Piano Loop (100 BPM) ===
    if (trackId === "results_victory") {
      // Immediate bright 4-note victory fanfare jingle
      const fanfare = [
        [523.25, 0.0, 0.16],
        [659.25, 0.14, 0.16],
        [783.99, 0.28, 0.18],
        [1046.5, 0.44, 0.65],
      ];
      fanfare.forEach(([f, off, dur]) => {
        this._bgmTone(chan, f, "triangle", now + off, dur, 0.055, 0.012, 3200);
        this._bgmTone(chan, f * 0.5, "sine", now + off, dur, 0.032, 0.012);
      });
      // Followed by relaxing Lo-Fi Electric Piano loop (8th-note = 300ms)
      const prog = [
        { chord: [261.63, 329.63, 392.0, 493.88], bass: 130.81 }, // Cmaj7
        { chord: [220.0, 261.63, 329.63, 392.0], bass: 110.0 },   // Am7
        { chord: [174.61, 220.0, 261.63, 329.63], bass: 87.31 },  // Fmaj7
        { chord: [196.0, 246.94, 293.66, 329.63], bass: 98.0 },   // G6
      ];
      const tickVictory = () => {
        if (mySession !== this._bgmSessionId || !this.ctx || this.muted || !this.bgmEnabled) return;
        if (this.ctx.state !== "running") return;
        const step = this.bgmStep++;
        const bar = Math.floor(step / 8) % prog.length;
        const beat = step % 8;
        const t = this.ctx.currentTime;
        const cur = prog[bar];
        if (beat === 0) {
          this._bgmRhodesChord(chan, cur.chord, t, 1.85, 0.026);
          this._bgmTone(chan, cur.bass, "sine", t, 1.4, 0.062, 0.02);
        }
        if (beat === 4) {
          this._bgmTone(chan, cur.bass * 1.5, "sine", t, 0.75, 0.044, 0.02);
        }
        if (beat === 0 || beat === 5) this._bgmKick(chan, t, 0.055, 88);
        if (beat === 2 || beat === 6) this._bgmNoiseHit(chan, t, 0.05, 2400, 2.0, 0.016);
      };
      this.bgmTimer = setInterval(tickVictory, 300);
    }
  }
}
