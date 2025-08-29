export default class BossBar {
  constructor(scene) {
    this.scene = scene;
    const w = scene.scale.width;
    this.back = scene.add.rectangle(w/2, 20, Math.min(w-60, 600), 10, 0x333333, 0.8).setDepth(50).setOrigin(0.5);
    this.fill = scene.add.rectangle(this.back.x - this.back.width/2, 20, this.back.width, 8, 0xff4d4f).setDepth(51).setOrigin(0, 0.5);
    this.label = scene.add.text(w/2, 36, '', { fontFamily: 'monospace', fontSize: '12px', color: '#ffb3b3' }).setDepth(52).setOrigin(0.5);
    this.hide();
    scene.scale.on('resize', (sz)=>{
      const w2 = sz.width; this.back.setPosition(w2/2, 20).setSize(Math.min(w2-60, 600), 10);
      this.fill.setPosition(this.back.x - this.back.width/2, 20).setSize(this.back.width, 8);
      this.label.setPosition(w2/2, 36);
    });
  }
  show(name='BOSS') { this.back.setVisible(true); this.fill.setVisible(true); this.label.setVisible(true).setText(name); }
  hide() { this.back.setVisible(false); this.fill.setVisible(false); this.label.setVisible(false); }
  setProgress(t) {
    t = Phaser.Math.Clamp(t, 0, 1);
    this.fill.width = this.back.width * t;
  }
}

