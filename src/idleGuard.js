export class IdleGuard {
  constructor({
    idleMs = 180000,
    onIdleChange = () => {},
    onAudioMuteChange = () => {}
  } = {}) {
    this.idleMs = idleMs;
    this.onIdleChange = onIdleChange;
    this.onAudioMuteChange = onAudioMuteChange;

    this.isIdle = false;
    this.isHidden = document.hidden;
    this.isBlurred = false;
    this._timer = null;

    this._handleActivity = this._handleActivity.bind(this);
    this._handleVisibility = this._handleVisibility.bind(this);
    this._handleBlur = this._handleBlur.bind(this);
    this._handleFocus = this._handleFocus.bind(this);
  }

  start() {
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
    events.forEach((ev) => {
      window.addEventListener(ev, this._handleActivity, { passive: true });
    });
    document.addEventListener("visibilitychange", this._handleVisibility);
    window.addEventListener("blur", this._handleBlur);
    window.addEventListener("focus", this._handleFocus);
    this._resetTimer();
    this._syncState();
  }

  stop() {
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
    events.forEach((ev) => {
      window.removeEventListener(ev, this._handleActivity);
    });
    document.removeEventListener("visibilitychange", this._handleVisibility);
    window.removeEventListener("blur", this._handleBlur);
    window.removeEventListener("focus", this._handleFocus);
    if (this._timer) clearTimeout(this._timer);
  }

  wakeUp() {
    this.isIdle = false;
    this.isBlurred = false;
    this.isHidden = document.hidden;
    this._resetTimer();
    this._syncState();
  }

  get shouldPause() {
    return this.isIdle || this.isHidden || this.isBlurred;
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
    if (!this.isHidden && !this.isBlurred && !this.isIdle) {
      this._resetTimer();
    }
    this._syncState();
  }

  _handleBlur() {
    this.isBlurred = true;
    this._syncState();
  }

  _handleFocus() {
    this.isBlurred = false;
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
      isBlurred: this.isBlurred,
      paused
    });
  }
}
