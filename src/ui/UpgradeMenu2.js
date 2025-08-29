export function pickWeaponOptions() {
  const pool = ['ricochet','boomerang','split','homing'];
  const opts = [];
  while (opts.length < 3) {
    const c = pool[Math.floor(Math.random()*pool.length)];
    if (!opts.includes(c)) opts.push(c);
  }
  const labels = {
    ricochet: 'Ricochet x1',
    boomerang: 'Boomerang Bullets',
    split: 'Split-on-Hit x2',
    homing: 'Homing Bullets',
  };
  return { options: opts, labels };
}

