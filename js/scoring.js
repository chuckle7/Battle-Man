// Points, the hit streak, and the no-hit wave bonus.
// Points from mobs and bosses are multiplied by your streak: the 5th kill in a row is worth 5 times as much.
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
    this.kills++;
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const mult = Math.max(1, this.streak);
    const gained = points * mult;
    this.score += gained;
    const big = gained >= 1000;
    run.text(x, y, mult > 1 ? `+${gained} (x${mult})` : '+' + gained, big ? '#ffd23f' : '#ffffff', big ? 14 : 10);
    if (this.streak % STREAK_EVERY === 0) {
      this.score += STREAK_BONUS;
      run.text(x, y - 18, `STREAK ${this.streak}! +${STREAK_BONUS}`, '#7ff7ff', 10);
      Sound.play('bonus');
    }
  }

  // Stars give their points as they are (no streak).
  addPoints(points) {
    this.score += points;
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

// The top 3 scores with names, saved in this browser only. Shown on the main menu and after a game.
const Leaderboard = (() => {
  const KEY = 'battleman.leaders.v1';
  const NAME_KEY = 'battleman.lastname';
  const OLD_BEST = 'battleman.highscore.v1'; // the old single high score, kept as the first entry
  const SIZE = 3;
  const MAX_NAME = 12;

  // Letters, numbers, spaces and a few marks only, so names always fit the pixel font.
  function cleanName(name) {
    const n = String(name || '').replace(/[^A-Za-z0-9 _.!?-]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return n || 'PLAYER';
  }

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (Array.isArray(saved)) {
        return saved.filter(e => e && Number.isFinite(Number(e.score)))
          .map(e => ({ name: cleanName(e.name), score: Math.max(0, Math.floor(Number(e.score))) }))
          .sort((a, b) => b.score - a.score).slice(0, SIZE);
      }
      const old = Math.floor(Number(localStorage.getItem(OLD_BEST))) || 0;
      return old > 0 ? [{ name: 'PLAYER', score: old }] : [];
    } catch (e) {
      return [];
    }
  }

  let list = read();

  return {
    SIZE,
    MAX_NAME,
    top: () => list.slice(),
    best: () => (list[0] ? list[0].score : 0),
    // True when this score would make the top 3.
    qualifies: score => score > 0 && (list.length < SIZE || score > list[list.length - 1].score),
    lastName() {
      try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; }
    },
    // Adds the score and returns its place (0 is first), or -1 when it didn't make the top 3.
    add(name, score) {
      const entry = { name: cleanName(name), score };
      try { localStorage.setItem(NAME_KEY, entry.name); } catch (e) { /* storage blocked */ }
      if (!this.qualifies(score)) return -1;
      list.push(entry);
      list.sort((a, b) => b.score - a.score);
      list = list.slice(0, SIZE);
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
      return list.indexOf(entry);
    },
  };
})();
