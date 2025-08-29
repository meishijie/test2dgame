export default class RainSystem {
  constructor(scene, count = 300) {
    this.scene = scene;
    this.drops = [];
    this.enabled = true;
    this.windX = 0;
    const w = scene.scale.width, h = scene.scale.height;
    for (let i = 0; i < count; i++) {
      const img = scene.add.image(Math.random()*w, Math.random()*h, 'raindrop')
        .setAlpha(0.45).setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
      const s = 0.6 + Math.random()*0.8; img.setScale(1, s);
      this.drops.push({ sprite: img, vy: 500 * (0.7 + Math.random()*0.6), vx: 0 });
    }
    scene.scale.on('resize', (sz)=>{ this._onResize(sz); });
  }
  _onResize(sz) {
    const w = sz.width, h = sz.height;
    for (const d of this.drops) {
      d.sprite.x = (d.sprite.x / this.scene.scale.width) * w;
      d.sprite.y = (d.sprite.y / this.scene.scale.height) * h;
    }
  }
  setWind(x) { this.windX = x; }
  update(dt) {
    if (!this.enabled) return;
    const w = this.scene.scale.width, h = this.scene.scale.height;
    for (const d of this.drops) {
      d.vx = this.windX * 0.6;
      d.sprite.x += d.vx * dt;
      d.sprite.y += d.vy * dt;
      if (d.sprite.y > h + 10 || d.sprite.x < -20 || d.sprite.x > w + 20) {
        d.sprite.y = -10; d.sprite.x = Math.random() * w;
      }
    }
  }
}

