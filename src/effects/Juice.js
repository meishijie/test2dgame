export default class Juice {
  constructor(scene) {
    this.scene = scene;
  }
  // Screen flash (additive white overlay for short time)
  screenFlash(duration = 80, alpha = 0.25) {
    // adjust by options
    const mult = this.scene.options && this.scene.options.flash!=null ? (0.4 + this.scene.options.flash*0.3) : 1;
    alpha *= mult;
    const w = this.scene.scale.width, h = this.scene.scale.height;
    const rect = this.scene.add.rectangle(w/2, h/2, w, h, 0xffffff, alpha).setDepth(200);
    this.scene.tweens.add({ targets: rect, alpha: 0, duration, onComplete: () => rect.destroy() });
  }
  // Hit stop: tiny pause to add impact
  hitStop(ms = 60) {
    const cam = this.scene.cameras.main;
    const original = cam.zoom;
    const mult = this.scene.options && this.scene.options.shake!=null ? (1 + this.scene.options.shake*0.02) : 1.02;
    cam.zoom = original * mult;
    this.scene.time.delayedCall(ms, () => { cam.zoom = original; });
  }
}

