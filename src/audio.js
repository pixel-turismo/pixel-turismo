export class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmEnabled = true;
    this.engineActive = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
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
    return this.ctx;
  }

  _setupEngineNodes() {
    const ctx = this.ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.36;
    this.masterGain.connect(ctx.destination);

    // Engine dual-oscillator + filter
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 600;

    this.osc1 = ctx.createOscillator();
    this.osc2 = ctx.createOscillator();
    this.osc1.type = "sawtooth";
    this.osc2.type = "triangle";
    this.osc1.connect(this.engineFilter);
    this.osc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    this.osc1.start();
    this.osc2.start();

    // Electric MGU-K / Turbo whine oscillator
    this.whineOsc = ctx.createOscillator();
    this.whineOsc.type = "sine";
    this.whineGain = ctx.createGain();
    this.whineGain.gain.value = 0;
    this.whineOsc.connect(this.whineGain);
    this.whineGain.connect(this.masterGain);
    this.whineOsc.start();

    // Tire screech filtered noise
    const bufLen = ctx.sampleRate;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    this.screechSrc = ctx.createBufferSource();
    this.screechSrc.buffer = noiseBuf;
    this.screechSrc.loop = true;
    this.screechFilter = ctx.createBiquadFilter();
    this.screechFilter.type = "bandpass";
    this.screechFilter.frequency.value = 1450;
    this.screechFilter.Q.value = 4.5;
    this.screechGain = ctx.createGain();
    this.screechGain.gain.value = 0;
    this.screechSrc.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.masterGain);
    this.screechSrc.start();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.36, this.ctx.currentTime, 0.03);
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

  updateEngine(car) {
    if (!this.engineActive || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const rpmFrac = Math.max(0.1, car.rpm / car.def.redlineRPM);

    let baseFreq = 58;
    let harmonic = 2.0;
    if (car.def.engineType === "f1_2026") {
      baseFreq = 125;
      harmonic = 1.5;
    } else if (car.def.engineType === "rotary") {
      baseFreq = 95;
      harmonic = 1.33;
    } else if (car.def.engineType === "v10_na" || car.def.engineType === "v12_na" || car.def.engineType === "flat6_na") {
      baseFreq = 78;
      harmonic = 1.5;
    }

    const freq = baseFreq + rpmFrac * baseFreq * 3.1;
    this.osc1.frequency.setTargetAtTime(freq, t, 0.02);
    this.osc2.frequency.setTargetAtTime(freq * harmonic, t, 0.02);
    this.engineFilter.frequency.setTargetAtTime(320 + rpmFrac * 1800, t, 0.03);
    this.engineGain.gain.setTargetAtTime(0.14 + rpmFrac * 0.14, t, 0.03);

    // MGU-K / Turbo whistle
    if (car.def.isF12026 || car.def.engineType.includes("turbo")) {
      const whineFreq = car.def.isF12026
        ? 620 + rpmFrac * 1450 + (car.momActive ? 450 : 0)
        : 900 + rpmFrac * 1800;
      const whineVol = car.def.isF12026 ? (car.momActive ? 0.11 : 0.045) : rpmFrac * 0.025;
      this.whineOsc.frequency.setTargetAtTime(whineFreq, t, 0.03);
      this.whineGain.gain.setTargetAtTime(whineVol, t, 0.03);
    } else {
      this.whineGain.gain.setTargetAtTime(0, t, 0.03);
    }

    // Tire screech & kerb rumble
    const screech = car.slipRatio > 0.25 && Math.abs(car.speed) > 6 ? Math.min(0.16, (car.slipRatio - 0.25) * 0.25) : 0;
    this.screechGain.gain.setTargetAtTime(screech, t, 0.03);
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
