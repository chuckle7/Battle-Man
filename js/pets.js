// Pets bought in the shop follow the player and attack on their own. Every pet you buy joins your team.
// The fire fox shoots fireballs, the ice yeti throws snowballs that slow enemies,
// the earth dog rolls boulders, the water turtle blasts enemies back,
// the lightning hawk zaps several enemies at once, the poison snake poisons enemies,
// and the air horse sends gusts of wind that blow enemies away.
const PET_TYPES = {
  fox: { name: 'Fire Fox', cost: 500, desc: 'Shoots fireballs', range: 300, cooldown: 0.8, dmg: 8, speed: 240 },
  yeti: { name: 'Ice Yeti', cost: 750, desc: 'Snowballs slow enemies', range: 280, cooldown: 1.3, dmg: 12, speed: 200 },
  dog: { name: 'Earth Dog', cost: 600, desc: 'Rolls boulders through enemies', range: 320, cooldown: 1.4, dmg: 16, speed: 260 },
  turtle: { name: 'Water Turtle', cost: 650, desc: 'Water blasts push enemies back', range: 280, cooldown: 1.1, dmg: 10, speed: 160 },
  hawk: { name: 'Lightning Hawk', cost: 900, desc: 'Zaps 3 enemies at once', range: 340, cooldown: 1.5, dmg: 8, speed: 320, chain: 3 },
  snake: { name: 'Poison Snake', cost: 700, desc: 'Poison hurts enemies over time', range: 280, cooldown: 1.2, dmg: 6, speed: 220, poison: 4 },
  horse: { name: 'Air Horse', cost: 850, desc: 'Gusts blow enemies away', range: 300, cooldown: 1.6, dmg: 9, speed: 300 },
};
const PET_ORDER = ['fox', 'yeti', 'dog', 'turtle', 'hawk', 'snake', 'horse'];
const MAX_PETS = PET_ORDER.length; // every pet can be on your team at once
// Each pet can be upgraded 3 times: more damage and faster attacks.
const PET_UPGRADE = { cost: [300, 650, 1200], dmg: 0.4, rate: 0.12, max: 3 };
// Where each pet trots around the player.
const PET_SLOTS = [-2.4, 2.4, Math.PI, 0, -1.6, 1.6, -0.7];
// What each pet shoots: projectile kind, speed, size, and how far it pushes enemies.
const PET_SHOTS = {
  fox: { kind: 'fire', speed: 420, r: 7, knock: 1, sound: 'fire' },
  yeti: { kind: 'snow', speed: 420, r: 7, knock: 1, sound: 'snow' },
  turtle: { kind: 'water', speed: 420, r: 9, knock: 3, sound: 'water' },
  snake: { kind: 'poison', speed: 400, r: 7, knock: 0.3, sound: 'snow' },
  dog: { kind: 'boulder', speed: 280, r: 13, knock: 1.5, sound: 'smash', pierce: true },
  horse: { kind: 'gust', speed: 380, r: 18, knock: 5, sound: 'whoosh', pierce: true },
};

class Pet {
  constructor(type, slot, player) {
    this.type = type;
    this.info = PET_TYPES[type];
    this.slot = slot;
    this.level = 0;
    this.x = player.x - 30;
    this.y = player.y + 20;
    this.cd = 1;
    this.flip = false;
    this.t = Math.random() * 5;
  }

  get dmg() { return this.info.dmg * (1 + this.level * PET_UPGRADE.dmg); }
  get cooldown() { return this.info.cooldown * (1 - this.level * PET_UPGRADE.rate); }

  update(dt, run) {
    const p = run.player;
    this.t += dt;
    this.cd -= dt;

    // Find the closest enemy in range.
    let best = null, bestD = this.info.range;
    for (const e of run.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d < bestD) { best = e; bestD = d; }
    }

    const a = PET_SLOTS[this.slot % PET_SLOTS.length];
    const far = this.slot >= 4 ? 1.5 : 1; // the outer ring when the whole team is out
    const gx = p.x + Math.cos(a) * 50 * far;
    const gy = p.y + Math.sin(a) * 34 * far + 6;
    if (best && this.cd <= 0) {
      this.cd = this.cooldown;
      if (this.type === 'hawk') {
        run.zap(this.x, this.y - 22, this.info.chain, this.dmg, this.info.range);
        Sound.play('zap');
      } else {
        const s = PET_SHOTS[this.type];
        const dx = best.x - this.x, dy = best.y - this.y, d = Math.hypot(dx, dy) || 1;
        run.projectiles.push({
          owner: 'player', kind: s.kind, x: this.x, y: this.y - 4,
          vx: (dx / d) * s.speed, vy: (dy / d) * s.speed, life: this.info.range / s.speed + 0.3, dmg: this.dmg, r: s.r,
          slow: s.kind === 'snow', knock: s.knock, spin: 0,
          poison: this.info.poison || 0, pierce: !!s.pierce, hit: s.pierce ? new Set() : null,
        });
        if (this.type === 'dog') run.burst(this.x, this.y + 8, ['#c49a6c', '#8e8378'], 6, 80, 4);
        Sound.play(s.sound);
      }
    }

    const dx = gx - this.x, dy = gy - this.y, d = Math.hypot(dx, dy);
    if (d > 4) {
      const sp = Math.min(this.info.speed * (d > 140 ? 1.6 : 1), d / dt);
      this.x += (dx / d) * sp * dt;
      this.y += (dy / d) * sp * dt;
      if (Math.abs(dx) > 2) this.flip = dx < 0;
    }
    if (best) this.flip = best.x < this.x;
    this.x = Math.max(WORLD.x0, Math.min(WORLD.x1, this.x));
    this.y = Math.max(WORLD.y0, Math.min(WORLD.y1, this.y));
  }

  draw(g) {
    const img = Art.pet(this.type, this.flip);
    // The hawk and the horse fly above the ground; the others hop along.
    let hop;
    if (this.type === 'hawk') hop = Math.round(-22 + Math.sin(this.t * 4) * 4);
    else if (this.type === 'horse') hop = Math.round(-12 + Math.sin(this.t * 3) * 3);
    else if (this.type === 'snake') hop = 0;
    else hop = Math.round(Math.abs(Math.sin(this.t * (this.type === 'turtle' ? 5 : 9))) * -3);
    const top = Math.round(this.y - img.height / 2 + hop);
    // The snake slithers side to side.
    const wig = this.type === 'snake' ? Math.round(Math.sin(this.t * 8) * 2) : 0;
    g.drawImage(img, Math.round(this.x - img.width / 2) + wig, top);
    if (this.type === 'fox' && Math.random() < 0.3) {
      // little flames off the tail
      const tx = this.flip ? this.x + img.width / 2 - 4 : this.x - img.width / 2 + 4;
      g.fillStyle = Math.random() < 0.5 ? '#ffe14a' : '#ff7a1a';
      g.fillRect(Math.round(tx), Math.round(top - 4), 4, 4);
    }
    if (this.type === 'hawk' && Math.random() < 0.2) {
      g.fillStyle = '#ffe14a';
      g.fillRect(Math.round(this.x + (Math.random() - 0.5) * img.width), Math.round(top + Math.random() * img.height), 3, 3);
    }
    if (this.type === 'horse' && Math.random() < 0.3) {
      // wind swirls under the hooves
      g.fillStyle = Math.random() < 0.5 ? '#e8f6ff' : '#7fe8d8';
      g.fillRect(Math.round(this.x + (Math.random() - 0.5) * img.width), Math.round(top + img.height + 2), 6, 2);
    }
    // Upgrade stars above the pet.
    for (let i = 0; i < this.level; i++) {
      g.fillStyle = '#ffe14a';
      g.fillRect(Math.round(this.x - this.level * 4 + i * 8 + 1), top - 8, 5, 5);
    }
  }
}
