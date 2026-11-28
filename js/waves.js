// Wave and boss scheduling, and the difficulty settings.
// heart and shield are the chances an enemy drops one. early makes new enemy kinds show up sooner.
const DIFFICULTY = {
  supereasy: { id: 'supereasy', label: 'Super Easy', count: 0.5, speed: 0.65, dmg: 0.35, heart: 0.3, shield: 0.24, bossEvery: 10, early: 0 },
  easy: { id: 'easy', label: 'Easy', count: 0.7, speed: 0.8, dmg: 0.6, heart: 0.24, shield: 0.18, bossEvery: 10, early: 0 },
  normal: { id: 'normal', label: 'Normal', count: 1.0, speed: 1.0, dmg: 1.0, heart: 0.2, shield: 0.15, bossEvery: 10, early: 0 },
  hard: { id: 'hard', label: 'Hard', count: 1.4, speed: 1.2, dmg: 1.5, heart: 0.15, shield: 0.12, bossEvery: 10, early: 0 },
  extreme: { id: 'extreme', label: 'Extreme', count: 2.0, speed: 1.4, dmg: 2.5, heart: 0.1, shield: 0.08, bossEvery: 5, early: 1 },
  superextreme: { id: 'superextreme', label: 'Super Extreme', count: 2.6, speed: 1.6, dmg: 3.5, heart: 0.07, shield: 0.06, bossEvery: 5, early: 4 },
};
const DIFFICULTY_ORDER = ['supereasy', 'easy', 'normal', 'hard', 'extreme', 'superextreme'];
const TRIPLE_BOSS_EVERY = 100;
const DRAGON_EVERY = 250;
const ICE_SKELETON_EVERY = 10; // on top of the mix, one more ice skeleton per wave for every 10 waves
const BREAK_TIME = 6;
// Boss waves take turns between these.
const BOSS_KINDS = ['boss', 'skelboss', 'giantslime', 'giantlavaskel', 'giantlavazombie']; // seconds between waves

// Enemy kinds after the first waves: [type, first wave, chance per wave, max chance].
// Ice skeletons can show up in any wave.
const MIX = [
  ['iceskeleton', 1, 0.03, 0.06],
  ['skeleton', 2, 0.06, 0.18],
  ['slime', 3, 0.05, 0.12],
  ['dirtzombie', 3, 0.04, 0.1],
  ['icezombie', 4, 0.04, 0.12],
  ['lavazombie', 5, 0.03, 0.1],
  ['lavaskeleton', 6, 0.025, 0.08],
  ['healer', 8, 0.015, 0.06],
  ['blaze', 9, 0.02, 0.08],
];

class Waves {
  constructor(diff) {
    this.diff = diff;
    this.wave = 0;
    this.phase = 'break'; // 'break' between waves, 'fight' during one
    this.timer = 1.5;
    this.queue = [];
    this.spawnTimer = 0;
    this.bossCount = 0;
    this.bosses = [];
  }

  get isBossWave() {
    return this.wave > 0 && this.wave % this.diff.bossEvery === 0;
  }

  // Enemies get a little faster every wave, up to +60%.
  speedMult() {
    return this.diff.speed * (1 + Math.min(0.6, Math.max(0, this.wave - 1) * 0.04));
  }
  // ...and tougher every wave, with no limit.
  hpMult() { return 1 + Math.max(0, this.wave - 1) * 0.07; }
  dmgMult() { return this.diff.dmg * (1 + Math.max(0, this.wave - 1) * 0.03); }
  coinMult() { return 1 + Math.max(0, this.wave - 1) * 0.03; }

  startNext(run) {
    this.wave++;
    this.phase = 'fight';
    this.spawnTimer = 0.4;
    this.queue = [];
    this.bosses = [];
    run.scoring.waveStart();
    if (this.isBossWave) {
      this.startBosses(run);
      return;
    }
    const total = Math.max(2, Math.round((3 + this.wave * 2) * this.diff.count));
    for (let i = 0; i < total; i++) this.queue.push(this.pickType());
    const ice = Math.floor(this.wave / ICE_SKELETON_EVERY);
    for (let i = 0; i < ice; i++) this.queue.splice(Math.floor(Math.random() * (this.queue.length + 1)), 0, 'iceskeleton');
    run.banner(`WAVE ${this.wave}`, ice ? `${ice} ICE SKELETON${ice > 1 ? 'S' : ''}!` : '');
    Sound.play('wave');
  }

  startBosses(run) {
    run.shake = 12;
    if (this.wave % DRAGON_EVERY === 0) {
      this.bosses.push(run.spawnEnemy('dragon', WORLD.W / 2, WORLD.y0 + 60, this.bossCount++));
      run.banner('THE VOID DRAGON!', `BOSS WAVE ${this.wave}`);
      Sound.play('roar');
      return;
    }
    // Every 100th wave brings three bosses at once. The kinds of bosses take turns.
    const n = this.wave % TRIPLE_BOSS_EVERY === 0 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? WORLD.W / 2 : WORLD.W * (0.25 + i * 0.25);
      const type = BOSS_KINDS[this.bossCount % BOSS_KINDS.length];
      this.bosses.push(run.spawnEnemy(type, x, WORLD.y0 + 30, this.bossCount++));
    }
    if (n === 1) run.banner(`${this.bosses[0].name.toUpperCase()}!`, `BOSS WAVE ${this.wave}`);
    else run.banner('THREE BOSSES!', `BOSS WAVE ${this.wave}`);
    Sound.play('boss');
  }

  pickType() {
    const w = this.wave + this.diff.early;
    const r = Math.random();
    let sum = 0;
    for (const [type, from, per, max] of MIX) {
      if (w < from) continue;
      sum += Math.min(max, per * w);
      if (r < sum) return type;
    }
    return 'zombie';
  }

  update(dt, run) {
    if (this.phase === 'break') {
      this.timer -= dt;
      if (this.timer <= 0) this.startNext(run);
      return;
    }

    if (this.queue.length) {
      this.spawnTimer -= dt;
      const alive = run.enemies.filter(e => !e.dead).length;
      if (this.spawnTimer <= 0 && alive < 10 + Math.min(this.wave, 30)) {
        this.spawnTimer = Math.max(0.25, 1.2 - this.wave * 0.05);
        run.spawnAtEdge(this.queue.shift());
      }
    }

    const cleared = this.isBossWave
      ? this.bosses.every(b => b.dead)
      : !this.queue.length && run.enemies.every(e => e.dead);
    if (cleared) {
      this.phase = 'break';
      this.timer = BREAK_TIME;
      run.waveCleared(this.wave);
    }
  }
}
