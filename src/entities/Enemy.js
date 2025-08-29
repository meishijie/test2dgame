export default class Enemy {
  constructor(scene) {
    this.scene = scene;
    this.sprite = scene.add.image(-1000, -1000, 'enemy');
    this.sprite.setOrigin(0.5, 0.5);
    this.sprite.setDepth(0);
    this.active = false;
    this.type = 'chaser';
    this.speed = 80;
    this.radius = 8;
    this.hp = 1;
    this.maxHP = 1;
    this.fireCooldown = 0;
    this.fireRate = 1.5;
    this.explodes = false; // suicide variant
    this.followTarget = null;
    this.desiredDistance = 16;
    // Snake formation support
    this.isSnakeHead = false;
    this.followHead = null;
    this.snekIndex = 0;
    this.headHistory = [];
    this.trailGap = 6; // samples per segment
    // Boss phase
    this.phase = 1;
    this.phaseTimer = 0;
    this.summonTimer = 0;
    this.dashCD = 0;
    this.dashTime = 0;
    this.dashing = false;
    this.telegraph = 0;
    this.dashVX = 0; this.dashVY = 0;
    // Boss pattern cadence
    this.patternState = 'spiral';
    this.patternTimer = 0;
    // Laser enemy specific
    this.laserCharging = false;
    this.laserFiring = false;
    this.laserChargeTime = 0;
    this.laserFireTime = 0;
    this.laserAngle = 0;
    // Teleporter enemy specific
    this.teleportCD = 0;
    this.teleporting = false;
    this.teleportTime = 0;
    this.prePortPos = { x: 0, y: 0 };
    // Splitter enemy specific
    this.isSplit = false; // true if this is a split offspring
    this.splitSize = 1.0; // visual size multiplier
  }
  spawn(x, y, type = 'chaser') {
    this.active = true;
    this.type = type;
    this.speed = type === 'chaser' ? 110 : type === 'shooter' ? 70 : type === 'boss' ? 50 : type === 'laser' ? 40 : type === 'teleporter' ? 90 : type === 'splitter' ? 80 : 60;
    // base fire rates (seconds per trigger)
    let baseFR = 2.2; // default slower
    if (type === 'shooter') baseFR = 1.9;
    else if (type === 'tank') baseFR = 2.8;
    else if (type === 'chaser') baseFR = 2.6;
    else if (type === 'boss') baseFR = 1.5;
    else if (type === 'laser') baseFR = 3.5; // laser charges slowly
    else if (type === 'teleporter') baseFR = 2.8; // teleporter shoots after teleport
    else if (type === 'splitter') baseFR = 2.4; // splitter moderate fire rate
    // difficulty factor: easy slower, hard faster
    const d = (this.scene.options && this.scene.options.difficulty!=null) ? this.scene.options.difficulty : 1;
    const diffFactor = d===0 ? 1.35 : d===1 ? 1.0 : 0.85;
    this.fireRate = baseFR * diffFactor;
    this.explodes = (type === 'suicide');
    this.followTarget = null; this.desiredDistance = 16;
    this.phase = 1; this.phaseTimer = 0; this.summonTimer = 0; this.dashing = false; this.telegraph = 0; this.dashCD = 0; this.dashTime = 0;
    this.laserCharging = false; this.laserFiring = false; this.laserChargeTime = 0; this.laserFireTime = 0; this.laserAngle = 0;
    this.teleportCD = (type === 'teleporter') ? 3.0 : 0; this.teleporting = false; this.teleportTime = 0;
    this.isSplit = false; this.splitSize = 1.0;
    this.sprite.setPosition(x, y).setVisible(true).setActive(true);
    let tint = 0xff3b30;
    if (type === 'shooter') tint = 0xff5e57;
    else if (type === 'tank') tint = 0xff7730;
    else if (type === 'suicide') tint = 0xff00aa;
    else if (type === 'boss') tint = 0x9b59b6;
    else if (type === 'laser') tint = 0xff6b35;
    else if (type === 'teleporter') tint = 0x00d4ff;
    else if (type === 'splitter') tint = 0xff9500;
    this.sprite.setTint(tint);
    this.radius = type === 'boss' ? 16 : 8;
    // HP setup (splitter has 2 HP, others 1, boss 30)
    this.maxHP = (type === 'boss') ? 30 : (type === 'splitter' && !this.isSplit) ? 2 : 1;
    this.hp = this.maxHP;
    this.fireCooldown = Phaser.Math.FloatBetween(0, this.fireRate);
  }
  update(dt, player, bulletPool) {
    if (!this.active) return;
    const s = this.sprite;
    // Movement
    if (this.followTarget && this.followTarget.active) {
      // Snake body follows target's trail with delay
      const head = this.followHead || this.followTarget;
      if (head && head.trail) {
        const sample = head.trail.sample(this.snekIndex * (head.trailGap||6));
        if (sample) { s.x += (sample.x - s.x) * 10 * dt; s.y += (sample.y - s.y) * 10 * dt; }
      }
      // add slight sine wiggle based on index for more organic feel
      s.x += Math.sin((this.scene.time.now/200) + this.snekIndex) * 8 * dt;
      s.y += Math.cos((this.scene.time.now/200) + this.snekIndex) * 8 * dt;
    } else if (this.type === 'chaser' || this.type === 'tank' || this.type === 'suicide') {
      const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
      const len = Math.hypot(dx, dy) || 1;
      s.x += (dx / len) * this.speed * dt;
      s.y += (dy / len) * this.speed * dt;
    } else if (this.type === 'shooter') {
      // keep distance
      const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 220) { s.x += (dx / dist) * this.speed * dt; s.y += (dy / dist) * this.speed * dt; }
      else { s.x += (-dy / dist) * this.speed * 0.8 * dt; s.y += (dx / dist) * this.speed * 0.8 * dt; }
    } else if (this.type === 'laser') {
      // laser enemy: slow movement, stops to charge laser
      const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (!this.laserCharging && !this.laserFiring) {
        // normal movement: keep medium distance
        if (dist > 180) { s.x += (dx / dist) * this.speed * dt; s.y += (dy / dist) * this.speed * dt; }
        else if (dist < 120) { s.x += (-dx / dist) * this.speed * dt; s.y += (-dy / dist) * this.speed * dt; }
        else { s.x += (-dy / dist) * this.speed * 0.3 * dt; s.y += (dx / dist) * this.speed * 0.3 * dt; }
      }
      // laser charging/firing logic
      if (this.laserCharging) {
        this.laserChargeTime -= dt;
        // charging visual effect
        if (Math.floor(this.scene.time.now / 100) % 2) s.setTint(0xffff00);
        else s.setTint(0xff6b35);
        if (this.laserChargeTime <= 0) {
          this.laserCharging = false; this.laserFiring = true; this.laserFireTime = 0.4;
          s.setTint(0xff6b35); // restore normal tint
        }
      } else if (this.laserFiring) {
        this.laserFireTime -= dt;
        // fire laser beam (damage player if in line)
        if (this.laserFireTime > 0) {
          const laserLength = 800;
          const endX = s.x + Math.cos(this.laserAngle) * laserLength;
          const endY = s.y + Math.sin(this.laserAngle) * laserLength;
          // check if player is in laser path
          const px = player.sprite.x, py = player.sprite.y;
          const dist = this._pointToLineDistance(px, py, s.x, s.y, endX, endY);
          if (dist < player.radius + 8) {
            // player hit by laser - trigger damage
            if (this.scene.onPlayerHit) this.scene.onPlayerHit();
          }
          // draw laser beam
          if (this.scene.add && this.laserFireTime > 0.35) { // only draw for first bit
            const beam = this.scene.add.graphics().setDepth(10);
            beam.lineStyle(6, 0xff0000, 0.9);
            beam.lineBetween(s.x, s.y, endX, endY);
            this.scene.tweens.add({ targets: beam, alpha: 0, duration: 50, onComplete: ()=> beam.destroy() });
          }
        }
        if (this.laserFireTime <= 0) this.laserFiring = false;
      }
    } else if (this.type === 'teleporter') {
      // teleporter enemy: normal chase until teleport time
      this.teleportCD -= dt;
      if (this.teleporting) {
        this.teleportTime -= dt;
        if (this.teleportTime <= 0) {
          // teleport complete, become visible and active
          this.teleporting = false;
          this.sprite.setAlpha(1).setTint(0x00d4ff);
          this.teleportCD = 3.0; // reset cooldown
        } else {
          // still teleporting, invisible
          this.sprite.setAlpha(0.3);
        }
      } else {
        // normal movement
        const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
        const dist = Math.hypot(dx, dy) || 1;
        s.x += (dx / dist) * this.speed * dt;
        s.y += (dy / dist) * this.speed * dt;

        // check if should teleport
        if (this.teleportCD <= 0) {
          this.teleporting = true;
          this.teleportTime = 0.5; // teleport duration
          this.prePortPos.x = s.x; this.prePortPos.y = s.y;
          // teleport particles at old position
          if (this.scene.explosions) {
            this.scene.explosions.spawn(s.x, s.y, 8, 0x00d4ff, 150);
          }
          // choose new position near player
          const angle = Math.random() * Math.PI * 2;
          const distance = 80 + Math.random() * 60; // 80-140 pixels from player
          const newX = player.sprite.x + Math.cos(angle) * distance;
          const newY = player.sprite.y + Math.sin(angle) * distance;
          // clamp to screen bounds
          const w = this.scene.scale.width, h = this.scene.scale.height;
          s.x = Math.max(20, Math.min(w-20, newX));
          s.y = Math.max(20, Math.min(h-20, newY));
        }
      }
    } else if (this.type === 'splitter') {
      // splitter enemy: normal chase movement
      const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      const speedMult = this.isSplit ? 1.3 : 1.0; // split offspring are faster
      s.x += (dx / dist) * this.speed * speedMult * dt;
      s.y += (dy / dist) * this.speed * speedMult * dt;

      // visual size based on split status
      if (this.isSplit && this.splitSize > 0.7) {
        this.splitSize = Math.max(0.7, this.splitSize - dt * 0.5); // shrink to 70% size
        s.setScale(this.splitSize);
      }
    } else if (this.type === 'boss') {
      // phase-based movement
      const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y; const dist = Math.hypot(dx, dy) || 1;
      if (this.phase === 1) {
        s.x += (dx / dist) * this.speed * 0.55 * dt + Math.sin(this.scene.time.now/300) * 20 * dt;
        s.y += (dy / dist) * this.speed * 0.55 * dt + Math.cos(this.scene.time.now/300) * 20 * dt;
      } else {
        // dash state machine
        this.dashCD -= dt; this.dashTime -= dt; this.telegraph -= dt;
        if (!this.dashing && this.dashCD <= 0) {
          // telegraph before dash
          this.telegraph = 0.4; this.dashCD = 5.0; this.dashing = true;
          // banner and slight shake
          if (this.scene.banner) this.scene.banner.show('DASH!');
          this.scene.shake(80, 0.003);
          // tint flicker telegraph
          this.scene.tweens.add({ targets: s, alpha: 0.5, duration: 80, yoyo: true, repeat: 4, onComplete:()=> s.setAlpha(1)});
          // compute dash vector to player
          this.dashVX = (dx / dist) * (this.speed * 4.2);
          this.dashVY = (dy / dist) * (this.speed * 4.2);
          this.dashTime = 0.38;
        }
        if (this.dashing) {
          if (this.telegraph > 0) {
            // still telegraphing, slight wobble
            s.x += Math.sin(this.scene.time.now/80) * 10 * dt;
            s.y += Math.cos(this.scene.time.now/80) * 10 * dt;
          } else if (this.dashTime > 0) {
            // dash move
            s.x += this.dashVX * dt;
            s.y += this.dashVY * dt;
            if (this.scene.trails) this.scene.trails.spawn(s.x, s.y, 0xffbbff, 0.8);
          } else {
            // dash end burst
            if (this.scene && this.scene.bullets) {
              for (let i = 0; i < 10; i++) {
                const ang = (i/10)*Math.PI*2;
                this.scene.bullets.fire(s.x, s.y, Math.cos(ang), Math.sin(ang), 260, false, 0xff99ff);
              }
            }
            this.dashing = false;
          }
        } else {
          // normal phase 2 drift
          s.x += (dx / dist) * this.speed * 0.75 * dt + Math.sin(this.scene.time.now/220) * 30 * dt;
          s.y += (dy / dist) * this.speed * 0.75 * dt + Math.cos(this.scene.time.now/220) * 30 * dt;
        }
      }
    }

    // Boss bar update (continuous)
    if (this.type === 'boss') {
      const t = (this.maxHP>0)? (this.hp/this.maxHP):0;
      if (this.scene.bossBar) { this.scene.bossBar.show('BOSS'); this.scene.bossBar.setProgress(t); }
    } else {
      // hit flash feedback for non-boss when damaged
      if (this.hp < this.maxHP) {
        this.sprite.setTint(0xffffff);
        this.scene.tweens.add({ targets: this.sprite, tint: 0xff3b30, duration: 80 });
      }
    }

    // Suicide explode when close
    if (this.explodes) {
      const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
      const rr = (player.radius + 10) * (player.radius + 10);
      if (dx*dx + dy*dy < rr) {
        this.hp = 0; // explode now
      }
    }

    // Phase switching and Firing
    this.fireCooldown -= dt;
    if (this.type === 'boss') {
      const hpT = this.hp / this.maxHP;
      if (this.phase === 1 && hpT <= 0.5) { this.phase = 2; this.fireRate = Math.max(0.9, this.fireRate * 0.9); if(this.scene.banner) this.scene.banner.show('PHASE 2'); }
      this.phaseTimer += dt;
    }
    if (this.fireCooldown <= 0) {
      if (this.type === 'boss') {
      const t = (this.maxHP>0)? (this.hp/this.maxHP):0;
      if (this.scene.bossBar) {
        this.scene.bossBar.show('BOSS');
        this.scene.bossBar.setProgress(t);
      }
    }

    if (this.type === 'shooter') {
        // 3-way aimed spread (slower)
        const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
        const base = Math.atan2(dy, dx);
        const spread = 0.22;
        for (let i = -1; i <= 1; i++) {
          const ang = base + i * spread;
          bulletPool.fire(s.x, s.y, Math.cos(ang), Math.sin(ang), 160, false, 0xffd400);
        }
      } else if (this.type === 'tank') {
        // radial burst (slower)
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2;
          bulletPool.fire(s.x, s.y, Math.cos(ang), Math.sin(ang), 140, false, 0xffcc00);
        }
      } else if (this.type === 'chaser') {
        // occasional aimed shot (slower)
        const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
        bulletPool.fire(s.x, s.y, dx, dy, 180, false, 0xffd400);
      } else if (this.type === 'laser') {
        // laser enemy: start charging
        if (!this.laserCharging && !this.laserFiring) {
          this.laserCharging = true;
          this.laserChargeTime = 0.8; // charge time
          const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
          this.laserAngle = Math.atan2(dy, dx); // lock aim direction
          // draw warning line
          if (this.scene.add) {
            const line = this.scene.add.graphics().setDepth(5);
            line.lineStyle(2, 0xff0000, 0.6);
            const endX = s.x + Math.cos(this.laserAngle) * 800;
            const endY = s.y + Math.sin(this.laserAngle) * 800;
            line.lineBetween(s.x, s.y, endX, endY);
            this.scene.tweens.add({ targets: line, alpha: 0, duration: 800, onComplete: ()=> line.destroy() });
          }
        }
      } else if (this.type === 'teleporter') {
        // teleporter: shoot 3-way spread after teleport
        if (!this.teleporting) {
          const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
          const base = Math.atan2(dy, dx);
          const spread = 0.3;
          for (let i = -1; i <= 1; i++) {
            const ang = base + i * spread;
            bulletPool.fire(s.x, s.y, Math.cos(ang), Math.sin(ang), 170, false, 0x00d4ff);
          }
          // teleport particles after shooting
          if (this.scene.explosions) {
            this.scene.explosions.spawn(s.x, s.y, 6, 0x00d4ff, 120);
          }
        }
      } else if (this.type === 'splitter') {
        // splitter: single aimed shot (split offspring don't shoot)
        if (!this.isSplit) {
          const dx = player.sprite.x - s.x; const dy = player.sprite.y - s.y;
          bulletPool.fire(s.x, s.y, dx, dy, 160, false, 0xff9500);
        }
      } else if (this.type === 'boss') {
        // Phase-based cadence: spiral -> fan -> summon -> (repeat)
        const isP2 = (this.phase === 2);
        this.patternTimer += this.fireRate;
        if (this.patternState === 'spiral') {
          const t = this.scene.time.now * 0.004 * (isP2 ? 1.4 : 1.0);
          const count = isP2 ? 24 : 16;
          for (let i = 0; i < count; i++) {
            const ang = t + (i / count) * Math.PI * 2;
            bulletPool.fire(s.x, s.y, Math.cos(ang), Math.sin(ang), 200 + (isP2?20:0), false, 0xffd400);
          }
          if (this.patternTimer >= (isP2 ? 1.2 : 1.6)) { this.patternTimer = 0; this.patternState = 'fan'; }
        } else if (this.patternState === 'fan') {
          const base = Math.atan2(player.sprite.y - s.y, player.sprite.x - s.x);
          const fanCount = isP2 ? 7 : 5;
          const spread = 0.5;
          for (let j = -Math.floor(fanCount/2); j <= Math.floor(fanCount/2); j++) {
            const ang = base + j * (spread / fanCount * 2);
            bulletPool.fire(s.x, s.y, Math.cos(ang), Math.sin(ang), 200, false, 0xffcc00);
          }
          if (this.patternTimer >= (isP2 ? 1.0 : 1.4)) { this.patternTimer = 0; this.patternState = 'summon'; }
        } else if (this.patternState === 'summon') {
          if (isP2 && this.scene.enemies) {
            // summon a small snake
            const mgr = this.scene.enemies;
            const ex = s.x + (Math.random()<0.5?-120:120);
            const ey = s.y + (Math.random()<0.5?-80:80);
            const head = mgr.spawnAt(ex, ey, 'chaser');
            head.isSnakeHead = true; head.trail = { points: [] , cap: 80, push(x,y){ this.points.push({x,y}); if(this.points.length>this.cap)this.points.shift(); }, sample(off){ const idx=Math.max(0, this.points.length-1-off); return this.points[idx]; } };
            let prev = head;
            for (let k = 1; k <= 3; k++) {
              const e2 = mgr.spawnAt(ex - k*14, ey - k*14, 'chaser');
              e2.followTarget = prev; e2.followHead = head; e2.snekIndex = k; e2.desiredDistance = 14;
              prev = e2;
            }
          }
          if (this.patternTimer >= 0.6) { this.patternTimer = 0; this.patternState = 'spiral'; }
        }
      }
      this.fireCooldown = this.fireRate;
    }
  }
  damage(amount = 1) {
    this.hp -= amount;
    if (this.hp <= 0) this.kill();
  }
  kill() {
    // Handle splitter splitting before death
    if (this.type === 'splitter' && !this.isSplit && this.scene.enemies) {
      this.splitIntoTwo();
    }

    this.active = false;
    this.sprite.setActive(false).setVisible(false);
    if (this.type === 'boss' && this.scene.bossBar) this.scene.bossBar.hide();
  }

  splitIntoTwo() {
    const s = this.sprite;
    const mgr = this.scene.enemies;

    // Create split particles effect
    if (this.scene.explosions) {
      this.scene.explosions.spawn(s.x, s.y, 12, 0xff9500, 180);
    }

    // Spawn two smaller splitters
    for (let i = 0; i < 2; i++) {
      const angle = (i * Math.PI) + Math.random() * 0.5 - 0.25; // spread them apart
      const distance = 25 + Math.random() * 15;
      const newX = s.x + Math.cos(angle) * distance;
      const newY = s.y + Math.sin(angle) * distance;

      const split = mgr.spawnAt(newX, newY, 'splitter');
      if (split) {
        split.isSplit = true; // mark as split offspring
        split.splitSize = 0.7; // smaller size
        split.sprite.setScale(0.7);
        split.maxHP = 1; split.hp = 1; // split offspring have 1 HP
        split.speed *= 1.3; // faster movement

        // Add slight velocity push
        const pushX = Math.cos(angle) * 30;
        const pushY = Math.sin(angle) * 30;
        this.scene.tweens.add({
          targets: split.sprite,
          x: split.sprite.x + pushX,
          y: split.sprite.y + pushY,
          duration: 200,
          ease: 'Quad.easeOut'
        });
      }
    }
  }
  // Helper: point to line segment distance
  _pointToLineDistance(px, py, x1, y1, x2, y2) {
    const A = px - x1; const B = py - y1; const C = x2 - x1; const D = y2 - y1;
    const dot = A * C + B * D; const lenSq = C * C + D * D;
    if (lenSq === 0) return Math.hypot(A, B);
    const param = Math.max(0, Math.min(1, dot / lenSq));
    const xx = x1 + param * C; const yy = y1 + param * D;
    return Math.hypot(px - xx, py - yy);
  }
}

