// Wave and boss scheduling, and the difficulty settings.
// heart and shield are the chances an enemy drops one.
const DIFFICULTY = {
  easy: { id: 'easy', label: 'Easy', count: 0.7, speed: 0.8, dmg: 0.6, heart: 0.24, shield: 0.18, bossEvery: 10 },
  normal: { id: 'normal', label: 'Normal', count: 1.0, speed: 1.0, dmg: 1.0, heart: 0.2, shield: 0.15, bossEvery: 10 },
  hard: { id: 'hard', label: 'Hard', count: 1.4, speed: 1.2, dmg: 1.5, heart: 0.15, shield: 0.12, bossEvery: 10 },
  extreme: { id: 'extreme', label: 'Extreme', count: 2.0, speed: 1.4, dmg: 2.5, heart: 0.1, shield: 0.08, bossEvery: 5 },
};
const DIFFICULTY_ORDER = ['easy', 'normal', 'hard', 'extreme'];
const TRIPLE_BOSS_EVERY = 100;
const BREAK_TIME = 6; // seconds between waves, when the shop is open

class Waves {
  constructor(diff) {
    this.diff = diff;
    this.wave = 0;
    this.phase = 'break'; // 'break' between waves, 'fight' during one
    this.timer = 1.5;
    this.total = 0;
    this.spawned = 0;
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

  startNext(run) {
    this.wave++;
    this.phase = 'fight';
    this.spawned = 0;
    this.spawnTimer = 0.4;
    run.scoring.waveStart();
    if (this.isBossWave) {
      this.total = 0;
      // Every 100th wave brings three bosses at once.
      const n = this.wave % TRIPLE_BOSS_EVERY === 0 ? 3 : 1;
      this.bosses = [];
      for (let i = 0; i < n; i++) {
        const x = n === 1 ? WORLD.W / 2 : WORLD.W * (0.25 + i * 0.25);
        this.bosses.push(run.spawnEnemy('boss', x, WORLD.y0 + 30, this.bossCount));
        this.bossCount++;
      }
      run.shake = 12;
      if (n === 1) run.banner(`${this.bosses[0].name.toUpperCase()}!`, `BOSS WAVE ${this.wave}`);
      else run.banner('THREE BOSSES!', `BOSS WAVE ${this.wave}`);
      Sound.play('boss');
    } else {
      this.bosses = [];
      this.total = Math.max(2, Math.round((3 + this.wave * 2) * this.diff.count));
      run.banner(`WAVE ${this.wave}`);
      Sound.play('wave');
    }
  }

  pickType() {
    const w = this.wave;
    const early = this.diff.id === 'extreme' ? 1 : 0;
    const skeleton = w + early < 2 ? 0 : Math.min(0.35, 0.07 * w);
    const slime = w + early < 3 ? 0 : Math.min(0.3, 0.06 * w);
    const r = Math.random();
    if (r < skeleton) return 'skeleton';
    if (r < skeleton + slime) return 'slime';
    return 'zombie';
  }

  update(dt, run) {
    if (this.phase === 'break') {
      this.timer -= dt;
      if (this.timer <= 0) this.startNext(run);
      return;
    }

    if (this.spawned < this.total) {
      this.spawnTimer -= dt;
      const alive = run.enemies.filter(e => !e.dead).length;
      if (this.spawnTimer <= 0 && alive < 10 + Math.min(this.wave, 30)) {
        this.spawnTimer = Math.max(0.25, 1.2 - this.wave * 0.05);
        run.spawnAtEdge(this.pickType());
        this.spawned++;
      }
    }

    const cleared = this.isBossWave
      ? this.bosses.every(b => b.dead)
      : this.spawned >= this.total && run.enemies.every(e => e.dead);
    if (cleared) {
      this.phase = 'break';
      this.timer = BREAK_TIME;
      run.waveCleared(this.wave);
    }
  }
}
