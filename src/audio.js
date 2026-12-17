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
    this.lastCrashAt = -1;
    this.lastBovAt = -1;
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

  _makeSaturationCurve(amount = 18) {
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
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this._effectiveMasterGain();
    this.masterGain.connect(ctx.destination);

    // Pre-computed 1.5s white noise buffer shared across screech, gravel, BOV, backfire & collision
    const bufLen = Math.floor(ctx.sampleRate * 1.5);
    this.noiseBuffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    // Multi-oscillator internal combustion engine -> WaveShaper -> Resonant Lowpass -> Gain
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 320;
    this.engineFilter.Q.value = 1.2;

    // +6 dB low-shelf warmth at 120 Hz for deep exhaust body
    this.engineBassBoost = ctx.createBiquadFilter();
    this.engineBassBoost.type = "lowshelf";
    this.engineBassBoost.frequency.value = 120;
    this.engineBassBoost.gain.value = 6;

    this.engineDrive = ctx.createWaveShaper();
    this.engineDrive.curve = this._makeSaturationCurve(8);
    this.engineDrive.oversample = "2x";

    this.oscSub = ctx.createOscillator();
    this.osc1 = ctx.createOscillator();
    this.osc2 = ctx.createOscillator();
    this.osc3 = ctx.createOscillator();

    this.oscSub.type = "triangle";
    this.osc1.type = "sawtooth";
    this.osc2.type = "sawtooth";
    this.osc3.type = "square";

    this.gainSub = ctx.createGain();
    this.gain1 = ctx.createGain();
    this.gain2 = ctx.createGain();
    this.gain3 = ctx.createGain();

    this.gainSub.gain.value = 0.42;
    this.gain1.gain.value = 0.55;
    this.gain2.gain.value = 0.34;
    this.gain3.gain.value = 0.14;

    this.oscSub.connect(this.gainSub);
    this.osc1.connect(this.gain1);
    this.osc2.connect(this.gain2);
    this.osc3.connect(this.gain3);

    this.gainSub.connect(this.engineDrive);
    this.gain1.connect(this.engineDrive);
    this.gain2.connect(this.engineDrive);
    this.gain3.connect(this.engineDrive);

    this.engineDrive.connect(this.engineFilter);
    this.engineFilter.connect(this.engineBassBoost);
    this.engineBassBoost.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.oscSub.start();
    this.osc1.start();
    this.osc2.start();
    this.osc3.start();

    // Turbo spool / Electric MGU-K whine
    this.whineOsc = ctx.createOscillator();
    this.whineOsc.type = "sine";
    this.whineGain = ctx.createGain();
    this.whineGain.gain.value = 0;
    this.whineOsc.connect(this.whineGain);
    this.whineGain.connect(this.masterGain);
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
    this.screechGain.connect(this.masterGain);
    this.screechSrc.start();
  }

  _effectiveMasterGain() {
    return this.muted ? 0 : Math.max(0, Math.min(1, this.volume)) * 0.48;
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
  }

  stopEngine() {
    this.engineActive = false;
    if (!this.ctx || !this.engineGain) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(0, t, 0.05);
    this.whineGain.gain.setTargetAtTime(0, t, 0.05);
    this.screechGain.gain.setTargetAtTime(0, t, 0.05);
  }

  _getEngineProfile(engineType) {
    switch (engineType) {
      case "f1_2026":
        return { baseFreq: 54, span: 2.95, h2: 1.5, h3: 2.0, sub: 0.34, metal: 0.1, cutMin: 270, cutSpan: 680, q: 1.5 };
      case "f1_v10":
        return { baseFreq: 56, span: 2.95, h2: 1.5, h3: 2.0, sub: 0.32, metal: 0.11, cutMin: 275, cutSpan: 675, q: 1.55 };
      case "f1_v8":
        return { baseFreq: 55, span: 2.95, h2: 1.5, h3: 2.0, sub: 0.34, metal: 0.10, cutMin: 270, cutSpan: 670, q: 1.5 };
      case "rotary_4":
        return { baseFreq: 52, span: 2.95, h2: 1.33, h3: 2.0, sub: 0.36, metal: 0.10, cutMin: 270, cutSpan: 680, q: 1.5 };
      case "rotary":
        return { baseFreq: 50, span: 2.9, h2: 1.33, h3: 2.0, sub: 0.38, metal: 0.08, cutMin: 260, cutSpan: 660, q: 1.4 };
      case "flat6_na":
      case "v6_na":
        return { baseFreq: 48, span: 2.85, h2: 1.5, h3: 2.0, sub: 0.42, metal: 0.09, cutMin: 255, cutSpan: 670, q: 1.35 };
      case "v12_na":
        return { baseFreq: 50, span: 2.9, h2: 1.5, h3: 2.0, sub: 0.4, metal: 0.09, cutMin: 260, cutSpan: 680, q: 1.35 };
      case "v10_na":
      case "v8_na":
        return { baseFreq: 40, span: 2.6, h2: 1.5, h3: 1.25, sub: 0.64, metal: 0.06, cutMin: 250, cutSpan: 560, q: 1.1 };
      case "i4_na":
        return { baseFreq: 46, span: 2.85, h2: 1.5, h3: 2.0, sub: 0.48, metal: 0.08, cutMin: 260, cutSpan: 650, q: 1.35 };
      case "boxer_turbo":
      case "i4_turbo":
        return { baseFreq: 43, span: 2.68, h2: 1.48, h3: 1.98, sub: 0.56, metal: 0.06, cutMin: 250, cutSpan: 600, q: 1.2 };
      case "v8_turbo":
        return { baseFreq: 44, span: 2.75, h2: 1.5, h3: 2.0, sub: 0.54, metal: 0.07, cutMin: 250, cutSpan: 630, q: 1.25 };
      case "i6_turbo":
      case "v6_turbo":
      default:
        return { baseFreq: 45, span: 2.8, h2: 1.5, h3: 2.0, sub: 0.5, metal: 0.07, cutMin: 250, cutSpan: 640, q: 1.25 };
    }
  }

  updateEngine(car) {
    if (!this.engineActive || !this.ctx || !car) return;

    // Handle one-shot mechanical events even smoothly synced with frame
    if (car.pendingShift) {
      this.triggerShift(car.pendingShift, car);
      car.pendingShift = 0;
    }
    if (car.pendingBOV > 0) {
      this.triggerBlowOff(car.pendingBOV);
      car.pendingBOV = 0;
    }
    if (car.pendingCollision > 0) {
      this.triggerCollision(car.pendingCollision);
      car.pendingCollision = 0;
    }

    if (this.muted) return;
    const t = this.ctx.currentTime;
    const rpmFrac = Math.max(0.08, Math.min(1.06, car.rpm / car.def.redlineRPM));
    const load = car.throttleInput ?? 0;
    const prof = this._getEngineProfile(car.def.engineType);

    // Main engine pitch lowered ~35% (idle ~45-55 Hz, redline capped <= 220 Hz)
    const freq = Math.min(220, prof.baseFreq * (0.88 + rpmFrac * prof.span));
    this.oscSub.frequency.setTargetAtTime(freq * 0.5, t, 0.02);
    this.osc1.frequency.setTargetAtTime(freq, t, 0.02);
    this.osc2.frequency.setTargetAtTime(freq * prof.h2, t, 0.02);
    this.osc3.frequency.setTargetAtTime(freq * prof.h3, t, 0.02);

    this.gainSub.gain.setTargetAtTime(prof.sub, t, 0.04);
    this.gain3.gain.setTargetAtTime(prof.metal * (0.35 + 0.65 * rpmFrac), t, 0.04);

    // Tight low-pass cutoff (250 Hz idle up to 950 Hz redline) to remove harsh treble buzz
    const cutoff = Math.min(950, prof.cutMin + rpmFrac * prof.cutSpan * (0.55 + load * 0.45));
    this.engineFilter.frequency.setTargetAtTime(cutoff, t, 0.025);
    this.engineFilter.Q.setTargetAtTime(prof.q + load * 0.35, t, 0.04);

    const isCutting = t < this.shiftCutUntil;
    const targetEngGain = isCutting ? 0.04 : (0.14 + rpmFrac * 0.14 + load * 0.08);
    this.engineGain.gain.setTargetAtTime(targetEngGain, t, isCutting ? 0.01 : 0.028);

    // Subtle Turbo spool whistle (<= 1,800 Hz & <= 15% of engine gain) or 2026 F1 MGU-K whine
    if (car.def.isF12026) {
      const whineFreq = Math.min(1800, 480 + rpmFrac * 950 + (car.momActive ? 260 : 0));
      const whineVol = Math.min(targetEngGain * 0.15, car.momActive ? 0.032 : 0.012 + rpmFrac * 0.012);
      this.whineOsc.frequency.setTargetAtTime(whineFreq, t, 0.03);
      this.whineGain.gain.setTargetAtTime(whineVol, t, 0.03);
    } else if (car.def.engineType.includes("turbo") || car.def.engineType === "rotary") {
      const boost = Math.max(0, car.boostPressure || 0);
      const whineFreq = Math.min(1760, 680 + boost * 820 + rpmFrac * 180);
      const whineVol = boost > 0.18 ? Math.min(targetEngGain * 0.13, (boost - 0.18) * 0.024) : 0;
      this.whineOsc.frequency.setTargetAtTime(whineFreq, t, 0.035);
      this.whineGain.gain.setTargetAtTime(whineVol, t, 0.035);
    } else {
      this.whineGain.gain.setTargetAtTime(0, t, 0.04);
    }

    // Tire scrub (Q 1.5-2.5, 900-1,200 Hz, gentle volume) / gravel rumble / kerb buzz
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
    if (direction > 0) {
      // Ignition/clutch fuel-cut scaled to the car's actual gearbox speed + exhaust pop
      const cutDur = Math.max(0.035, Math.min(0.18, shiftTime * 0.65));
      this.shiftCutUntil = t + cutDur;
      if (car && car.rpm > car.def.redlineRPM * 0.68) {
        this.triggerBackfire(0.75);
      }
    } else if (direction < 0) {
      // Downshift rev-match exhaust crackle
      this.triggerBackfire(0.6);
    }
  }

  triggerBackfire(strength = 0.7) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(240 + Math.random() * 140, t);
    bp.Q.value = 1.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22 * strength, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(t, Math.random() * 0.4, 0.16);
  }

  triggerBlowOff(pressure = 0.6) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    if (t - this.lastBovAt < 0.35) return;
    this.lastBovAt = t;

    // Soft, short pneumatic air-release puff (filtered noise, no high-pitch sine)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1450, t);
    bp.frequency.exponentialRampToValueAtTime(620, t + 0.16);
    bp.Q.value = 1.9;

    const g = this.ctx.createGain();
    const peak = 0.045 * Math.min(1, pressure);
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(t, Math.random() * 0.5, 0.18);
  }

  triggerCollision(strength = 0.6) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    if (t - this.lastCrashAt < 0.18) return;
    this.lastCrashAt = t;

    const amp = Math.max(0.25, Math.min(1.0, strength));

    // Low body thud
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.18);
    og.gain.setValueAtTime(0.32 * amp, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.21);

    // Metallic scrape / crunch burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1800, t);
    lp.frequency.exponentialRampToValueAtTime(420, t + 0.22);

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.26 * amp, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.masterGain);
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
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.masterGain || ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  startMenuBGM() {
    if (this.bgmTimer || !this.bgmEnabled) return;
    this.ensureContext();
    // Classic GT-style smooth jazz-fusion chord sequence (Em9 -> A13 -> Dm9 -> G13)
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
        g.connect(this.masterGain || this.ctx.destination);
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
