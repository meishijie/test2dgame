export default class LightningSystem {
  constructor(scene) {
    this.scene = scene;
    this.timer = 0;
    this.interval = 3.5; // average seconds
    this.smallFlashProb = 0.6; // small vs big
  }
  update(dt) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = this.interval * (0.4 + Math.random()*1.2);
      if (Math.random() < this.smallFlashProb) {
        this._flash(0.18, 0.08, 0xffffff);
      } else {
        this._strike();
      }
    }
  }
  _flash(alpha = 0.18, dur = 80, color = 0xffffff) {
    const w = this.scene.scale.width, h = this.scene.scale.height;
    const rect = this.scene.add.rectangle(w/2, h/2, w, h, color, alpha).setDepth(150);
    this.scene.tweens.add({ targets: rect, alpha: 0, duration: dur, onComplete: ()=> rect.destroy() });
  }
  _strike() {
    const w = this.scene.scale.width, h = this.scene.scale.height;
    const x = Math.random()*w;
    // flash
    this._flash(0.35, 120, 0xcce8ff);
    // bolt line
    const g = this.scene.add.graphics().setDepth(160);
    g.lineStyle(2, 0xcce8ff, 0.9);
    const y0 = -20; let y = y0; let cx = x;
    g.beginPath(); g.moveTo(cx, y);
    while (y < h) {
      y += 20 + Math.random()*30; cx += -30 + Math.random()*60;
      g.lineTo(cx, y);
    }
    g.strokePath();
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 180, onComplete: ()=> g.destroy() });
  }
}

