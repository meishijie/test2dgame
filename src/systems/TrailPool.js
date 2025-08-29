import ObjectPool from '../utils/ObjectPool.js';

class TrailParticle {
  constructor(sprite) {
    this.sprite = sprite;
    this.active = false;
    this.life = 0; this.maxLife = 0.25;
    this.vx = 0; this.vy = 0;
  }
}

export default class TrailPool {
  constructor(scene, initial = 600) {
    this.scene = scene;
    this.pool = new ObjectPool(() => this._create(), initial);
    this.active = [];
  }
  _create() {
    const img = this.scene.add.image(-1000, -1000, 'dot').setBlendMode(Phaser.BlendModes.ADD);
    img.setActive(false).setVisible(false).setScale(0.7).setAlpha(0.6);
    return new TrailParticle(img);
  }
  spawn(x, y, tint = 0xffe066, scale = 0.7) {
    const p = this.pool.acquire();
    p.sprite.setTint(tint).setPosition(x, y).setScale(scale).setAlpha(0.6).setActive(true).setVisible(true);
    p.vx = 0; p.vy = 0; p.life = 0; p.maxLife = 0.25;
    p.active = true;
    this.active.push(p);
  }
  update(dt) {
    for (let i = 0; i < this.active.length; i++) {
      const p = this.active[i]; if (!p.active) continue;
      p.life += dt;
      const t = p.life / p.maxLife;
      p.sprite.alpha = 0.6 * (1 - t);
      p.sprite.scale *= (1 - dt*1.2);
      if (p.life >= p.maxLife) this._kill(p);
    }
    if (this.active.length > 1200) this._compact();
  }
  _kill(p) {
    p.active = false;
    p.sprite.setActive(false).setVisible(false);
    this.pool.release(p);
  }
  _compact() {
    const next = [];
    for (let i = 0; i < this.active.length; i++) if (this.active[i].active) next.push(this.active[i]);
    this.active = next;
  }
}

