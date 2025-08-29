export default class PauseMenu {
  constructor(scene) {
    this.scene = scene;
    this.container = scene.add.container(scene.scale.width/2, scene.scale.height/2).setDepth(100).setVisible(false);
    const bg = scene.add.rectangle(0, 0, 280, 160, 0x000000, 0.65);
    const txt = scene.add.text(0, -50, 'Paused', { fontFamily: 'monospace', fontSize: '22px', color: '#fff' }).setOrigin(0.5);
    this.labelMute = scene.add.text(0, -10, 'M: Toggle Mute', { fontFamily: 'monospace', fontSize: '14px', color: '#ccc' }).setOrigin(0.5);
    this.labelResume = scene.add.text(0, 20, 'ESC: Resume', { fontFamily: 'monospace', fontSize: '14px', color: '#ccc' }).setOrigin(0.5);
    this.container.add([bg, txt, this.labelMute, this.labelResume]);
  }
  show() { this.container.setVisible(true); }
  hide() { this.container.setVisible(false); }
}

