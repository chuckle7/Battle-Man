// Every enemy and boss. hp is health (a sword hit does 10), touch is the damage for bumping into the player.
// Enemies get more health and hit harder every wave; bosses get stronger every boss wave (see Run.spawnEnemy).
const ENEMY_TYPES = {
  zombie: { hp: 20, speed: 55, r: 15, points: 100, coins: 10, touch: 3 },
  skeleton: { hp: 20, speed: 80, r: 14, points: 100, coins: 12, touch: 1 },
  iceskeleton: { hp: 45, speed: 75, r: 14, points: 250, coins: 30, touch: 2 },
  slime: { hp: 30, speed: 70, r: 18, points: 100, coins: 8, touch: 2 },
  minislime: { hp: 10, speed: 95, r: 10, points: 50, coins: 3, touch: 2 },
  spider: { hp: 14, speed: 125, r: 13, points: 100, coins: 10, touch: 2 },
  walker: { hp: 40, speed: 70, r: 14, points: 200, coins: 20, touch: 4, shadow: 28 },
  boomer: { hp: 24, speed: 85, r: 15, points: 150, coins: 15, touch: 0, blast: 12 },
  boss: { hp: 300, speed: 70, r: 38, points: 1000, coins: 200, touch: 10, boss: true, shadow: 44 },
  skelboss: { hp: 280, speed: 85, r: 34, points: 1200, coins: 250, touch: 8, boss: true, shadow: 46 },
  dragon: { hp: 2500, speed: 160, r: 52, points: 10000, coins: 2000, touch: 15, boss: true, shadow: 70 },
};

const ARROW_DAMAGE = 1;
const ICE_ARROW_DAMAGE = 3;
const BONE_DAMAGE = 5;
const ROCK_DAMAGE = 10;
const FIRE_DAMAGE = 8;
const BOOM = { trigger: 70, fuse: 0.9, radius: 95 };

class Enemy {
  // mods: { speed, hp, dmg, coins } multipliers for this wave or boss.
  constructor(type, x, y, mods, bossIndex = 0) {
    const t = ENEMY_TYPES[type];
    this.type = type;
    this.boss = !!t.boss;
    this.x = x;
    this.y = y;
    this.hp = this.maxHp = Math.round(t.hp * mods.hp);
    this.speed = t.speed * mods.speed;
    this.dmg = mods.dmg;
    this.r = t.r;
    this.points = t.points;
    this.coins = Math.round(t.coins * mods.coins);
    this.touch = t.touch;
    this.shadowY = t.shadow || 20;
    this.kx = 0;
    this.ky = 0;
    this.flash = 0;
    this.slow = 0;
    this.frozen = 0; // ice wand: can't move or attack
    this.dead = false;
    this.flip = false;
    this.t = Math.random() * 10;
    this.shootCd = 1.5 + Math.random() * 1.5;
    this.strafe = Math.random() < 0.5 ? 1 : -1;
    this.fuse = 0;
    this.tpCd = 2 + Math.random() * 2;
    this.blink = 0;
    if (this.boss) {
      this.bossIndex = bossIndex;
      this.level = Math.min(4, bossIndex);
      this.look = Math.floor(bossIndex / 2);
      if (type === 'dragon') this.name = 'Void Dragon';
      else if (type === 'skelboss') this.name = Art.SKEL_BOSSES[this.look % Art.SKEL_BOSSES.length].name;
      else this.name = Art.BOSSES[this.look % Art.BOSSES.length].name;
      this.attackCd = 2.5 + Math.random();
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
    this.slow -= dt;
    this.blink -= dt;
    if (this.frozen > 0) {
      this.frozen -= dt;
      this.kx = this.ky = 0;
      return;
    }
    const speed = this.speed * (this.slow > 0 ? 0.45 : 1);
    let v = { vx: 0, vy: 0 };

    switch (this.type) {
      case 'zombie':
        v = { vx: ux * speed, vy: uy * speed };
        break;
      case 'slime': case 'minislime': {
        // Slimes hop: fast at the start of a hop, still in between.
        const hop = Math.max(0, Math.sin(this.t * 5));
        v = { vx: ux * speed * hop * 1.8, vy: uy * speed * hop * 1.8 };
        break;
      }
      case 'skeleton': case 'iceskeleton':
        v = this.updateArcher(dt, run, d, ux, uy, speed);
        break;
      case 'spider': {
        // Spiders zigzag in fast.
        const wob = Math.sin(this.t * 7) * 0.9;
        v = { vx: (ux - uy * wob) * speed, vy: (uy + ux * wob) * speed };
        break;
      }
      case 'walker':
        v = { vx: ux * speed, vy: uy * speed };
        this.updateTeleport(dt, run, d);
        break;
      case 'boomer':
        v = this.updateBoomer(dt, run, d, ux, uy, speed);
        if (this.dead) return;
        break;
      case 'boss': v = this.updateBoss(dt, run, ux, uy, speed); break;
      case 'skelboss': v = this.updateSkelBoss(dt, run, d, ux, uy, speed); break;
      case 'dragon': v = this.updateDragon(dt, run, ux, uy, speed); break;
    }

    const decay = Math.pow(0.002, dt);
    this.x += (v.vx + this.kx) * dt;
    this.y += (v.vy + this.ky) * dt;
    this.kx *= decay;
    this.ky *= decay;
    this.x = Math.max(WORLD.x0, Math.min(WORLD.x1, this.x));
    this.y = Math.max(WORLD.y0, Math.min(WORLD.y1, this.y));
    if (Math.abs(v.vx) > 4) this.flip = v.vx < 0;

    if (this.touch && d < this.r + p.r - 2) p.hurt(this.touch * this.dmg, run);
  }

  shoot(run, kind, ang, speed, dmg, extra = {}) {
    run.projectiles.push({
      owner: 'enemy', kind, x: this.x, y: this.y,
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, life: 3, dmg, r: kind === 'rock' ? 7 : 6, ...extra,
    });
  }

  // Skeletons keep some distance and shoot. Ice skeletons' arrows slow you down.
  updateArcher(dt, run, d, ux, uy, speed) {
    let vx, vy;
    if (d > 270) { vx = ux * speed; vy = uy * speed; }
    else if (d < 170) { vx = -ux * speed; vy = -uy * speed; }
    else { vx = -uy * speed * 0.6 * this.strafe; vy = ux * speed * 0.6 * this.strafe; }
    if (Math.random() < dt * 0.3) this.strafe *= -1;
    this.shootCd -= dt;
    if (this.shootCd <= 0 && d < 440) {
      const ice = this.type === 'iceskeleton';
      this.shootCd = (ice ? 2.2 : 1.8) + Math.random();
      const ang = Math.atan2(uy, ux);
      const sp = 260 * run.diff.speed;
      if (ice) this.shoot(run, 'icearrow', ang, sp, ICE_ARROW_DAMAGE * this.dmg, { chill: 1.6, life: 2.5 });
      else this.shoot(run, 'arrow', ang, sp, ARROW_DAMAGE * this.dmg, { life: 2.5, r: 5 });
      Sound.play('enemyShot');
    }
    return { vx, vy };
  }

  // Shadow walkers blink to a new spot near the player every few seconds.
  updateTeleport(dt, run, d) {
    this.tpCd -= dt;
    if (this.tpCd > 0) return;
    this.tpCd = 2.2 + Math.random() * 2;
    if (d < 80) return;
    const p = run.player;
    const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 60;
    const colors = ['#5cf2ff', '#3d4a70', '#ffffff'];
    run.burst(this.x, this.y, colors, 10, 120, 5);
    this.x = Math.max(WORLD.x0, Math.min(WORLD.x1, p.x + Math.cos(a) * r));
    this.y = Math.max(WORLD.y0, Math.min(WORLD.y1, p.y + Math.sin(a) * r * 0.7));
    run.burst(this.x, this.y, colors, 10, 120, 5);
    this.blink = 0.3;
    Sound.play('teleport');
  }

  // Boomers walk up to you, light their fuse, and blow up.
  updateBoomer(dt, run, d, ux, uy, speed) {
    if (this.fuse > 0) {
      this.fuse -= dt;
      this.flash = Math.floor(this.fuse * 12) % 2 ? 0.05 : 0;
      if (this.fuse <= 0) run.enemyBlast(this);
      return { vx: ux * speed * 0.15, vy: uy * speed * 0.15 };
    }
    if (d < BOOM.trigger) {
      this.fuse = BOOM.fuse;
      Sound.play('fuse');
    }
    return { vx: ux * speed, vy: uy * speed };
  }

  // Shared charge attack: wind up, then rush at the player.
  updateCharge(dt, run, ux, uy, sp) {
    if (this.charging > 0) {
      this.charging -= dt;
      return { vx: this.cvx, vy: this.cvy };
    }
    if (this.windup > 0) {
      this.windup -= dt;
      this.flash = Math.floor(this.windup * 10) % 2 ? 0.05 : 0;
      if (this.windup <= 0) {
        this.charging = 0.6;
        this.cvx = ux * sp * run.diff.speed;
        this.cvy = uy * sp * run.diff.speed;
        Sound.play('charge');
      }
      return { vx: 0, vy: 0 };
    }
    return null;
  }

  // Boss pattern: rubble burst, a charge, then calling zombies. Later bosses attack more often.
  updateBoss(dt, run, ux, uy, speed) {
    const c = this.updateCharge(dt, run, ux, uy, 380);
    if (c) return c;
    this.attackCd -= dt;
    if (this.attackCd <= 0) {
      const level = this.level;
      this.attackCd = 3.2 - level * 0.3;
      const move = ['burst', 'charge', 'summon'][this.attackNum++ % 3];
      if (move === 'burst') {
        const n = 12 + level * 2;
        const off = Math.random() * Math.PI;
        for (let i = 0; i < n; i++) this.shoot(run, 'rock', off + (i / n) * Math.PI * 2, 200, ROCK_DAMAGE * this.dmg);
        run.shake = 6;
        Sound.play('burst');
      } else if (move === 'charge') {
        this.windup = 0.7;
      } else {
        const n = 2 + level;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          run.spawnEnemy(i % 2 ? 'slime' : 'zombie', this.x + Math.cos(a) * 70, this.y + Math.sin(a) * 50);
        }
        Sound.play('boss');
      }
    }
    return { vx: ux * speed, vy: uy * speed };
  }

  // Skeleton bosses keep their distance: arrow fans, bone rings, and calling skeletons.
  updateSkelBoss(dt, run, d, ux, uy, speed) {
    let vx, vy;
    if (d > 300) { vx = ux * speed; vy = uy * speed; }
    else if (d < 180) { vx = -ux * speed; vy = -uy * speed; }
    else { vx = -uy * speed * 0.7 * this.strafe; vy = ux * speed * 0.7 * this.strafe; }
    if (Math.random() < dt * 0.4) this.strafe *= -1;
    this.attackCd -= dt;
    if (this.attackCd <= 0) {
      const level = this.level;
      this.attackCd = 2.8 - level * 0.25;
      const move = ['fan', 'ring', 'summon'][this.attackNum++ % 3];
      const base = Math.atan2(uy, ux);
      if (move === 'fan') {
        const n = 5 + level;
        for (let i = 0; i < n; i++) this.shoot(run, 'arrow', base + (i / (n - 1) - 0.5) * 1.0, 300 * run.diff.speed, BONE_DAMAGE * this.dmg, { r: 6 });
        Sound.play('bow');
      } else if (move === 'ring') {
        const n = 14 + level * 2;
        for (let i = 0; i < n; i++) this.shoot(run, 'bone', base + (i / n) * Math.PI * 2, 220, BONE_DAMAGE * this.dmg);
        run.shake = 5;
        Sound.play('burst');
      } else {
        const n = 2 + level;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const kind = level >= 2 && i === 0 ? 'iceskeleton' : 'skeleton';
          run.spawnEnemy(kind, this.x + Math.cos(a) * 70, this.y + Math.sin(a) * 50);
        }
        Sound.play('boss');
      }
    }
    return { vx, vy };
  }

  // The Void Dragon flies loops over the city, breathes fire, dives at you and calls helpers.
  updateDragon(dt, run, ux, uy, speed) {
    const c = this.updateCharge(dt, run, ux, uy, 520);
    if (c) return c;
    const tx = WORLD.W / 2 + Math.cos(this.t * 0.5) * 330;
    const ty = 300 + Math.sin(this.t * 1.0) * 110;
    const dx = tx - this.x, dy = ty - this.y, dd = Math.hypot(dx, dy) || 1;
    const sp = Math.min(speed, dd / dt);
    this.attackCd -= dt;
    if (this.attackCd <= 0) {
      this.attackCd = 2.6 - this.level * 0.2;
      const move = ['breath', 'dive', 'rain', 'summon'][this.attackNum++ % 4];
      const base = Math.atan2(uy, ux);
      if (move === 'breath') {
        for (let i = 0; i < 7; i++) this.shoot(run, 'dragonfire', base + (i / 6 - 0.5) * 0.8, 290, FIRE_DAMAGE * this.dmg, { r: 9 });
        Sound.play('roar');
      } else if (move === 'dive') {
        this.windup = 0.8;
      } else if (move === 'rain') {
        const off = Math.random() * Math.PI;
        for (let i = 0; i < 24; i++) this.shoot(run, 'rock', off + (i / 24) * Math.PI * 2, 180 + (i % 2) * 60, ROCK_DAMAGE * this.dmg);
        run.shake = 10;
        Sound.play('burst');
      } else {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          run.spawnEnemy(i % 2 ? 'boomer' : 'walker', this.x + Math.cos(a) * 90, this.y + Math.sin(a) * 60);
        }
        Sound.play('boss');
      }
    }
    return { vx: (dx / dd) * sp, vy: (dy / dd) * sp };
  }

  sprite(flash) {
    const t = this.type;
    if (t === 'zombie') return Art.zombie(this.flip, flash, Math.floor(this.t * 4) % 2);
    if (t === 'skeleton') return Art.skeleton(this.flip, flash);
    if (t === 'iceskeleton') return Art.iceSkeleton(this.flip, flash);
    if (t === 'slime') return Art.slime(this.flip, flash, 4);
    if (t === 'minislime') return Art.slime(this.flip, flash, 2);
    if (t === 'spider') return Art.spider(this.flip, flash, Math.floor(this.t * 8) % 2);
    if (t === 'walker') return Art.walker(this.flip, flash);
    if (t === 'boomer') return Art.boomer(this.flip, flash);
    if (t === 'skelboss') return Art.skelboss(this.look, this.flip, flash);
    if (t === 'dragon') return Art.dragon(this.flip, flash, Math.floor(this.t * 5) % 2);
    return Art.boss(this.look, this.flip, flash);
  }

  draw(g) {
    const img = this.sprite(this.flash > 0);
    let sway;
    if (this.type === 'zombie') sway = Math.round(Math.sin(this.t * 6) * 2);
    else if (this.type === 'slime' || this.type === 'minislime') sway = Math.round(-Math.max(0, Math.sin(this.t * 5)) * 8);
    else if (this.type === 'dragon') sway = Math.round(-30 + Math.sin(this.t * 3) * 6);
    else if (this.type === 'walker') sway = -8;
    else sway = Math.round(Math.abs(Math.sin(this.t * 8)) * -2);
    if (this.frozen > 0) sway = 0;
    const left = Math.round(this.x - img.width / 2);
    const top = Math.round(this.y - img.height / 2 + sway);
    if (this.blink > 0 && Math.floor(this.blink * 20) % 2) g.globalAlpha = 0.35;
    g.drawImage(img, left, top);
    g.globalAlpha = 1;
    if (this.frozen > 0) {
      // Stuck in a block of ice.
      g.fillStyle = 'rgba(170, 230, 255, 0.5)';
      g.fillRect(left - 3, top - 3, img.width + 6, img.height + 6);
      g.strokeStyle = '#e8f6ff';
      g.lineWidth = 2;
      g.strokeRect(left - 2, top - 2, img.width + 4, img.height + 4);
      g.fillStyle = '#ffffff';
      g.fillRect(left + 2, top + 2, 6, 3);
    } else if (this.slow > 0) {
      g.fillStyle = 'rgba(127, 247, 255, 0.35)';
      g.fillRect(left, top, img.width, img.height);
    }

    // Health bar.
    const bw = this.type === 'dragon' ? 120 : this.boss ? 80 : this.type === 'minislime' ? 20 : 32;
    const ratio = Math.max(0, this.hp / this.maxHp);
    const bx = Math.round(this.x - bw / 2), by = top - 8;
    g.fillStyle = '#1d1b26';
    g.fillRect(bx - 1, by - 1, bw + 2, 6);
    g.fillStyle = ratio > 0.5 ? '#5ce65c' : ratio > 0.25 ? '#ffd23f' : '#ff8c3a';
    g.fillRect(bx, by, Math.round(bw * ratio), 4);
  }
}
