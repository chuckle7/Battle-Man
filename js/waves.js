// Wave and boss scheduling, and the difficulty settings.
const DIFFICULTY = {
  easy: { id: 'easy', label: 'Easy', count: 0.7, speed: 0.8, dmg: 0.6, potion: 0.14 },
  normal: { id: 'normal', label: 'Normal', count: 1.0, speed: 1.0, dmg: 1.0, potion: 0.07 },
  hard: { id: 'hard', label: 'Hard', count: 1.4, speed: 1.2, dmg: 1.5, potion: 0.03 },
};
const DIFFICULTY_ORDER = ['easy', 'normal', 'hard'];
const BOSS_EVERY = 10;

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
    this.boss = null;
  }

  get isBossWave() {
    return this.wave > 0 && this.wave % BOSS_EVERY === 0;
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
      this.boss = run.spawnEnemy('boss', WORLD.W / 2, WORLD.y0 + 30, this.bossCount);
      this.bossCount++;
      run.shake = 12;
      run.banner(`${this.boss.name.toUpperCase()}!`, `BOSS WAVE ${this.wave}`);
      Sound.play('boss');
    } else {
      this.boss = null;
      this.total = Math.max(2, Math.round((3 + this.wave * 2) * this.diff.count));
      run.banner(`WAVE ${this.wave}`);
      Sound.play('wave');
    }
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
      if (this.spawnTimer <= 0 && alive < 10 + this.wave) {
        this.spawnTimer = Math.max(0.3, 1.2 - this.wave * 0.05);
        const skeletonChance = this.wave < 2 ? 0 : Math.min(0.4, 0.08 * this.wave);
        run.spawnAtEdge(Math.random() < skeletonChance ? 'skeleton' : 'zombie');
        this.spawned++;
      }
    }

    const cleared = this.isBossWave
      ? this.boss && this.boss.dead
      : this.spawned >= this.total && run.enemies.every(e => e.dead);
    if (cleared) {
      this.phase = 'break';
      this.timer = 2.5;
      run.waveCleared(this.wave);
    }
  }
}
