// Pets bought in the shop follow the player and attack on their own.
// The fire fox shoots fireballs, the ice yeti throws snowballs that slow enemies,
// and the earth dog runs in and bites.
const PET_TYPES = {
  fox: { name: 'Fire Fox', cost: 500, desc: 'Shoots fireballs', range: 300, cooldown: 0.8, dmg: 8, speed: 240 },
  yeti: { name: 'Ice Yeti', cost: 750, desc: 'Snowballs slow enemies', range: 280, cooldown: 1.3, dmg: 12, speed: 200 },
  dog: { name: 'Earth Dog', cost: 600, desc: 'Runs in and bites', range: 260, cooldown: 0.7, dmg: 14, speed: 300 },
};
const PET_ORDER = ['fox', 'yeti', 'dog'];

class Pet {
  constructor(type, slot, player) {
    this.type = type;
    this.info = PET_TYPES[type];
    this.slot = slot; // where it trots next to the player
    this.x = player.x - 30;
    this.y = player.y + 20;
    this.cd = 1;
    this.flip = false;
    this.t = Math.random() * 5;
    this.target = null;
  }

  update(dt, run) {
    const p = run.player;
    this.t += dt;
    this.cd -= dt;

    // Find the closest enemy in range of the player.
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
        run.damageEnemy(best, this.info.dmg, (best.x - this.x) / (bestD || 1), (best.y - this.y) / (bestD || 1));
        run.burst(best.x, best.y, ['#c49a6c', '#7ed957'], 6, 90, 4);
        this.cd = this.info.cooldown;
        Sound.play('bite');
      }
    } else {
      const a = [-2.4, 2.4, Math.PI][this.slot];
      gx = p.x + Math.cos(a) * 46;
      gy = p.y + Math.sin(a) * 30 + 6;
      if (best && this.cd <= 0 && this.type !== 'dog') {
        this.cd = this.info.cooldown;
        const dx = best.x - this.x, dy = best.y - this.y, d = Math.hypot(dx, dy) || 1;
        const fire = this.type === 'fox';
        run.projectiles.push({
          owner: 'player', kind: fire ? 'fire' : 'snow', x: this.x, y: this.y - 4,
          vx: (dx / d) * 420, vy: (dy / d) * 420, life: 1.2, dmg: this.info.dmg, r: 7, slow: !fire,
        });
        Sound.play(fire ? 'fire' : 'snow');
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
    const hop = Math.round(Math.abs(Math.sin(this.t * 9)) * -3);
    g.drawImage(img, Math.round(this.x - img.width / 2), Math.round(this.y - img.height / 2 + hop));
    if (this.type === 'fox' && Math.random() < 0.3) {
      // little flames off the tail
      const tx = this.flip ? this.x + img.width / 2 - 4 : this.x - img.width / 2 + 4;
      g.fillStyle = Math.random() < 0.5 ? '#ffe14a' : '#ff7a1a';
      g.fillRect(Math.round(tx), Math.round(this.y - img.height / 2 - 4 + hop), 4, 4);
    }
  }
}
