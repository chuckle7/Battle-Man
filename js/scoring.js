// Points, the hit streak, and the no-hit wave bonus.
const STREAK_EVERY = 10;
const STREAK_BONUS = 50;
const NO_HIT_BONUS = 200;

class Scoring {
  constructor() {
    this.score = 0;
    this.kills = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.hitThisWave = false;
  }

  addKill(points, x, y, run) {
    this.score += points;
    this.kills++;
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const big = points >= 1000;
    run.text(x, y, '+' + points, big ? '#ffd23f' : '#ffffff', big ? 16 : 10);
    if (this.streak % STREAK_EVERY === 0) {
      this.score += STREAK_BONUS;
      run.text(x, y - 18, `STREAK ${this.streak}! +${STREAK_BONUS}`, '#7ff7ff', 10);
      Sound.play('bonus');
    }
  }

  // Called when health drops or armor breaks.
  onDamaged() {
    this.streak = 0;
    this.hitThisWave = true;
  }

  waveStart() {
    this.hitThisWave = false;
  }

  // Returns true when the no-hit bonus was earned.
  waveCleared() {
    if (this.hitThisWave) return false;
    this.score += NO_HIT_BONUS;
    return true;
  }
}
