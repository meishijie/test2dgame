import Player from '../entities/Player.js';
import EnemyManager from '../systems/EnemyManager.js';
import BulletPool from '../systems/BulletPool.js';
import SpatialHashGrid from '../utils/SpatialHashGrid.js';
import PickupManager from '../systems/PickupManager.js';
import ExplosionPool from '../systems/ExplosionPool.js';
import TextPopupPool from '../systems/TextPopupPool.js';
import SoundManager from '../systems/SoundManager.js';
import PauseMenu from '../ui/PauseMenu.js';
import BossBar from '../ui/BossBar.js';
import Juice from '../effects/Juice.js';
import RainSystem from '../environment/RainSystem.js';
import LightningSystem from '../environment/LightningSystem.js';
import WindSystem from '../environment/WindSystem.js';
import UpgradeMenu from '../ui/UpgradeMenu.js';
import { pickWeaponOptions } from '../ui/UpgradeMenu2.js';
import TrailPool from '../systems/TrailPool.js';
import Banner from '../ui/Banner.js';
import OptionsMenu from '../ui/OptionsMenu.js';
import Stats from '../systems/Stats.js';
import PostProcessManager from '../systems/PostProcessManager.js';

export default class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  preload() {}

  create() {
    // Generate simple textures (single draw call images)
    const g = this.add.graphics();
    // player: white square 18x18
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 18, 18);
    g.generateTexture('player', 18, 18);
    g.clear();
    // dot bullet
    g.fillStyle(0xffd400, 1);
    g.fillCircle(3, 3, 3);
    g.generateTexture('dot', 6, 6);
    g.clear();
    // enemy square 14x14 (base color; we'll tint per type)
    g.fillStyle(0xff3b30, 1);
    g.fillRect(0, 0, 14, 14);
    g.generateTexture('enemy', 14, 14);
    g.clear();
    // pickups
    g.lineStyle(2, 0x4cd964, 1);
    g.strokeCircle(10, 10, 8);
    g.generateTexture('pickup_rapid', 20, 20);
    g.clear();
    g.lineStyle(2, 0x5ac8fa, 1);
    g.strokeTriangle(10, 3, 18, 18, 2, 18);
    g.generateTexture('pickup_multi', 20, 20);
    g.clear();
    g.lineStyle(2, 0xffcc00, 1);
    g.strokeRoundedRect(2, 2, 16, 16, 4);
    g.generateTexture('pickup_shield', 20, 20);
    g.clear();
    g.lineStyle(2, 0xff66ff, 1);
    g.strokeCircle(10, 10, 6);
    g.strokeCircle(10, 10, 3);
    g.generateTexture('pickup_magnet', 20, 20);
    g.destroy();

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE,SHIFT,ESC,M,O,B,P,L,T,C,S,H');

    this.enemyGrid = new SpatialHashGrid(64);

    this.player = new Player(this, this.scale.width / 2, this.scale.height / 2);
    this.bullets = new BulletPool(this, 'dot', 1500);
    this.enemies = new EnemyManager(this);
    this.pickups = new PickupManager(this);
    this.explosions = new ExplosionPool(this);
    this.popups = new TextPopupPool(this);
    this.trails = new TrailPool(this);
    this.sfx = new SoundManager(this);
    this.juice = new Juice(this);
    
    // Post-processing manager
    this.postProcess = new PostProcessManager(this);

    // Environment systems (lightweight)
    // generate tiny textures for rain
    const gg = this.add.graphics(); gg.fillStyle(0xc8e6ff, 1); gg.fillRect(0,0,2,10); gg.generateTexture('raindrop', 2, 10); gg.destroy();
    this.wind = new WindSystem(this);
    // this.rain = new RainSystem(this, 280);
    this.lightning = new LightningSystem(this);

    this.score = 0; this.timeSurvived = 0; this.gameOver = false;
    this.stats = new Stats();

    // UI text
    this.hud = this.add.text(10, 10, 'Score: 0\nTime: 0.0', { fontFamily: 'monospace', fontSize: '14px', color: '#eee' }).setDepth(10).setScrollFactor(0);
    this.statsText = this.add.text(10, this.scale.height - 36, '', { fontFamily:'monospace', fontSize:'12px', color:'#aaa'}).setDepth(10);
    this.statsText = this.add.text(10, this.scale.height-40, '', { fontFamily:'monospace', fontSize:'12px', color:'#aaa'}).setDepth(10);
    this.bossBar = new BossBar(this);
    this.banner = new Banner(this);
    this.centerText = this.add.text(this.scale.width/2, this.scale.height/2, '', { fontFamily: 'monospace', fontSize: '24px', color: '#eee' }).setOrigin(0.5).setDepth(10);
    this.buffText = this.add.text(10, 50, '', { fontFamily: 'monospace', fontSize: '14px', color: '#9cf' }).setDepth(10);
    this.upgradeMenu = new UpgradeMenu(this, (choice)=> this.applyUpgrade(choice));

    // Resize handling
    this.scale.on('resize', (sz) => {
      const w = sz.width, h = sz.height;
      this.bullets.setBounds(w, h);
      this.centerText.setPosition(w/2, h/2);
    });

    // Restart on click when over
    this.input.on('pointerdown', () => {
      if (this.gameOver) this.restart();
    });
    // Camera shake settings kept light to protect performance
    this.cameras.main.setRoundPixels(true);

    // Pause menu
    this.pauseMenu = new PauseMenu(this);
    this.optionsMenu = new OptionsMenu(this);
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard.on('keydown-O', () => this.toggleOptions());
    // debug hotkeys: B=spawn Boss, P=phase2, L=Laser, T=Teleporter, S=Splitter, H=Homing
    this.input.keyboard.on('keydown-B', () => this.spawnBossNow());
    this.input.keyboard.on('keydown-P', () => this.forceBossPhase2());
    this.input.keyboard.on('keydown-L', () => this.spawnLaserEnemy());
    this.input.keyboard.on('keydown-T', () => this.spawnTeleporterEnemy());
    this.input.keyboard.on('keydown-S', () => this.spawnSplitterEnemy());
    this.input.keyboard.on('keydown-H', () => this.giveHomingBullets());

    // Show controls hint
    this.controlsHint = this.add.text(10, this.scale.height - 100,
      'Controls: B=Boss, P=Phase2, H=Homing, O=Options (Boss Only mode)\nEnemies: L=Laser, T=Teleporter, S=Splitter, C=CRT',
      { fontFamily:'monospace', fontSize:'12px', color:'#888'}).setDepth(10);
    this.input.keyboard.on('keydown-M', () => {
      const muted = this.sfx.toggleMute();
      if (!this.gameOver) this.popups.spawn(this.player.sprite.x, this.player.sprite.y - 20, muted ? 'Muted' : 'Unmuted', '#9cf');
    });

    // Try different post-processing effects
    try {
      // Try some available Phaser post-processing effects
      this.crtEffect = null;
      // Check if any post-processing is available
      if (this.game.renderer.pipelines) {
        console.log('Available pipelines:', Object.keys(this.game.renderer.pipelines.pipelines));
      }
    } catch (e) {
      console.log('Post-processing not available:', e);
    }
    this.input.keyboard.on('keydown-C', () => this.postProcess.toggleEffect('crt'));
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    if (this.isPaused) return;
    if (this.gameOver) return;

    // upgrade trigger: every 20 seconds show 3 choices
    this._upgradeTimer = (this._upgradeTimer ?? 20) - dt;
    if (this._upgradeTimer <= 0) {
      this._upgradeTimer = 20;
      this.isPaused = true; this.pauseMenu.show(); // pause under menu
      // alternate between stat upgrades and weapon mods
      const stats = ['firerate','speed','dashcd','pierce'];
      const roll = Math.random();
      if (roll < 0.5) {
        const opts = [];
        while (opts.length < 3) { const c = stats[Math.floor(Math.random()*stats.length)]; if (!opts.includes(c)) opts.push(c); }
        this.upgradeMenu.show(opts);
      } else {
        const { options, labels } = pickWeaponOptions();
        this.upgradeMenu.show(options, labels);
      }
      return;
    }

    this.player.update(dt, this.bullets);
    this.enemies.update(dt, this.player, this.bullets);
    this.pickups.update(dt, this.player, (type) => {
      if (type === 'shield') {
        this.player.hp = Math.min(this.player.maxHP, this.player.hp + 1);
        // small positive feedback
        this.explosions.spawn(this.player.sprite.x, this.player.sprite.y, 10, 0x99ff99, 120);
        this.sfx.playPickup();
      } else if (type === 'magnet') {
        this.pickups.magnetRadius = 240; // enable magnet for a while via timed decay below
        this._magnetTimer = 10.0; // seconds
        this.sfx.playPickup();
      } else {
        this.player.applyPowerUp(type);
        this.sfx.playPickup();
      }
      if (this.stats) this.stats.onPickup();
    });

    // magnet timed decay
    if (this.pickups.magnetRadius > 0) {
      this._magnetTimer -= dt;
      if (this._magnetTimer <= 0) {
        this.pickups.magnetRadius = 0;
      }
    }

    this.bullets.update(dt, this.enemyGrid, this.player, (enemy, bullet) => {
      // hit debug
      if (this.options && this.options.hitdebug) {
        const g = this.add.graphics().setDepth(180);
        g.lineStyle(1, 0x66ff66, 0.9);
        g.strokeCircle(enemy.sprite.x, enemy.sprite.y, enemy.radius);
        g.fillStyle(0x66ff66, 0.6);
        g.fillCircle(bullet.sprite.x, bullet.sprite.y, 2);
        this.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: ()=> g.destroy() });
      }
      enemy.damage(1);
      if (!enemy.active) {
        // explosion & small camera shake
        this.explosions.spawn(enemy.sprite.x, enemy.sprite.y, 14, 0xffaa66, 200);
        this.shake(60, 0.002);
        this.sfx.playExplode();
        if (this.juice) { this.juice.hitStop(50); if (Math.random()<0.25) this.juice.screenFlash(60, 0.18); }
        // Drop chance subtle curve with wave number
        const waveFactor = 0.08 + Math.min(0.12, this.enemies.wave * 0.005);
        if (Math.random() < waveFactor) this.pickups.drop(enemy.sprite.x, enemy.sprite.y);
        this.enemies.killEnemy(enemy);
        this.score += 10;
        if (this.stats) this.stats.onEnemyKilled();
        this.popups.spawn(enemy.sprite.x, enemy.sprite.y - 8, '+10', '#ffd966');
      }
    }, () => this.onPlayerHit(), this.enemies.active);

    this.timeSurvived += dt;
    this.hud.text = `HP: ${this.player.hp}/${this.player.maxHP}\nScore: ${this.score}\nTime: ${this.timeSurvived.toFixed(1)}`;
    if (this.statsText && this.stats) this.statsText.text = `Best: ${this.stats.bestScore}  Longest: ${this.stats.longestTime.toFixed(1)}s  Kills: ${this.stats.kills}  Pickups: ${this.stats.pickups}`;

    // Buff UI
    const buffs = [];
    if (this.player.rapidFire > 0) buffs.push(`Rapid ${this.player.rapidFire.toFixed(0)}s`);
    if (this.player.multiShot > 0) buffs.push(`Multi ${this.player.multiShot.toFixed(0)}s`);
    if (this.player.dashCooldown > 0) buffs.push(`DashCD ${this.player.dashCooldown.toFixed(1)}s`);
    if (this.pickups.magnetRadius > 0) buffs.push(`Magnet ${Math.ceil(this._magnetTimer)}s`);
    this.buffText.text = buffs.join('  ');

    // update particles/popups/trails
    this.explosions.update(dt);
    this.popups.update(dt);
    this.trails.update(dt);

    // update environment
    this.wind.update(dt);
    // this.rain.setWind(this.wind.getWind() * 200);
    // this.rain.update(dt);
    this.lightning.update(dt);
  }

  onPlayerHit() {
    // If player can i-frame, consume a hit and continue
    const lethal = this.player.takeHit();
    // brief flash
    this.player.sprite.setAlpha(0.4);
    this.tweens.add({ targets: this.player.sprite, alpha: 1, duration: 120, ease: 'Linear' });
    this.shake(90, 0.004);
    this.sfx.playHurt();
    if (lethal) {
      this.gameOver = true;
      this.centerText.text = 'Game Over - Click to Restart';
      this.explosions.spawn(this.player.sprite.x, this.player.sprite.y, 22, 0xff6666, 260);
      if (this.stats) this.stats.onGameOver(this.score, this.timeSurvived);
    }
  }

  applyUpgrade(choice) {
    if (choice === 'firerate') this.player.baseFireRate *= 0.88;
    else if (choice === 'speed') this.player.baseSpeed *= 1.10;
    else if (choice === 'dashcd') this.player.dashCdTime *= 0.8;
    else if (choice === 'pierce') this.player.pierce = (this.player.pierce || 0) + 1;
    else if (choice === 'ricochet') this.player.ricochet = (this.player.ricochet || 0) + 1;
    else if (choice === 'boomerang') this.player.boomerang = true;
    else if (choice === 'split') this.player.splitOnHit = (this.player.splitOnHit || 0) + 2;

    // feedback
    this.sfx.playPickup();
    this.popups.spawn(this.player.sprite.x, this.player.sprite.y - 20, `+${choice}`, '#9cf');
    // resume
    this.isPaused = false; this.pauseMenu.hide(); this.upgradeMenu.hide();
  }

  applyOptions(opts) {
    this.options = Object.assign(this.options||{particles:1, shake:1, flash:1, difficulty:1, hitdebug:false, bossOnly:false}, opts);
    // apply difficulty to spawner pacing immediately
    if (this.enemies) {
      const d = this.options.difficulty; // 0 easy, 1 normal, 2 hard
      // adjust base interval and count growth multipliers
      this.enemies.spawnInterval = d===0 ? 2.8 : d===1 ? 2.3 : 1.8;
      this.enemies.waveGrowthMult = d===0 ? 0.9 : d===1 ? 1.0 : 1.15;
      this.enemies.batchSizeMult = d===0 ? 0.85 : d===1 ? 1.0 : 1.2;
    }
  }

  shake(duration = 60, intensity = 0.002) {
    const mult = this.options && this.options.shake!=null ? (0.6 + this.options.shake*0.5) : 1;
    this.cameras.main.shake(duration, intensity * mult);
  }

  toggleOptions() {
    this.isPaused = !this.isPaused;
    if (this.isPaused) this.optionsMenu.show(); else this.optionsMenu.hide();
  }

  togglePause() {
    this.isPaused = !this.isPaused;
    if (this.isPaused) this.pauseMenu.show(); else this.pauseMenu.hide();
  }

  spawnBossNow() {
    const boss = this.enemies.spawnBossCenter();
    if (this.banner) this.banner.show('BOSS');
    return boss;
  }
  forceBossPhase2() {
    // set first active boss to phase 2
    for (const e of this.enemies.active) {
      if (e.type==='boss' && e.active) { e.phase = 2; e.fireRate = 0.6; if(this.banner) this.banner.show('PHASE 2'); break; }
    }
  }
  spawnLaserEnemy() {
    const w = this.scale.width, h = this.scale.height;
    const x = Math.random() < 0.5 ? -30 : w + 30;
    const y = Math.random() * h;
    const laser = this.enemies.spawnAt(x, y, 'laser');
    if (this.banner) this.banner.show('LASER ENEMY');
    console.log('Spawned laser enemy at', x, y);
    return laser;
  }
  spawnTeleporterEnemy() {
    const w = this.scale.width, h = this.scale.height;
    const x = Math.random() < 0.5 ? -30 : w + 30;
    const y = Math.random() * h;
    const teleporter = this.enemies.spawnAt(x, y, 'teleporter');
    if (this.banner) this.banner.show('TELEPORTER');
    console.log('Spawned teleporter enemy at', x, y);
    return teleporter;
  }
  spawnSplitterEnemy() {
    const w = this.scale.width, h = this.scale.height;
    const x = Math.random() < 0.5 ? -30 : w + 30;
    const y = Math.random() * h;
    const splitter = this.enemies.spawnAt(x, y, 'splitter');
    if (this.banner) this.banner.show('SPLITTER');
    console.log('Spawned splitter enemy at', x, y);
    return splitter;
  }
  giveHomingBullets() {
    this.player.applyPowerUp('homing');
    if (this.banner) this.banner.show('HOMING BULLETS');
    if (this.popups) this.popups.spawn(this.scale.width/2, 100, 'Homing Bullets!', '#66ff66');
    console.log('Player gained homing bullets');
  }

  restart() {
    this.gameOver = false;
    this.score = 0; this.timeSurvived = 0;
    this.player.revive(this.scale.width/2, this.scale.height/2);
    this.enemies.reset();
    this.pickups.reset();
    this.centerText.text = '';
    this.pickups.magnetRadius = 0; this._magnetTimer = 0;
    this.isPaused = false; this.pauseMenu.hide();
    
    // Reset post-processing effects on restart
    this.postProcess.disableEffect('crt');
  }
}

