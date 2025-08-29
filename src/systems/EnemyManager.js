import ObjectPool from '../utils/ObjectPool.js';
import Enemy from '../entities/Enemy.js';
import Trail from '../utils/Trail.js';

export default class EnemyManager {
  constructor(scene) {
    this.scene = scene;
    this.pool = new ObjectPool(() => new Enemy(scene), 400);
    this.active = [];
    this.spawnTimer = 0;
    this.wave = 0;
    this.spawnInterval = 2.3; // base seconds between waves
  }
  spawnAt(x, y, type = 'chaser') {
    const e = this.pool.acquire();
    e.spawn(x, y, type);
    this.active.push(e);
    this.scene.enemyGrid.insert(e);
    return e;
  }
  spawnWave() {
    this.wave++;
    // Smooth growth curve (affected by difficulty)
    const growthBase = Math.floor(this.wave ** 1.25) * 4;
    const mult = this.waveGrowthMult || 1.0;
    const count = Math.min(30 + Math.floor(growthBase * mult), 260);
    const w = this.scene.scale.width, h = this.scene.scale.height;

    // composition: introduce new types over time
    const pool = [];
    pool.push('chaser');
    if (this.wave >= 2) pool.push('shooter');
    if (this.wave >= 4) pool.push('tank');
    if (this.wave >= 5) pool.push('suicide');
    if (this.wave >= 3) pool.push('laser'); // laser enemies from wave 3
    if (this.wave >= 4) pool.push('splitter'); // splitter enemies from wave 4
    if (this.wave >= 6) pool.push('teleporter'); // teleporter enemies from wave 6

    let bossSpawned = false;
    const wantBoss = (this.wave % 6 === 0);

    for (let i = 0; i < count; i++) {
      const e = this.pool.acquire();
      // choose spawn origin (batch spawn near corners/edges)
      const batchCorner = Math.floor(Math.random()*4); // 0..3 corners
      const jitter = 80;
      let x, y;
      if (batchCorner === 0) { x = -20; y = -20 + Math.random()*jitter; }
      else if (batchCorner === 1) { x = w + 20; y = -20 + Math.random()*jitter; }
      else if (batchCorner === 2) { x = -20; y = h + 20 - Math.random()*jitter; }
      else { x = w + 20; y = h + 20 - Math.random()*jitter; }

      let type = pool[Math.floor(Math.random() * pool.length)];
      if (wantBoss && !bossSpawned && Math.random() < 0.08) { type = 'boss'; bossSpawned = true; }
      // snake formation: create small chains of chasers following each other
      if (this.wave >= 3 && Math.random() < 0.12) type = 'chaser_snake';

      e.spawn(x, y, type === 'chaser_snake' ? 'chaser' : type);
      this.active.push(e);
      this.scene.enemyGrid.insert(e);

      // if snake, add chain and link follow targets
      if (type === 'chaser_snake') {
        e.isSnakeHead = true; e.snekIndex = 0; e.headHistory = []; e.trail = new Trail(this.scene, 120);
        let prev = e;
        for (let j = 1; j <= 5; j++) { // make snake longer
          const e2 = this.pool.acquire();
          e2.spawn(x - j * 16, y - j * 16, 'chaser');
          e2.followTarget = prev; e2.followHead = e; e2.desiredDistance = 14; e2.snekIndex = j;
          this.active.push(e2);
          this.scene.enemyGrid.insert(e2);
          prev = e2;
        }
      }
    }

    // Ensure at least one boss on milestone waves
    if (wantBoss && !bossSpawned) {
      const e = this.pool.acquire();
      const x = Math.random() < 0.5 ? -20 : w + 20;
      const y = Math.random() * h;
      e.spawn(x, y, 'boss');
      this.active.push(e);
      this.scene.enemyGrid.insert(e);
    }
  }
  update(dt, player, bulletPool) {
    // Check boss only mode
    const bossOnly = this.scene.options && this.scene.options.bossOnly;

    if (bossOnly) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnWave();
        const waveDecay = this.wave * 0.04 * (this.batchSizeMult || 1.0);
        this.spawnTimer = Math.max(0.9, this.spawnInterval - waveDecay);
      }
    }
    // Update enemies and spatial grid
    for (let i = 0; i < this.active.length; i++) {
      const e = this.active[i];
      if (!e.active) continue;
      // snake head records trail
      if (e.isSnakeHead && e.trail) e.trail.push(e.sprite.x, e.sprite.y);
      e.update(dt, player, bulletPool);
      this.scene.enemyGrid.update(e);
    }
    if (this.active.length > 900) this._compact();
  }
  killEnemy(e) {
    e.kill();
    this.scene.enemyGrid.remove(e);
    this.pool.release(e);
  }
  reset() {
    for (const e of this.active) { e.kill(); }
    this.active.length = 0;
    this.scene.enemyGrid.clear();
    this.wave = 0; this.spawnTimer = 0;
  }
  spawnBossCenter() {
    const w = this.scene.scale.width, h = this.scene.scale.height;
    const e = this.spawnAt(w/2, -30, 'boss');
    return e;
  }
  _compact() {
    const next = [];
    for (let i = 0; i < this.active.length; i++) if (this.active[i].active) next.push(this.active[i]);
    this.active = next;
  }
}

