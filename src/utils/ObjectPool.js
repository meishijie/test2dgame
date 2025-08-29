// Simple generic object pool to minimize allocations
export default class ObjectPool {
  constructor(createFn, size = 100) {
    this.createFn = createFn;
    this.items = [];
    for (let i = 0; i < size; i++) this.items.push(createFn());
  }
  acquire() {
    return this.items.length ? this.items.pop() : this.createFn();
  }
  release(obj) {
    this.items.push(obj);
  }
}

