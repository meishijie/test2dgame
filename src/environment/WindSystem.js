export default class WindSystem {
  constructor(scene) {
    this.scene = scene;
    this.t = 0;
    this.strength = 0; // -1..1
    this.enabled = true;
  }
  update(dt) {
    if (!this.enabled) return;
    this.t += dt * 0.3;
    // Smoothly vary wind with sine noise
    const base = Math.sin(this.t) * 0.6 + Math.sin(this.t*0.37)*0.4;
    this.strength = Phaser.Math.Clamp(base, -1, 1);
  }
  getWind() { return this.strength; }
}

