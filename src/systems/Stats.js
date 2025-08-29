export default class Stats {
  constructor(storageKey = 'phaser_survival_stats') {
    this.storageKey = storageKey;
    this.kills = 0;
    this.pickups = 0;
    this.bestScore = 0;
    this.longestTime = 0; // seconds
    this._load();
  }
  _load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        const obj = JSON.parse(raw);
        this.kills = obj.kills || 0;
        this.pickups = obj.pickups || 0;
        this.bestScore = obj.bestScore || 0;
        this.longestTime = obj.longestTime || 0;
      }
    } catch {}
  }
  _save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        kills: this.kills,
        pickups: this.pickups,
        bestScore: this.bestScore,
        longestTime: this.longestTime,
      }));
    } catch {}
  }
  onEnemyKilled() { this.kills++; this._save(); }
  onPickup() { this.pickups++; this._save(); }
  onGameOver(score, timeSurvivedSec) {
    if (score > this.bestScore) this.bestScore = score;
    if (timeSurvivedSec > this.longestTime) this.longestTime = timeSurvivedSec;
    this._save();
  }
  reset() {
    this.kills = 0; this.pickups = 0; this.bestScore = 0; this.longestTime = 0;
    this._save();
  }
}

