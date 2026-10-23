// Zombies, skeleton archers and bosses. Hit points: a sword hit does 10.
const ENEMY_TYPES = {
  zombie: { hp: 20, speed: 55, r: 15, points: 100, touch: 10 },
  skeleton: { hp: 20, speed: 80, r: 14, points: 100, touch: 6 },
  boss: { hp: 300, speed: 70, r: 38, points: 1000, touch: 20 },
};

const ARROW_DAMAGE = 8;
const ROCK_DAMAGE = 12;

class Enemy {
  constructor(type, x, y, speedMult, bossIndex = 0) {
    const t = ENEMY_TYPES[type];
    this.type = type;
    this.x = x;
    this.y = y;
    this.hp = t.hp;
    this.maxHp = t.hp;
    this.speed = t.speed * speedMult;
    this.r = t.r;
    this.points = t.points;
    this.touch = t.touch;
    this.kx = 0;
    this.ky = 0;
    this.flash = 0;
    this.dead = false;
    this.flip = false;
    this.t = Math.random() * 10;
    this.shootCd = 1.5 + Math.random() * 1.5;
    this.strafe = Math.random() < 0.5 ? 1 : -1;
    if (type === 'boss') {
      this.bossIndex = bossIndex;
      this.name = Art.BOSSES[bossIndex % Art.BOSSES.length].name;
      this.attackCd = 2.5;
      this.attackNum = 0;
      this.windup = 0;
      this.charging = 0;
    }
  }

  update(dt, run) {
    const p = run.player;
    const dx = p.x - this.x, dy = p.y - this.y;
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    this.t += dt;
    this.flash -= dt;
    let vx = 0, vy = 0;

    if (this.type === 'zombie') {
      vx = ux * this.speed;
      vy = uy * this.speed;
    } else if (this.type === 'skeleton') {
      // Keep some distance and shoot arrows.
      if (d > 270) { vx = ux * this.speed; vy = uy * this.speed; }
      else if (d < 170) { vx = -ux * this.speed; vy = -uy * this.speed; }
      else { vx = -uy * this.speed * 0.6 * this.strafe; vy = ux * this.speed * 0.6 * this.strafe; }
      if (Math.random() < dt * 0.3) this.strafe *= -1;
      this.shootCd -= dt;
      if (this.shootCd <= 0 && d < 440) {
        this.shootCd = 1.8 + Math.random();
        const sp = 260 * run.diff.speed;
        run.projectiles.push({
          owner: 'enemy', kind: 'arrow', x: this.x, y: this.y,
          vx: ux * sp, vy: uy * sp, life: 2.5, dmg: ARROW_DAMAGE * run.diff.dmg, r: 5,
        });
        Sound.play('enemyShot');
      }
    } else {
      ({ vx, vy } = this.updateBoss(dt, run, ux, uy));
    }

    const decay = Math.pow(0.002, dt);
    this.x += (vx + this.kx) * dt;
    this.y += (vy + this.ky) * dt;
    this.kx *= decay;
    this.ky *= decay;
    this.x = Math.max(WORLD.x0, Math.min(WORLD.x1, this.x));
    this.y = Math.max(WORLD.y0, Math.min(WORLD.y1, this.y));
    if (Math.abs(dx) > 4) this.flip = dx < 0;

    if (d < this.r + p.r - 2) p.hurt(this.touch * run.diff.dmg, run);
  }

  // Boss pattern: rubble burst, a charge, then calling zombies. It speeds up each time it returns.
  updateBoss(dt, run, ux, uy) {
    if (this.charging > 0) {
      this.charging -= dt;
      return { vx: this.cvx, vy: this.cvy };
    }
    if (this.windup > 0) {
      this.windup -= dt;
      this.flash = Math.floor(this.windup * 10) % 2 ? 0.05 : 0;
      if (this.windup <= 0) {
        const sp = 380 * run.diff.speed;
        this.charging = 0.6;
        this.cvx = ux * sp;
        this.cvy = uy * sp;
        Sound.play('charge');
      }
      return { vx: 0, vy: 0 };
    }
    this.attackCd -= dt;
    if (this.attackCd <= 0) {
      const level = Math.min(4, this.bossIndex);
      this.attackCd = 3.2 - level * 0.3;
      const move = ['burst', 'charge', 'summon'][this.attackNum++ % 3];
      if (move === 'burst') {
        const n = 12 + level * 2;
        const off = Math.random() * Math.PI;
        for (let i = 0; i < n; i++) {
          const a = off + (i / n) * Math.PI * 2;
          run.projectiles.push({
            owner: 'enemy', kind: 'rock', x: this.x, y: this.y,
            vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: 3, dmg: ROCK_DAMAGE * run.diff.dmg, r: 7,
          });
        }
        run.shake = 6;
        Sound.play('burst');
      } else if (move === 'charge') {
        this.windup = 0.7;
      } else {
        const n = 2 + level;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          run.spawnEnemy('zombie', this.x + Math.cos(a) * 70, this.y + Math.sin(a) * 50);
        }
        Sound.play('boss');
      }
    }
    return { vx: ux * this.speed, vy: uy * this.speed };
  }

  draw(g) {
    const flash = this.flash > 0;
    let img;
    if (this.type === 'zombie') img = Art.zombie(this.flip, flash);
    else if (this.type === 'skeleton') img = Art.skeleton(this.flip, flash);
    else img = Art.boss(this.bossIndex, this.flip, flash);
    const sway = this.type === 'zombie' ? Math.round(Math.sin(this.t * 6) * 2) : Math.round(Math.abs(Math.sin(this.t * 8)) * -2);
    const top = Math.round(this.y - img.height / 2 + sway);
    g.drawImage(img, Math.round(this.x - img.width / 2), top);

    // Health bar.
    const bw = this.type === 'boss' ? 80 : 32;
    const ratio = Math.max(0, this.hp / this.maxHp);
    const bx = Math.round(this.x - bw / 2), by = top - 8;
    g.fillStyle = '#1d1b26';
    g.fillRect(bx - 1, by - 1, bw + 2, 6);
    g.fillStyle = ratio > 0.5 ? '#5ce65c' : ratio > 0.25 ? '#ffd23f' : '#ff8c3a';
    g.fillRect(bx, by, Math.round(bw * ratio), 4);
  }
}
