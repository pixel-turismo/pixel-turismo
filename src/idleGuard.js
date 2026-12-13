export class IdleGuard {
  constructor({
    idleMs = 180000, // 預設 3 分鐘無操作視為閒置
    onIdleChange = () => {},
    onAudioMuteChange = () => {}
  } = {}) {
    this.idleMs = idleMs;
    this.onIdleChange = onIdleChange;
    this.onAudioMuteChange = onAudioMuteChange;

    this.isIdle = false;
    this.isHidden = document.hidden;
    this._timer = null;

    this._handleActivity = this._handleActivity.bind(this);
    this._handleVisibility = this._handleVisibility.bind(this);
  }

  start() {
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
    events.forEach((ev) => {
      window.addEventListener(ev, this._handleActivity, { passive: true });
    });
    document.addEventListener("visibilitychange", this._handleVisibility);
    this._resetTimer();
    this._syncState();
  }

  stop() {
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
    events.forEach((ev) => {
      window.removeEventListener(ev, this._handleActivity);
    });
    document.removeEventListener("visibilitychange", this._handleVisibility);
    if (this._timer) clearTimeout(this._timer);
  }

  wakeUp() {
    this.isIdle = false;
    this._resetTimer();
    this._syncState();
  }

  get shouldPause() {
    return this.isIdle || this.isHidden;
  }

  _handleActivity() {
    if (this.isIdle) {
      this.isIdle = false;
      this._syncState();
    }
    this._resetTimer();
  }

  _handleVisibility() {
    this.isHidden = document.hidden;
    if (!this.isHidden && !this.isIdle) {
      this._resetTimer();
    }
    this._syncState();
  }

  _resetTimer() {
    if (this._timer) clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      this.isIdle = true;
      this._syncState();
    }, this.idleMs);
  }

  _syncState() {
    const paused = this.shouldPause;
    this.onAudioMuteChange(paused);
    this.onIdleChange({
      isIdle: this.isIdle,
      isHidden: this.isHidden,
      paused
    });
  }
}
