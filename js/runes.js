// Runes are found by beating bosses (and now and then from other enemies).
// Each one is used with its key (number keys 2 to 6, and M for light), lasts a few seconds, then needs to recharge.
// key is what the HUD shows; code is the keyboard key that uses it.
const RUNES = [
  { id: 'netherite', key: '2', code: 'Digit2', name: 'Netherite Skin', desc: 'Take no damage, hit harder', color: '#b48cff', stone: '#3a3340' },
  { id: 'meteor', key: '3', code: 'Digit3', name: 'Meteor Rain', desc: 'Meteors smash the enemies', color: '#ff7a1a', stone: '#6b2b1a' },
  { id: 'shields', key: '4', code: 'Digit4', name: 'Rune of Shields', desc: 'Get a stack of shields', color: '#5cb8ff', stone: '#23366e' },
  { id: 'rage', key: '5', code: 'Digit5', name: 'Rune of Rage', desc: 'Attack twice as fast and hit harder', color: '#ff3b3b', stone: '#5a1a1a' },
  { id: 'recharge', key: '6', code: 'Digit6', name: 'Rune of Recharge', desc: 'Your other runes recharge right away', color: '#5ce65c', stone: '#1f4a2a' },
  { id: 'light', key: 'M', code: 'KeyM', name: 'Rune of Light', desc: 'Light burns enemies around you', color: '#fff3a0', stone: '#6b5a1a' },
];
const RUNE_BASE = { duration: 5, cooldown: 40 };
const RUNE_UPGRADE = { duration: 2, cooldown: 8, power: 0.4, max: 3 };
const METEOR = { every: 0.3, fall: 0.55, dmg: 40, radius: 55 };
const RUNE_SHIELDS = 3;
const LIGHT = { every: 0.25, dmg: 6, radius: 120 };

class Runes {
  constructor() {
    this.owned = {}; // id -> { active, cd }
    this.durLevel = 0;
    this.cdLevel = 0;
    this.powerLevel = 0;
    this.meteorT = 0;
    this.meteors = [];
    this.lightT = 0;
  }

  get duration() { return RUNE_BASE.duration + this.durLevel * RUNE_UPGRADE.duration; }
  get cooldown() { return RUNE_BASE.cooldown - this.cdLevel * RUNE_UPGRADE.cooldown; }
  // Rune Power from the shop makes every rune stronger: 1, 1.4, 1.8, 2.2.
  get power() { return 1 + this.powerLevel * RUNE_UPGRADE.power; }

  has(id) { return !!this.owned[id]; }
  isActive(id) { return !!this.owned[id] && this.owned[id].active > 0; }
  missing() { return RUNES.filter(r => !this.owned[r.id]); }

  damageMult() {
    let m = 1;
    if (this.isActive('netherite')) m *= 1 + 0.5 * this.power;
    if (this.isActive('rage')) m *= 1 + 0.5 * this.power;
    return m;
  }

  // Rage halves the wait between attacks.
  rateMult() { return this.isActive('rage') ? 0.5 : 1; }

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
    r.active = id === 'shields' ? 0.6 : this.duration;
    r.cd = this.cooldown;
    if (id === 'shields') {
      const n = Math.round(RUNE_SHIELDS * this.power);
      run.player.shields += n;
      run.banner(`+${n} SHIELDS!`);
    } else {
      run.banner(info.name.toUpperCase() + '!');
    }
    run.burst(run.player.x, run.player.y, [info.color, '#ffffff'], 24, 200, 6);
    Sound.play('rune');
  }

  get lightRadius() { return LIGHT.radius * (1 + this.powerLevel * 0.15); }

  update(dt, run) {
    // While the Rune of Recharge is on, every other rune is ready again as soon as it ends.
    const recharge = this.isActive('recharge');
    for (const info of RUNES) {
      const r = this.owned[info.id];
      if (!r) continue;
      if (recharge && info.id !== 'recharge' && r.active <= 0) r.cd = 0;
      if (Input.wasPressed(info.code) || Input.wasPressed('Numpad' + info.key)) this.use(info.id, run);
      if (r.active > 0) r.active -= dt;
      else if (r.cd > 0) r.cd -= dt;
    }

    // The Rune of Light burns every enemy close to you.
    if (this.isActive('light')) {
      this.lightT -= dt;
      if (this.lightT <= 0) {
        this.lightT = LIGHT.every;
        const p = run.player, rad = this.lightRadius;
        for (const e of run.enemies) {
          if (e.dead) continue;
          const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
          if (d > rad + e.r) continue;
          run.damageEnemy(e, LIGHT.dmg * this.power, d ? dx / d : 0, d ? dy / d : 0, 0.3, true);
          run.burst(e.x, e.y, ['#fff3a0', '#ffffff'], 3, 70, 4);
        }
      }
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
      run.explode(m.x, m.y, METEOR.radius, METEOR.dmg * this.power);
    }
    this.meteors = this.meteors.filter(m => m.t > 0);
  }

  draw(g, run) {
    if (this.isActive('light')) {
      const p = run.player, rad = this.lightRadius;
      const pulse = 1 + Math.sin(performance.now() / 120) * 0.04;
      g.fillStyle = 'rgba(255, 243, 160, 0.18)';
      g.beginPath();
      g.ellipse(p.x, p.y, rad * pulse, rad * 0.8 * pulse, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      g.lineWidth = 3;
      g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = performance.now() / 600 + (i / 8) * Math.PI * 2;
        g.fillStyle = i % 2 ? '#fff3a0' : '#ffffff';
        g.fillRect(Math.round(p.x + Math.cos(a) * rad * 0.9 - 3), Math.round(p.y + Math.sin(a) * rad * 0.72 - 3), 6, 6);
      }
    }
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
