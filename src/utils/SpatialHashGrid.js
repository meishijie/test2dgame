// Lightweight spatial hash grid for broad-phase collision checks
export default class SpatialHashGrid {
  constructor(cellSize = 64) {
    this.cellSize = cellSize;
    this.cells = new Map(); // key -> Set of entities
  }
  _key(cx, cy) { return `${cx},${cy}`; }
  _toCell(x, y) { return [Math.floor(x / this.cellSize), Math.floor(y / this.cellSize)]; }
  _pos(entity) {
    // Support entities with sprite.x/y or direct x/y
    const x = (entity.sprite && entity.sprite.x != null) ? entity.sprite.x : entity.x;
    const y = (entity.sprite && entity.sprite.y != null) ? entity.sprite.y : entity.y;
    return [x || 0, y || 0];
  }
  clear() { this.cells.clear(); }
  insert(entity) {
    const [ex, ey] = this._pos(entity);
    const [cx, cy] = this._toCell(ex, ey);
    const key = this._key(cx, cy);
    let set = this.cells.get(key);
    if (!set) { set = new Set(); this.cells.set(key, set); }
    set.add(entity);
    entity.__cellKey = key;
  }
  update(entity) {
    const [ex, ey] = this._pos(entity);
    const [cx, cy] = this._toCell(ex, ey);
    const key = this._key(cx, cy);
    if (entity.__cellKey !== key) {
      this.remove(entity);
      let set = this.cells.get(key);
      if (!set) { set = new Set(); this.cells.set(key, set); }
      set.add(entity);
      entity.__cellKey = key;
    }
  }
  remove(entity) {
    const key = entity.__cellKey;
    if (!key) return;
    const set = this.cells.get(key);
    if (set) set.delete(entity);
    entity.__cellKey = null;
  }
  queryNear(x, y, radius) {
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minY = Math.floor((y - radius) / this.cellSize);
    const maxY = Math.floor((y + radius) / this.cellSize);
    const result = new Set();
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const set = this.cells.get(this._key(cx, cy));
        if (set) for (const e of set) result.add(e);
      }
    }
    return result;
  }
}

