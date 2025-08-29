import ObjectPool from '../utils/ObjectPool.js';

class Popup {
  constructor(obj) {
    this.obj = obj; // Phaser.GameObjects.Text
    this.active = false;
    this.vy = -60;
    this.life = 0; this.maxLife = 0.7;
  }
}

export default class TextPopupPool {
  constructor(scene, initial = 50) {
    this.scene = scene;
    this.pool = new ObjectPool(() => this._create(), initial);
    this.active = [];
  }
  _create() {
    const text = this.scene.add.text(-1000, -1000, '', {
      fontFamily: 'monospace', fontSize: '12px', color: '#fff', stroke: '#000', strokeThickness: 2,
    }).setDepth(20);
    text.setActive(false).setVisible(false);
    return new Popup(text);
  }
  spawn(x, y, content, color = '#ffd966') {
    const p = this.pool.acquire();
    p.obj.setText(content).setPosition(x, y).setColor(color).setAlpha(1).setScale(1).setActive(true).setVisible(true);
    p.vy = -70;
    p.life = 0; p.maxLife = 0.7;
    p.active = true;
    this.active.push(p);
  }
  update(dt) {
    for (let i = 0; i < this.active.length; i++) {
      const p = this.active[i]; if (!p.active) continue;
      const t = p.obj;
      t.y += p.vy * dt; p.vy *= 0.98;
      p.life += dt;
      const a = 1 - (p.life / p.maxLife);
      t.alpha = a;
      if (p.life >= p.maxLife) this._kill(p);
    }
    if (this.active.length > 100) this._compact();
  }
  _kill(p) {
    p.active = false;
    p.obj.setActive(false).setVisible(false);
    this.pool.release(p);
  }
  _compact() {
    const next = [];
    for (let i = 0; i < this.active.length; i++) if (this.active[i].active) next.push(this.active[i]);
    this.active = next;
  }
}

