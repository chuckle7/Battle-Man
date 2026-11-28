// Every enemy and boss. hp is health (a sword hit does 10), touch is the damage for bumping into the player.
// Enemies get more health and hit harder every wave; bosses get stronger every boss wave (see Run.spawnEnemy).
const ENEMY_TYPES = {
  zombie: { hp: 20, speed: 55, r: 15, points: 100, coins: 10, touch: 3 },
  skeleton: { hp: 20, speed: 80, r: 14, points: 100, coins: 12, touch: 1 },
  iceskeleton: { hp: 45, speed: 75, r: 14, points: 250, coins: 30, touch: 2 },
  slime: { hp: 30, speed: 70, r: 18, points: 100, coins: 8, touch: 2 },
  minislime: { hp: 10, speed: 95, r: 10, points: 50, coins: 3, touch: 2 },
  lavazombie: { hp: 35, speed: 60, r: 15, points: 200, coins: 20, touch: 5 }, // leaves lava puddles behind
  icezombie: { hp: 30, speed: 50, r: 15, points: 150, coins: 15, touch: 3 }, // touching one slows you down
  lavaskeleton: { hp: 30, speed: 75, r: 14, points: 200, coins: 22, touch: 2 }, // shoots fireballs
  healer: { hp: 30, speed: 65, r: 14, points: 300, coins: 30, touch: 1 }, // heals the mobs around it
  dirtzombie: { hp: 30, speed: 60, r: 15, points: 200, coins: 18, touch: 4 }, // digs under the ground and pops up next to you
  blaze: { hp: 40, speed: 70, r: 15, points: 300, coins: 30, touch: 3, shadow: 34 }, // floats and shoots fireball volleys
  boss: { hp: 300, speed: 70, r: 38, points: 1000, coins: 200, touch: 10, boss: true, shadow: 44 },
  skelboss: { hp: 280, speed: 85, r: 34, points: 1200, coins: 250, touch: 8, boss: true, shadow: 46 },
  giantslime: { hp: 340, speed: 65, r: 42, points: 1300, coins: 260, touch: 10, boss: true, shadow: 30 },
  giantlavaskel: { hp: 300, speed: 80, r: 34, points: 1400, coins: 280, touch: 8, boss: true, shadow: 46 },
  giantlavazombie: { hp: 380, speed: 60, r: 40, points: 1500, coins: 300, touch: 12, boss: true, shadow: 48 },
  dragon: { hp: 2500, speed: 160, r: 52, points: 10000, coins: 2000, touch: 15, boss: true, shadow: 70 },
};

const ARROW_DAMAGE = 1;
const ICE_ARROW_DAMAGE = 3;
const BONE_DAMAGE = 5;
const ROCK_DAMAGE = 10;
const FIRE_DAMAGE = 8;
const LAVA_BALL_DAMAGE = 4;
const LAVA_ARROW_DAMAGE = 3; // lava skeleton arrows follow you
const LAVA_ARROW_TURN = 2.2; // how fast they turn toward you, in radians per second
const SLIME_BALL_DAMAGE = 8;
const DIRT_DAMAGE = 3;
const DIG = { walk: 3.5, under: 1.6 }; // dirt zombies walk, then dig under for a while
// Lava holes left by lava zombies shoot lava balls into the sky. They land near you and do 10 damage.
const SKY_LAVA = { chance: 0.6, dmg: 10, fly: 1.3, r: 26, reach: 120 };
const BLAZE_FIRE_DAMAGE = 3;
const LAVA = { every: 1.1, life: 3.5, r: 18, dmg: 3 }; // lava zombie puddles
const HEAL = { every: 3, range: 170, mob: 0.3, boss: 0.03 }; // healers heal this much of max health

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
    this.frozen = 0; // can't move or attack
    this.dead = false;
    this.flip = false;
    this.t = Math.random() * 10;
    this.shootCd = 1.5 + Math.random() * 1.5;
    this.strafe = Math.random() < 0.5 ? 1 : -1;
    this.blink = 0;
    this.lavaT = LAVA.every;
    this.healCd = HEAL.every;
    this.volley = 0; // blaze fireballs left in this volley
    this.digT = DIG.walk * (0.6 + Math.random() * 0.8); // dirt zombies: time until the next dig
    this.under = 0; // seconds left under the ground (can't be hurt)
    this.poison = 0; // seconds of poison left (from the snake pet)
    this.poisonDps = 0;
    this.poisonT = 0;
    if (this.boss) {
      this.bossIndex = bossIndex;
      this.level = Math.min(4, bossIndex);
      this.look = Math.floor(bossIndex / 2);
      const GIANTS = { giantslime: 'Giant Slime', giantlavaskel: 'Giant Lava Skeleton', giantlavazombie: 'Giant Lava Zombie' };
      if (type === 'dragon') this.name = 'Void Dragon';
      else if (GIANTS[type]) this.name = GIANTS[type];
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
    if (this.poison > 0) {
      this.poison -= dt;
      this.poisonT -= dt;
      if (this.poisonT <= 0) {
        this.poisonT = 0.5;
        run.damageEnemy(this, this.poisonDps * 0.5, 0, 0, 0, true);
        run.burst(this.x, this.y - 6, ['#5ce65c', '#9b3fe8'], 3, 50, 4);
        if (this.dead) return;
      }
    }
    if (this.frozen > 0) {
      this.frozen -= dt;
      this.kx = this.ky = 0;
      return;
    }
    const speed = this.speed * (this.slow > 0 ? 0.45 : 1);
    let v = { vx: 0, vy: 0 };

    switch (this.type) {
      case 'zombie': case 'icezombie':
        v = { vx: ux * speed, vy: uy * speed };
        break;
      case 'lavazombie':
        v = { vx: ux * speed, vy: uy * speed };
        this.dropLava(dt, run, LAVA.every, LAVA.r, 10);
        break;
      case 'dirtzombie':
        v = this.updateDigger(dt, run, ux, uy, speed);
        break;
      case 'slime': case 'minislime': {
        // Slimes hop: fast at the start of a hop, still in between.
        const hop = Math.max(0, Math.sin(this.t * 5));
        v = { vx: ux * speed * hop * 1.8, vy: uy * speed * hop * 1.8 };
        break;
      }
      case 'skeleton': case 'iceskeleton': case 'lavaskeleton':
        v = this.updateArcher(dt, run, d, ux, uy, speed);
        break;
      case 'healer':
        v = this.keepAway(dt, d, ux, uy, speed, 300, 200);
        this.updateHealer(dt, run);
        break;
      case 'blaze':
        v = this.keepAway(dt, d, ux, uy, speed, 320, 200);
        this.updateBlaze(dt, run, d, ux, uy);
        break;
      case 'boss': v = this.updateBoss(dt, run, ux, uy, speed); break;
      case 'skelboss': v = this.updateSkelBoss(dt, run, d, ux, uy, speed); break;
      case 'dragon': v = this.updateDragon(dt, run, ux, uy, speed); break;
      case 'giantslime': v = this.updateGiantSlime(dt, run, ux, uy, speed); break;
      case 'giantlavaskel': v = this.updateGiantLavaSkel(dt, run, d, ux, uy, speed); break;
      case 'giantlavazombie': v = this.updateGiantLavaZombie(dt, run, ux, uy, speed); break;
    }

    const decay = Math.pow(0.002, dt);
    this.x += (v.vx + this.kx) * dt;
    this.y += (v.vy + this.ky) * dt;
    this.kx *= decay;
    this.ky *= decay;
    this.x = Math.max(WORLD.x0, Math.min(WORLD.x1, this.x));
    this.y = Math.max(WORLD.y0, Math.min(WORLD.y1, this.y));
    if (Math.abs(v.vx) > 4) this.flip = v.vx < 0;

    if (this.touch && this.under <= 0 && d < this.r + p.r - 2 && p.hurt(this.touch * this.dmg, run) && this.type === 'icezombie') p.chill = 1.6;
  }

  shoot(run, kind, ang, speed, dmg, extra = {}) {
    run.projectiles.push({
      owner: 'enemy', kind, x: this.x, y: this.y,
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, life: 3, dmg, r: kind === 'rock' ? 7 : 6, ...extra,
    });
  }

  // Stay between near and far from the player, circling around in between.
  keepAway(dt, d, ux, uy, speed, far, near) {
    let vx, vy;
    if (d > far) { vx = ux * speed; vy = uy * speed; }
    else if (d < near) { vx = -ux * speed; vy = -uy * speed; }
    else { vx = -uy * speed * 0.6 * this.strafe; vy = ux * speed * 0.6 * this.strafe; }
    if (Math.random() < dt * 0.3) this.strafe *= -1;
    return { vx, vy };
  }

  // Skeletons keep some distance and shoot. Ice skeletons' arrows slow you down; lava skeletons shoot fireballs.
  updateArcher(dt, run, d, ux, uy, speed) {
    const v = this.keepAway(dt, d, ux, uy, speed, 270, 170);
    this.shootCd -= dt;
    if (this.shootCd <= 0 && d < 440) {
      const t = this.type;
      this.shootCd = (t === 'skeleton' ? 1.8 : 2.2) + Math.random();
      const ang = Math.atan2(uy, ux);
      const sp = 260 * run.diff.speed;
      if (t === 'iceskeleton') this.shoot(run, 'icearrow', ang, sp, ICE_ARROW_DAMAGE * this.dmg, { chill: 1.6, life: 2.5 });
      else if (t === 'lavaskeleton') this.shoot(run, 'lavaarrow', ang, sp * 0.8, LAVA_ARROW_DAMAGE * this.dmg, { life: 2.8, r: 5, homing: LAVA_ARROW_TURN });
      else this.shoot(run, 'arrow', ang, sp, ARROW_DAMAGE * this.dmg, { life: 2.5, r: 5 });
      Sound.play(t === 'lavaskeleton' ? 'fire' : 'enemyShot');
    }
    return v;
  }

  // Healers heal every mob near them now and then. Bosses get healed a little.
  updateHealer(dt, run) {
    this.healCd -= dt;
    if (this.healCd > 0) return;
    this.healCd = HEAL.every;
    let healed = 0;
    for (const e of run.enemies) {
      if (e.dead || e === this || e.hp >= e.maxHp) continue;
      if (Math.hypot(e.x - this.x, e.y - this.y) > HEAL.range) continue;
      e.hp = Math.min(e.maxHp, e.hp + Math.ceil(e.maxHp * (e.boss ? HEAL.boss : HEAL.mob)));
      run.burst(e.x, e.y, ['#7dffb0', '#ffffff'], 6, 70, 4);
      run.text(e.x, e.y - 30, '+HP', '#7dffb0', 8);
      healed++;
    }
    if (healed) {
      run.burst(this.x, this.y - 20, ['#7dffb0', '#5ce65c', '#ffffff'], 14, 110, 5);
      Sound.play('heal');
    }
  }

  // Lava zombies leave lava holes behind them. Some holes shoot a lava ball into the sky.
  dropLava(dt, run, every, r, yOff) {
    this.lavaT -= dt;
    if (this.lavaT > 0) return;
    this.lavaT = every;
    const spit = Math.random() < SKY_LAVA.chance ? 0.6 + Math.random() * 1.8 : null;
    run.hazards.push({ x: this.x, y: this.y + yOff, life: LAVA.life, r, dmg: LAVA.dmg * this.dmg, spit });
  }

  // Dirt zombies walk for a while, then dig under the ground, sneak up on you and pop out throwing dirt.
  updateDigger(dt, run, ux, uy, speed) {
    if (this.under > 0) {
      this.under -= dt;
      if (Math.random() < 0.4) run.particles.push({ x: this.x + (Math.random() - 0.5) * 24, y: this.y + 14, vx: (Math.random() - 0.5) * 60, vy: -60, life: 0.3, size: 4, color: Math.random() < 0.5 ? '#8a5a2b' : '#5a3d22' });
      if (this.under <= 0) {
        this.digT = DIG.walk * (0.7 + Math.random() * 0.6);
        run.burst(this.x, this.y + 10, ['#8a5a2b', '#5a3d22', '#b08350'], 16, 160, 6);
        const off = Math.random() * Math.PI;
        for (let i = 0; i < 6; i++) this.shoot(run, 'dirt', off + (i / 6) * Math.PI * 2, 220, DIRT_DAMAGE * this.dmg, { life: 0.9 });
        Sound.play('dig');
      }
      return { vx: ux * speed * 2.4, vy: uy * speed * 2.4 };
    }
    this.digT -= dt;
    if (this.digT <= 0) {
      this.under = DIG.under;
      run.burst(this.x, this.y + 10, ['#8a5a2b', '#5a3d22'], 10, 100, 5);
      Sound.play('dig');
    }
    return { vx: ux * speed, vy: uy * speed };
  }

  // Blazes shoot three fireballs in a row, then wait.
  updateBlaze(dt, run, d, ux, uy) {
    this.shootCd -= dt;
    if (this.shootCd > 0 || d > 460) return;
    if (this.volley <= 0) this.volley = 3;
    const ang = Math.atan2(uy, ux) + (Math.random() - 0.5) * 0.2;
    this.shoot(run, 'blazefire', ang, 300 * run.diff.speed, BLAZE_FIRE_DAMAGE * this.dmg, { life: 2.2, r: 7 });
    Sound.play('fire');
    this.volley--;
    this.shootCd = this.volley > 0 ? 0.22 : 2.6 + Math.random();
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
          const kind = level >= 2 && i === 0 ? 'healer' : i % 2 ? 'slime' : 'zombie';
          run.spawnEnemy(kind, this.x + Math.cos(a) * 70, this.y + Math.sin(a) * 50);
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

  // The Giant Slime hops at you, splats slime all around, spits slime and calls slimes.
  updateGiantSlime(dt, run, ux, uy, speed) {
    this.attackCd -= dt;
    if (this.attackCd <= 0) {
      const level = this.level;
      this.attackCd = 3 - level * 0.3;
      const move = ['splat', 'spit', 'summon'][this.attackNum++ % 3];
      const base = Math.atan2(uy, ux);
      if (move === 'splat') {
        const n = 14 + level * 2;
        const off = Math.random() * Math.PI;
        for (let i = 0; i < n; i++) this.shoot(run, 'slimeball', off + (i / n) * Math.PI * 2, 210, SLIME_BALL_DAMAGE * this.dmg, { r: 8 });
        run.shake = 8;
        Sound.play('splat');
      } else if (move === 'spit') {
        for (let i = 0; i < 5 + level; i++) this.shoot(run, 'slimeball', base + (i / (4 + level) - 0.5) * 0.9, 280, SLIME_BALL_DAMAGE * this.dmg, { r: 8 });
        Sound.play('splat');
      } else {
        const n = 2 + level;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          run.spawnEnemy('slime', this.x + Math.cos(a) * 80, this.y + Math.sin(a) * 50);
        }
        Sound.play('boss');
      }
    }
    const hop = Math.max(0, Math.sin(this.t * 3));
    return { vx: ux * speed * hop * 2, vy: uy * speed * hop * 2 };
  }

  // The Giant Lava Skeleton keeps away and shoots lava arrows that follow you.
  updateGiantLavaSkel(dt, run, d, ux, uy, speed) {
    const v = this.keepAway(dt, d, ux, uy, speed, 320, 200);
    this.attackCd -= dt;
    if (this.attackCd <= 0) {
      const level = this.level;
      this.attackCd = 2.8 - level * 0.25;
      const move = ['arrows', 'ring', 'summon'][this.attackNum++ % 3];
      const base = Math.atan2(uy, ux);
      if (move === 'arrows') {
        const n = 4 + level;
        for (let i = 0; i < n; i++) this.shoot(run, 'lavaarrow', base + (i / (n - 1) - 0.5) * 1.6, 240 * run.diff.speed, BONE_DAMAGE * this.dmg, { r: 6, life: 3.2, homing: LAVA_ARROW_TURN });
        Sound.play('bow');
      } else if (move === 'ring') {
        const n = 14 + level * 2;
        for (let i = 0; i < n; i++) this.shoot(run, 'lavaball', base + (i / n) * Math.PI * 2, 220, FIRE_DAMAGE * this.dmg, { r: 7 });
        run.shake = 5;
        Sound.play('burst');
      } else {
        const n = 2 + level;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          run.spawnEnemy('lavaskeleton', this.x + Math.cos(a) * 70, this.y + Math.sin(a) * 50);
        }
        Sound.play('boss');
      }
    }
    return v;
  }

  // The Giant Lava Zombie leaves big lava holes everywhere, charges, and calls lava zombies.
  updateGiantLavaZombie(dt, run, ux, uy, speed) {
    this.dropLava(dt, run, 0.55, 30, 30);
    const c = this.updateCharge(dt, run, ux, uy, 360);
    if (c) return c;
    this.attackCd -= dt;
    if (this.attackCd <= 0) {
      const level = this.level;
      this.attackCd = 3.2 - level * 0.3;
      const move = ['burst', 'charge', 'summon'][this.attackNum++ % 3];
      if (move === 'burst') {
        const n = 12 + level * 2;
        const off = Math.random() * Math.PI;
        for (let i = 0; i < n; i++) this.shoot(run, 'lavaball', off + (i / n) * Math.PI * 2, 200, FIRE_DAMAGE * this.dmg, { r: 7 });
        run.shake = 6;
        Sound.play('burst');
      } else if (move === 'charge') {
        this.windup = 0.7;
      } else {
        const n = 2 + level;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          run.spawnEnemy('lavazombie', this.x + Math.cos(a) * 80, this.y + Math.sin(a) * 50);
        }
        Sound.play('boss');
      }
    }
    return { vx: ux * speed, vy: uy * speed };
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
          run.spawnEnemy(i % 2 ? 'blaze' : 'lavazombie', this.x + Math.cos(a) * 90, this.y + Math.sin(a) * 60);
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
    if (t === 'lavazombie') return Art.lavaZombie(this.flip, flash, Math.floor(this.t * 4) % 2);
    if (t === 'icezombie') return Art.iceZombie(this.flip, flash, Math.floor(this.t * 4) % 2);
    if (t === 'lavaskeleton') return Art.lavaSkeleton(this.flip, flash);
    if (t === 'dirtzombie') return Art.dirtZombie(this.flip, flash, Math.floor(this.t * 4) % 2);
    if (t === 'giantslime') return Art.slime(this.flip, flash, 9);
    if (t === 'giantlavaskel') return Art.lavaSkeleton(this.flip, flash, 6);
    if (t === 'giantlavazombie') return Art.lavaZombie(this.flip, flash, Math.floor(this.t * 3) % 2, 6);
    if (t === 'healer') return Art.healer(this.flip, flash);
    if (t === 'blaze') return Art.blaze(this.flip, flash);
    if (t === 'skelboss') return Art.skelboss(this.look, this.flip, flash);
    if (t === 'dragon') return Art.dragon(this.flip, flash, Math.floor(this.t * 5) % 2);
    return Art.boss(this.look, this.flip, flash);
  }

  draw(g) {
    if (this.under > 0) {
      // Under the ground: just a moving pile of dirt.
      const x = Math.round(this.x), y = Math.round(this.y + 10);
      const w = Math.round(Math.sin(this.t * 14) * 2);
      g.fillStyle = '#1d1b26';
      g.fillRect(x - 17, y - 8, 34, 14);
      g.fillStyle = '#6b4a2a';
      g.fillRect(x - 15, y - 6 + w, 30, 10);
      g.fillStyle = '#b08350';
      g.fillRect(x - 8, y - 9 + w, 16, 6);
      return;
    }
    const img = this.sprite(this.flash > 0);
    let sway;
    if (this.type === 'zombie' || this.type === 'lavazombie' || this.type === 'icezombie' || this.type === 'dirtzombie' || this.type === 'giantlavazombie') sway = Math.round(Math.sin(this.t * 6) * 2);
    else if (this.type === 'slime' || this.type === 'minislime') sway = Math.round(-Math.max(0, Math.sin(this.t * 5)) * 8);
    else if (this.type === 'giantslime') sway = Math.round(-Math.max(0, Math.sin(this.t * 3)) * 18);
    else if (this.type === 'dragon') sway = Math.round(-30 + Math.sin(this.t * 3) * 6);
    else if (this.type === 'blaze') sway = Math.round(-18 + Math.sin(this.t * 3) * 4);
    else if (this.type === 'healer') sway = Math.round(-6 + Math.sin(this.t * 2) * 3);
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
    } else if (this.poison > 0) {
      g.fillStyle = 'rgba(92, 230, 92, 0.3)';
      g.fillRect(left, top, img.width, img.height);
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
