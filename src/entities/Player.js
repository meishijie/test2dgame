export default class Player {
  constructor(scene, x, y) {
    this.scene = scene;
    this.sprite = scene.add.image(x, y, 'player');
    this.sprite.setOrigin(0.5, 0.5);
    this.sprite.setDepth(1);
    this.baseSpeed = 260;
    this.speed = this.baseSpeed;
    this.radius = 10;
    this.fireCooldown = 0;
    this.baseFireRate = 0.12;
    this.fireRate = this.baseFireRate; // seconds per shot
    this.alive = true;
    this.moveVec = new Phaser.Math.Vector2();

    // Health and i-frames
    this.maxHP = 3;
    this.hp = this.maxHP;
    this.iTime = 0; // invulnerability timer

    // Dash
    this.dashCooldown = 0;
    this.dashDuration = 0;
    this.dashSpeed = 700;
    this.dashCdTime = 2.0; // seconds
    this.dashDurTime = 0.18;

    // Power-ups
    this.multiShot = 0; // seconds remaining
    this.rapidFire = 0; // seconds remaining

    // Weapon mods
    this.weaponMods = {
      ricochet: 0,
      boomerang: false,
      split: 0,
      homing: false
    };
  }
  update(dt, bulletPool) {
    if (!this.alive) return;
    const cursors = this.scene.cursors;
    const pointer = this.scene.input.activePointer;

    // timers
    this.iTime = Math.max(0, this.iTime - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.dashDuration = Math.max(0, this.dashDuration - dt);
    this.multiShot = Math.max(0, this.multiShot - dt);
    this.rapidFire = Math.max(0, this.rapidFire - dt);

    // speed modifiers
    this.speed = this.dashDuration > 0 ? this.dashSpeed : this.baseSpeed;
    this.fireRate = this.rapidFire > 0 ? this.baseFireRate * 0.5 : this.baseFireRate;

    this.moveVec.set(0, 0);
    if (cursors.left.isDown || this.scene.keys.A.isDown) this.moveVec.x -= 1;
    if (cursors.right.isDown || this.scene.keys.D.isDown) this.moveVec.x += 1;
    if (cursors.up.isDown || this.scene.keys.W.isDown) this.moveVec.y -= 1;
    if (cursors.down.isDown || this.scene.keys.S.isDown) this.moveVec.y += 1;

    if (this.moveVec.lengthSq() > 0) this.moveVec.normalize();
    this.sprite.x += this.moveVec.x * this.speed * dt;
    this.sprite.y += this.moveVec.y * this.speed * dt;

    // Clamp to viewport
    const w = this.scene.scale.width, h = this.scene.scale.height;
    this.sprite.x = Phaser.Math.Clamp(this.sprite.x, 10, w - 10);
    this.sprite.y = Phaser.Math.Clamp(this.sprite.y, 10, h - 10);

    // Dash input (Shift or Right Mouse)
    if ((this.scene.keys.SHIFT.isDown || pointer.rightButtonDown()) && this.dashCooldown <= 0) {
      if (this.moveVec.lengthSq() > 0) {
        this.dashDuration = this.dashDurTime;
        this.dashCooldown = this.dashCdTime;
        this.iTime = Math.max(this.iTime, 0.15); // brief i-frames on dash start
      }
    }
    // dash trail
    if (this.dashDuration > 0 && this.scene.trails) {
      this.scene.trails.spawn(this.sprite.x, this.sprite.y, 0xffffff, 0.9);
    }

    // Shooting towards pointer
    this.fireCooldown -= dt;
    if ((pointer.isDown || this.scene.keys.SPACE.isDown) && this.fireCooldown <= 0) {
      const dx = pointer.worldX - this.sprite.x;
      const dy = pointer.worldY - this.sprite.y;
      // multishot pattern
      const pierce = this.pierce || 0;
      if (this.multiShot > 0) {
        const base = Math.atan2(dy, dx);
        const spread = 0.12;
        for (let i = -1; i <= 1; i++) {
          const ang = base + i * spread;
          bulletPool.fire(this.sprite.x, this.sprite.y, Math.cos(ang), Math.sin(ang), 600, true, 0xffe066, pierce, {
            ricochet: this.weaponMods.ricochet,
            boomerang: this.weaponMods.boomerang,
            splitOnHit: this.weaponMods.split,
            homing: this.weaponMods.homing
          });
        }
      } else {
        bulletPool.fire(this.sprite.x, this.sprite.y, dx, dy, 600, true, 0xffe066, pierce, {
          ricochet: this.weaponMods.ricochet,
          boomerang: this.weaponMods.boomerang,
          splitOnHit: this.weaponMods.split,
          homing: this.weaponMods.homing
        });
      }
      if (this.scene.sfx) this.scene.sfx.playShoot();
      this.fireCooldown = this.fireRate;
    }
  }
  takeHit() {
    if (this.iTime > 0 || !this.alive) return false;
    this.hp -= 1;
    this.iTime = 1.0; // 1 sec invulnerability
    if (this.hp <= 0) { this.kill(); return true; }
    return false;
  }
  applyPowerUp(type) {
    if (type === 'rapid') this.rapidFire = Math.max(this.rapidFire, 8.0);
    if (type === 'multi') this.multiShot = Math.max(this.multiShot, 8.0);

    // Weapon mods
    if (type === 'ricochet') this.weaponMods.ricochet = Math.min(this.weaponMods.ricochet + 1, 3);
    if (type === 'boomerang') this.weaponMods.boomerang = true;
    if (type === 'split') this.weaponMods.split = Math.min(this.weaponMods.split + 2, 6);
    if (type === 'homing') this.weaponMods.homing = true;
  }
  kill() { this.alive = false; this.sprite.setTint(0x777777); }
  revive(x, y) {
    this.alive = true; this.sprite.setPosition(x, y); this.sprite.setTint(0xffffff);
    this.hp = this.maxHP; this.iTime = 0; this.multiShot = 0; this.rapidFire = 0;
    this.dashCooldown = 0; this.dashDuration = 0;
    this.weaponMods = { ricochet: 0, boomerang: false, split: 0, homing: false };
  }
}

