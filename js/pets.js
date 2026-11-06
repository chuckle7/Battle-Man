// Pets bought in the shop follow the player and attack on their own.
// The fire fox shoots fireballs, the ice yeti throws snowballs that slow enemies,
// the earth dog runs in and bites, the water turtle blasts enemies back,
// and the lightning hawk zaps several enemies at once.
const PET_TYPES = {
  fox: { name: 'Fire Fox', cost: 500, desc: 'Shoots fireballs', range: 300, cooldown: 0.8, dmg: 8, speed: 240 },
  yeti: { name: 'Ice Yeti', cost: 750, desc: 'Snowballs slow enemies', range: 280, cooldown: 1.3, dmg: 12, speed: 200 },
  dog: { name: 'Earth Dog', cost: 600, desc: 'Runs in and bites', range: 260, cooldown: 0.7, dmg: 14, speed: 300 },
  turtle: { name: 'Water Turtle', cost: 650, desc: 'Water blasts push enemies back', range: 280, cooldown: 1.1, dmg: 10, speed: 160 },
  hawk: { name: 'Lightning Hawk', cost: 900, desc: 'Zaps 3 enemies at once', range: 340, cooldown: 1.5, dmg: 8, speed: 320, chain: 3 },
};
const PET_ORDER = ['fox', 'yeti', 'dog', 'turtle', 'hawk'];
// Each pet can be upgraded 3 times: more damage and faster attacks.
const PET_UPGRADE = { cost: [300, 650, 1200], dmg: 0.4, rate: 0.12, max: 3 };
const PET_SLOTS = [-2.4, 2.4, Math.PI, -1.7, 1.7]; // where each pet trots around the player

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

    let gx, gy;
    if (this.type === 'dog' && best && this.cd <= 0) {
      gx = best.x; gy = best.y;
      if (bestD < best.r + 14) {
        run.damageEnemy(best, this.dmg, (best.x - this.x) / (bestD || 1), (best.y - this.y) / (bestD || 1));
        run.burst(best.x, best.y, ['#c49a6c', '#7ed957'], 6, 90, 4);
        this.cd = this.cooldown;
        Sound.play('bite');
      }
    } else {
      const a = PET_SLOTS[this.slot % PET_SLOTS.length];
      gx = p.x + Math.cos(a) * 50;
      gy = p.y + Math.sin(a) * 34 + 6;
      if (best && this.cd <= 0 && this.type !== 'dog') {
        this.cd = this.cooldown;
        if (this.type === 'hawk') {
          run.zap(this.x, this.y - 22, this.info.chain, this.dmg, this.info.range);
          Sound.play('zap');
        } else {
          const dx = best.x - this.x, dy = best.y - this.y, d = Math.hypot(dx, dy) || 1;
          const kind = { fox: 'fire', yeti: 'snow', turtle: 'water' }[this.type];
          run.projectiles.push({
            owner: 'player', kind, x: this.x, y: this.y - 4,
            vx: (dx / d) * 420, vy: (dy / d) * 420, life: 1.2, dmg: this.dmg, r: kind === 'water' ? 9 : 7,
            slow: kind === 'snow', knock: kind === 'water' ? 3 : 1,
          });
          Sound.play({ fire: 'fire', snow: 'snow', water: 'water' }[kind]);
        }
      }
    }

    const dx = gx - this.x, dy = gy - this.y, d = Math.hypot(dx, dy);
    if (d > 4) {
      const sp = Math.min(this.info.speed * (d > 140 ? 1.6 : 1), d / dt);
      this.x += (dx / d) * sp * dt;
      this.y += (dy / d) * sp * dt;
      if (Math.abs(dx) > 2) this.flip = dx < 0;
    }
    this.x = Math.max(WORLD.x0, Math.min(WORLD.x1, this.x));
    this.y = Math.max(WORLD.y0, Math.min(WORLD.y1, this.y));
  }

  draw(g) {
    const img = Art.pet(this.type, this.flip);
    // The hawk flies above the ground; the others hop along.
    const hop = this.type === 'hawk'
      ? Math.round(-22 + Math.sin(this.t * 4) * 4)
      : Math.round(Math.abs(Math.sin(this.t * (this.type === 'turtle' ? 5 : 9))) * -3);
    const top = Math.round(this.y - img.height / 2 + hop);
    g.drawImage(img, Math.round(this.x - img.width / 2), top);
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
    // Upgrade stars above the pet.
    for (let i = 0; i < this.level; i++) {
      g.fillStyle = '#ffe14a';
      g.fillRect(Math.round(this.x - this.level * 4 + i * 8 + 1), top - 8, 5, 5);
    }
  }
}
