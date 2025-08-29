export default class Pickup {
  constructor(scene) {
    this.scene = scene;
    this.sprite = scene.add.image(-1000, -1000, 'pickup_rapid');
    this.sprite.setOrigin(0.5);
    this.active = false;
    this.type = 'rapid';
    this.radius = 12;
  }
  spawn(x, y, type) {
    this.type = type;
    let key = 'pickup_rapid';
    if (type === 'multi') key = 'pickup_multi';
    else if (type === 'shield') key = 'pickup_shield';
    else if (type === 'magnet') key = 'pickup_magnet';
    this.sprite.setTexture(key);
    this.sprite.setPosition(x, y).setActive(true).setVisible(true).setScale(1);
    // subtle pulsing to draw attention
    this.scene.tweens.add({ targets: this.sprite, scale: 1.15, yoyo: true, duration: 500, repeat: -1, ease: 'Sine.easeInOut' });
    this.active = true;
  }
  kill() {
    this.active = false;
    this.sprite.setActive(false).setVisible(false);
  }
}

