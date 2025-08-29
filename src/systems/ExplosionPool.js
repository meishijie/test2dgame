import ObjectPool from '../utils/ObjectPool.js';

class Particle {
  constructor(sprite) {
    this.sprite = sprite;
    this.active = false;
    this.vx = 0; this.vy = 0;
    this.life = 0; this.maxLife = 0.5;
  }
}

export default class ExplosionPool {
  constructor(scene, initial = 200) {
    this.scene = scene;
    this.pool = new ObjectPool(() => this._create(), initial);
    this.active = [];
  }
  _create() {
    const img = this.scene.add.image(-1000, -1000, 'dot');
    img.setActive(false).setVisible(false).setBlendMode(Phaser.BlendModes.ADD);
    return new Particle(img);
  }
  spawn(x, y, count = 12, color = 0xffcc66, speed = 180, options = {}) {
    const mult = (this.scene.options && this.scene.options.particles!=null) ? (0.6 + this.scene.options.particles*0.4) : 1;
    count = Math.max(6, Math.floor(count * mult));
    for (let i = 0; i < count; i++) {
      const p = this.pool.acquire();
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.6 + Math.random() * 0.8);
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.life = 0; p.maxLife = 0.4 + Math.random() * 0.3;
      p.active = true;
      p.sprite.setTint(color);
      p.sprite.setPosition(x, y).setAlpha(1).setScale(1).setActive(true).setVisible(true);
      this.active.push(p);
    }
  }
  update(dt) {
    for (let i = 0; i < this.active.length; i++) {
      const p = this.active[i]; if (!p.active) continue;
      const s = p.sprite;
      s.x += p.vx * dt; s.y += p.vy * dt;
      p.vx *= 0.92; p.vy *= 0.92;
      p.life += dt;
      const t = p.life / p.maxLife;
      s.alpha = 1 - t;
      s.scale = 0.8 + 0.4 * (1 - t);
      if (p.life >= p.maxLife) this._kill(p);
    }
    if (this.active.length > 300) this._compact();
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

