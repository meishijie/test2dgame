import ObjectPool from '../utils/ObjectPool.js';

class Bullet {
  constructor(sprite) {
    this.sprite = sprite;
    this.active = false;
    this.vx = 0;
    this.vy = 0;
    this.speed = 0;
    this.radius = 4;
    this.friendly = true; // true = player's bullet; false = enemy's
    this.pierceCount = 0; // how many enemies it can pass through
    this.ricochet = 0; // how many wall bounces
    this.boomerang = false; // returns to player after short delay
    this.splitOnHit = 0; // spawn children on hit
    this.age = 0;
  }
}

export default class BulletPool {
  constructor(scene, textureKey = 'dot', initial = 500) {
    this.scene = scene;
    this.textureKey = textureKey;
    this.pool = new ObjectPool(() => this._createBullet(), initial);
    this.active = [];
    this.bounds = new Phaser.Geom.Rectangle(0, 0, scene.scale.width, scene.scale.height);
  }
  _createBullet() {
    const img = this.scene.add.image(-1000, -1000, this.textureKey);
    img.setActive(false).setVisible(false).setOrigin(0.5, 0.5);
    img.displayWidth = 6; img.displayHeight = 6;
    img.setBlendMode(Phaser.BlendModes.ADD);
    return new Bullet(img);
  }
  fire(x, y, dirX, dirY, speed, friendly = true, tint = 0xffd400, pierce = 0, mods = {}) {
    const b = this.pool.acquire();
    // normalize direction
    const len = Math.hypot(dirX, dirY) || 1;
    b.vx = (dirX / len) * speed;
    b.vy = (dirY / len) * speed;
    b.speed = speed;
    b.friendly = friendly;
    b.radius = friendly ? 6 : 5;
    b.pierceCount = pierce;
    b.ricochet = mods.ricochet || 0;
    b.boomerang = !!mods.boomerang;
    b.splitOnHit = mods.splitOnHit || 0;
    b.homing = !!mods.homing;
    b.homingDelay = mods.homing ? 0.3 : 0; // delay before homing starts
    b.homingTarget = null;
    b.age = 0;
    b.active = true;
    b.sprite.setTint(tint);
    b.sprite.setPosition(x, y).setActive(true).setVisible(true);
    this.active.push(b);
    return b;
  }
  kill(bullet) {
    bullet.active = false;
    bullet.sprite.setActive(false).setVisible(false);
    this.pool.release(bullet);
  }
  setBounds(w, h) {
    this.bounds.setSize(w, h);
  }
  update(dt, enemyGrid, player, onHitEnemy, onHitPlayer, enemyList = null) {
    const bw = this.bounds.width, bh = this.bounds.height;
    for (let i = 0; i < this.active.length; i++) {
      const b = this.active[i];
      if (!b.active) continue;
      const s = b.sprite;
      // homing logic (for friendly bullets only)
      if (b.friendly && b.homing && b.age > b.homingDelay) {
        // find or update target
        if (!b.homingTarget || !b.homingTarget.active) {
          b.homingTarget = this._findNearestEnemy(s.x, s.y, enemyList);
        }

        if (b.homingTarget) {
          const target = b.homingTarget;
          const dx = target.sprite.x - s.x;
          const dy = target.sprite.y - s.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 10) { // don't home if too close
            // gradually steer towards target
            const targetVx = (dx / dist) * b.speed;
            const targetVy = (dy / dist) * b.speed;
            const steerStrength = 2.5; // turning speed

            b.vx += (targetVx - b.vx) * steerStrength * dt;
            b.vy += (targetVy - b.vy) * steerStrength * dt;

            // maintain speed
            const currentSpeed = Math.hypot(b.vx, b.vy);
            if (currentSpeed > 0) {
              b.vx = (b.vx / currentSpeed) * b.speed;
              b.vy = (b.vy / currentSpeed) * b.speed;
            }
          }
        }
      }

      s.x += b.vx * dt;
      s.y += b.vy * dt;
      b.age += dt;
      // optional bullet trail (performance-aware)
      const trails = this.scene.trails;
      if (trails) {
        const vlen = Math.hypot(b.vx, b.vy);
        const baseRate = vlen > 500 ? 28 : vlen > 350 ? 16 : 0; // per second
        if (baseRate > 0) {
          const lvl = (this.scene.options && this.scene.options.particles!=null) ? this.scene.options.particles : 1; // 0..2
          const mult = 0.5 + lvl * 0.5; // 0.5,1.0,1.5
          const p = baseRate * mult * dt;
          if (Math.random() < p) trails.spawn(s.x, s.y, b.friendly ? 0xffe066 : 0xff99ff, 0.6);
        }
      }
      // boomerang: after 0.25s start steering back to player
      if (!b.friendly && b.boomerang) {
        // reserved for enemy if needed
      } else if (b.friendly && b.boomerang && b.age > 0.25) {
        const dxp = player.sprite.x - s.x; const dyp = player.sprite.y - s.y; const d = Math.hypot(dxp, dyp)||1;
        const steer = 6.0; // steering factor
        b.vx += (dxp/d) * b.speed * steer * dt;
        b.vy += (dyp/d) * b.speed * steer * dt;
        // normalize to keep approximate speed cap
        const vlen = Math.hypot(b.vx, b.vy)||1; const cap = b.speed*1.2; if (vlen>cap) { b.vx *= cap/vlen; b.vy *= cap/vlen; }
      }
      // Offscreen kill with small margin (ricochet if available)
      if (s.x < -10 || s.x > bw + 10) {
        if (b.ricochet > 0) { b.ricochet -= 1; b.vx *= -1; s.x = Phaser.Math.Clamp(s.x, -9, bw+9); }
        else { this.kill(b); continue; }
      }
      if (s.y < -10 || s.y > bh + 10) {
        if (b.ricochet > 0) { b.ricochet -= 1; b.vy *= -1; s.y = Phaser.Math.Clamp(s.y, -9, bh+9); }
        else { this.kill(b); continue; }
      }
      if (b.friendly) {
        // Broad-phase: query enemies near the bullet
        // Prefer exact list when provided (scene can pass active enemies)
        const candidates = enemyList || enemyGrid.queryNear(s.x, s.y, 48);
        for (const e of candidates) {
          if (!e.active) continue;
          const ex = e.sprite.x, ey = e.sprite.y;
          const dx = ex - s.x; const dy = ey - s.y;
          const rr = (e.radius + b.radius) * (e.radius + b.radius);
          if (dx * dx + dy * dy <= rr) {
            onHitEnemy && onHitEnemy(e, b);
            if (b.pierceCount > 0) {
              b.pierceCount -= 1;
              // continue flying (no kill)
            } else {
              // split-on-hit: spawn children if configured
              if (b.splitOnHit && b.splitOnHit > 0) {
                const baseAng = Math.atan2(b.vy, b.vx);
                const childMods = { ricochet: b.ricochet || 0, boomerang: !!b.boomerang, splitOnHit: b.splitOnHit - 1 };
                const speed = Math.max(300, b.speed * 0.9);
                const spread = 0.35;
                const a1 = baseAng + spread, a2 = baseAng - spread;
                this.fire(s.x, s.y, Math.cos(a1), Math.sin(a1), speed, true, 0xffe066, 0, childMods);
                this.fire(s.x, s.y, Math.cos(a2), Math.sin(a2), speed, true, 0xffe066, 0, childMods);
              }
              this.kill(b);
              break;
            }
          }
        }
      } else {
        // Enemy bullet vs player
        const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
        const rr = (player.radius + b.radius) * (player.radius + b.radius);
        if (dx * dx + dy * dy <= rr) {
          onHitPlayer && onHitPlayer(b);
          this.kill(b);
        }
      }
    }
    // Optional compaction: remove inactive from tail occasionally to keep array lean
    if (this.active.length > 2000) this._compact();
  }
  _compact() {
    const next = [];
    for (let i = 0; i < this.active.length; i++) if (this.active[i].active) next.push(this.active[i]);
    this.active = next;
  }

  _findNearestEnemy(x, y, enemyList) {
    if (!enemyList || enemyList.length === 0) return null;

    let nearest = null;
    let nearestDist = Infinity;

    for (const enemy of enemyList) {
      if (!enemy.active) continue;
      const dx = enemy.sprite.x - x;
      const dy = enemy.sprite.y - y;
      const dist = dx * dx + dy * dy; // use squared distance for performance

      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = enemy;
      }
    }

    return nearest;
  }
}

