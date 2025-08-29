export default class OptionsMenu {
  constructor(scene) {
    this.scene = scene;
    this.container = scene.add.container(scene.scale.width/2, scene.scale.height/2).setDepth(140).setVisible(false);
    const bg = scene.add.rectangle(0,0, 360, 280, 0x000000, 0.7).setStrokeStyle(2, 0x999999, 0.6);
    const title = scene.add.text(0, -110, 'Options', { fontFamily:'monospace', fontSize:'20px', color:'#fff'}).setOrigin(0.5);
    this.lblDifficulty = scene.add.text(0, -70, 'Difficulty: Normal', { fontFamily:'monospace', fontSize:'14px', color:'#ffd966'}).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.lblParticles = scene.add.text(0, -40, 'Particles: Medium', { fontFamily:'monospace', fontSize:'14px', color:'#ffd966'}).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.lblShake = scene.add.text(0, -10, 'Screen Shake: Medium', { fontFamily:'monospace', fontSize:'14px', color:'#ffd966'}).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.lblFlash = scene.add.text(0, 20, 'Flash: Medium', { fontFamily:'monospace', fontSize:'14px', color:'#ffd966'}).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.lblHitDebug = scene.add.text(0, 50, 'Hit Debug: Off', { fontFamily:'monospace', fontSize:'14px', color:'#ffd966'}).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.lblBossOnly = scene.add.text(0, 80, 'Boss Only: Off', { fontFamily:'monospace', fontSize:'14px', color:'#ffd966'}).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.btnReset = scene.add.text(0, 120, 'Reset Stats', { fontFamily:'monospace', fontSize:'14px', color:'#ff7777'}).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.btnReset.on('pointerdown', ()=> this._resetStats());
    this.container.add([bg, title, this.lblParticles, this.lblShake, this.lblFlash, this.btnReset]);
    scene.scale.on('resize', (sz)=> this.container.setPosition(sz.width/2, sz.height/2));

    this.particlesLevel = 1; // 0 low, 1 med, 2 high
    this.shakeLevel = 1;     // 0 low, 1 med, 2 high
    this.flashLevel = 1;     // 0 low, 1 med, 2 high
    this.difficulty = 1;     // 0 easy, 1 normal, 2 hard
    this.bossOnly = false;   // boss only mode

    this.lblDifficulty.on('pointerdown', ()=> this._cycle('difficulty'));
    this.lblParticles.on('pointerdown', ()=> this._cycle('particles'));
    this.lblShake.on('pointerdown', ()=> this._cycle('shake'));
    this.lblFlash.on('pointerdown', ()=> this._cycle('flash'));
    this.lblHitDebug.on('pointerdown', ()=> this._cycle('hitdebug'));
    this.lblBossOnly.on('pointerdown', ()=> this._cycle('bossonly'));
  }
  _cycle(which) {
    if (which==='particles') this.particlesLevel = (this.particlesLevel+1)%3;
    if (which==='shake') this.shakeLevel = (this.shakeLevel+1)%3;
    if (which==='flash') this.flashLevel = (this.flashLevel+1)%3;
    if (which==='difficulty') this.difficulty = (this.difficulty+1)%3;
    if (which==='hitdebug') this.hitdebug = !this.hitdebug;
    if (which==='bossonly') this.bossOnly = !this.bossOnly;
    const name = (v)=> v===0?'Low': v===1?'Medium':'High';
    const dname = (v)=> v===0?'Easy': v===1?'Normal':'Hard';
    this.lblDifficulty.setText(`Difficulty: ${dname(this.difficulty)}`);
    this.lblParticles.setText(`Particles: ${name(this.particlesLevel)}`);
    this.lblShake.setText(`Screen Shake: ${name(this.shakeLevel)}`);
    this.lblFlash.setText(`Flash: ${name(this.flashLevel)}`);
    this.lblHitDebug.setText(`Hit Debug: ${this.hitdebug?'On':'Off'}`);
    this.lblBossOnly.setText(`Boss Only: ${this.bossOnly?'On':'Off'}`);
    this.scene.applyOptions({ particles:this.particlesLevel, shake:this.shakeLevel, flash:this.flashLevel, difficulty:this.difficulty, hitdebug: this.hitdebug, bossOnly: this.bossOnly });
  }
  _resetStats() {
    if (this.scene.stats) { this.scene.stats.reset(); }
    this.scene.popups && this.scene.popups.spawn(this.scene.scale.width/2, this.scene.scale.height/2 - 60, 'Stats Reset', '#ff7777');
  }
  show() { this.container.setVisible(true); }
  hide() { this.container.setVisible(false); }
}

