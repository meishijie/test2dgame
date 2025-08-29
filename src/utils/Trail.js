export default class Trail {
  constructor(scene, cap = 24) {
    this.scene = scene;
    this.cap = cap;
    this.points = [];
  }
  push(x, y) {
    this.points.push({x, y});
    if (this.points.length > this.cap) this.points.shift();
  }
  sample(offset) {
    const idx = Math.max(0, this.points.length - 1 - offset);
    return this.points[idx] || null;
  }
  clear() { this.points.length = 0; }
}

