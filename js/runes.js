// Runes are found by beating bosses (and now and then from other enemies).
// Each one is used with its key, lasts a few seconds, then needs to recharge.
const RUNES = [
  { id: 'netherite', key: 'Z', name: 'Netherite Skin', desc: 'Take no damage, hit 50% harder', color: '#b48cff', stone: '#3a3340' },
  { id: 'meteor', key: 'X', name: 'Meteor Rain', desc: 'Meteors smash the enemies', color: '#ff7a1a', stone: '#6b2b1a' },
  { id: 'invis', key: 'C', name: 'Invisibility', desc: 'Enemies lose track of you', color: '#ffffff', stone: '#6f6a8a' },
  { id: 'freeze', key: 'V', name: 'Time Freeze', desc: 'Enemies and arrows stop', color: '#7ff7ff', stone: '#1f4f7a' },
];
const RUNE_BASE = { duration: 5, cooldown: 40 };
const RUNE_UPGRADE = { duration: 2, cooldown: 8, max: 3 };
const METEOR = { every: 0.3, fall: 0.55, dmg: 40, radius: 55 };

class Runes {
  constructor() {
    this.owned = {}; // id -> { active, cd }
    this.durLevel = 0;
    this.cdLevel = 0;
    this.meteorT = 0;
    this.meteors = [];
  }

  get duration() { return RUNE_BASE.duration + this.durLevel * RUNE_UPGRADE.duration; }
  get cooldown() { return RUNE_BASE.cooldown - this.cdLevel * RUNE_UPGRADE.cooldown; }

  has(id) { return !!this.owned[id]; }
  isActive(id) { return !!this.owned[id] && this.owned[id].active > 0; }
  damageMult() { return this.isActive('netherite') ? 1.5 : 1; }
  missing() { return RUNES.filter(r => !this.owned[r.id]); }

  give(id) {
    this.owned[id] = { active: 0, cd: 0 };
  }

  use(id, run) {
    const r = this.owned[id];
    const info = RUNES.find(x => x.id === id);
    if (!r) {
      run.text(run.player.x, run.player.y - 40, 'BEAT BOSSES FOR RUNES', '#d9d6f0', 8);
      return;
    }
    if (r.active > 0 || r.cd > 0) return;
    r.active = this.duration;
    r.cd = this.cooldown;
    run.banner(info.name.toUpperCase() + '!');
    run.burst(run.player.x, run.player.y, [info.color, '#ffffff'], 24, 200, 6);
    Sound.play('rune');
  }

  update(dt, run) {
    for (const info of RUNES) {
      const r = this.owned[info.id];
      if (!r) continue;
      if (Input.wasPressed('Key' + info.key)) this.use(info.id, run);
      if (r.active > 0) r.active -= dt;
      else if (r.cd > 0) r.cd -= dt;
    }

    // Meteor Rain drops a meteor on a random enemy every so often.
    if (this.isActive('meteor')) {
      this.meteorT -= dt;
      const targets = run.enemies.filter(e => !e.dead);
      if (this.meteorT <= 0 && targets.length) {
        this.meteorT = METEOR.every;
        const e = targets[Math.floor(Math.random() * targets.length)];
        this.meteors.push({ x: e.x + (Math.random() - 0.5) * 30, y: e.y + (Math.random() - 0.5) * 20, t: METEOR.fall });
      }
    }
    for (const m of this.meteors) {
      m.t -= dt;
      if (m.t > 0) continue;
      run.explode(m.x, m.y, METEOR.radius, METEOR.dmg);
    }
    this.meteors = this.meteors.filter(m => m.t > 0);
  }

  draw(g) {
    for (const m of this.meteors) {
      const p = m.t / METEOR.fall;
      const mx = m.x + p * 160, my = m.y - p * 420;
      g.globalAlpha = 0.35;
      g.fillStyle = '#1d1b26';
      g.beginPath();
      g.ellipse(m.x, m.y + 8, 22 * (1 - p) + 6, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
      for (let i = 1; i <= 4; i++) {
        g.fillStyle = i % 2 ? '#ffe14a' : '#ff7a1a';
        const s = 12 - i * 2;
        g.fillRect(Math.round(mx + i * 12 - s / 2), Math.round(my - i * 30 - s / 2), s, s);
      }
      g.fillStyle = '#1d1b26';
      g.fillRect(Math.round(mx - 11), Math.round(my - 11), 22, 22);
      g.fillStyle = '#a83a1a';
      g.fillRect(Math.round(mx - 8), Math.round(my - 8), 16, 16);
      g.fillStyle = '#ff7a1a';
      g.fillRect(Math.round(mx - 8), Math.round(my - 8), 8, 8);
    }
  }
}
