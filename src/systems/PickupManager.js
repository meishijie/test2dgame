import ObjectPool from '../utils/ObjectPool.js';
import Pickup from '../entities/Pickup.js';

export default class PickupManager {
  constructor(scene) {
    this.scene = scene;
    this.pool = new ObjectPool(() => new Pickup(scene), 80);
    this.active = [];
    this.magnetRadius = 0; // set by player magnet buff
  }
  drop(x, y) {
    // Weighted random: more likely to get core combat boosts
    const r = Math.random();
    const type = r < 0.4 ? 'rapid' : r < 0.75 ? 'multi' : r < 0.9 ? 'shield' : 'magnet';
    const p = this.pool.acquire();
    p.spawn(x, y, type);
    this.active.push(p);
  }
  update(dt, player, onPickup) {
    for (let i = 0; i < this.active.length; i++) {
      const p = this.active[i];
      if (!p.active) continue;
      // Idle spin
      p.sprite.rotation += dt * 1.5;
      // Magnet attraction
      if (this.magnetRadius > 0) {
        const dx = player.sprite.x - p.sprite.x; const dy = player.sprite.y - p.sprite.y;
        const d = Math.hypot(dx, dy);
        if (d < this.magnetRadius && d > 1) {
          p.sprite.x += (dx / d) * 280 * dt;
          p.sprite.y += (dy / d) * 280 * dt;
        }
      }
      // Player collision
      const dx = player.sprite.x - p.sprite.x; const dy = player.sprite.y - p.sprite.y;
      const rr = (player.radius + p.radius) * (player.radius + p.radius);
      if (dx*dx + dy*dy <= rr) {
        onPickup(p.type);
        p.kill();
        this.pool.release(p);
      }
    }
    if (this.active.length > 200) this._compact();
  }
  _compact() {
    const next = [];
    for (let i = 0; i < this.active.length; i++) if (this.active[i].active) next.push(this.active[i]);
    this.active = next;
  }
  reset() {
    for (const p of this.active) p.kill();
    this.active.length = 0;
  }
}

