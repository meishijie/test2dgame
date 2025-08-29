export default class SoundManager {
  constructor(scene) {
    this.scene = scene;
    this.ctx = null;
    this.muted = false;
    this.last = { shoot: 0, pickup: 0, hurt: 0, explode: 0 };
  }
  _ensureCtx() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  _beep(freq = 440, duration = 0.06, vol = 0.06, type = 'square') {
    if (this.muted) return;
    this._ensureCtx();
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.value = vol;
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  }
  playShoot() {
    const now = performance.now();
    if (now - this.last.shoot < 25) return;
    this.last.shoot = now;
    this._beep(900, 0.03, 0.04, 'square');
  }
  playPickup() {
    const now = performance.now();
    if (now - this.last.pickup < 60) return;
    this.last.pickup = now;
    this._beep(600, 0.06, 0.05, 'sine');
  }
  playHurt() {
    const now = performance.now();
    if (now - this.last.hurt < 120) return;
    this.last.hurt = now;
    this._beep(200, 0.08, 0.06, 'sawtooth');
  }
  playExplode() {
    const now = performance.now();
    if (now - this.last.explode < 40) return;
    this.last.explode = now;
    this._beep(120, 0.05, 0.07, 'triangle');
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}

