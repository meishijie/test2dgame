export default class UpgradeMenu {
  constructor(scene, onPick) {
    this.scene = scene;
    this.onPick = onPick;
    this.container = scene.add.container(scene.scale.width/2, scene.scale.height/2).setDepth(120).setVisible(false);
    const bg = scene.add.rectangle(0, 0, Math.min(scene.scale.width-100, 520), 220, 0x000000, 0.7).setStrokeStyle(2, 0xaaaaaa, 0.6);
    const title = scene.add.text(0, -80, 'Choose an Upgrade', { fontFamily: 'monospace', fontSize: '20px', color: '#fff' }).setOrigin(0.5);
    this.optTexts = [0,1,2].map(i => scene.add.text(0, -20 + i*40, '', { fontFamily: 'monospace', fontSize: '16px', color: '#ffd966' }).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.optTexts.forEach((txt, idx) => txt.on('pointerdown', ()=> this._choose(idx)));
    this.container.add([bg, title, ...this.optTexts]);
    scene.scale.on('resize', (sz)=>{ this.container.setPosition(sz.width/2, sz.height/2); bg.width = Math.min(sz.width-100, 520); });
    this.options = [];
  }
  _choose(idx) {
    const choice = this.options[idx];
    this.hide();
    this.onPick && this.onPick(choice);
  }
  show(options, labelsOverride) {
    this.options = options;
    const labels = labelsOverride || {
      firerate: 'Fire Rate +12%',
      speed: 'Move Speed +10%',
      dashcd: 'Dash Cooldown -20%',
      pierce: 'Bullets Pierce +1',
    };
    this.optTexts.forEach((txt, i)=> txt.setText(labels[options[i]] || options[i]));
    this.container.setVisible(true);
  }
  hide() { this.container.setVisible(false); }
}

