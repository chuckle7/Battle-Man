// Game loop, screens (title, play, pause, shop, over, how to play), the run, and the HUD.
const STEP = 1 / 60; // fixed timestep, so the game runs at the same speed on every computer
const FONT = '"Press Start 2P", ui-monospace, monospace';
const HEART_HEAL = 10;
const RUNE_DROP = 0.004; // chance a regular enemy drops a rune you don't have yet
// Stars show up around the city. Rarer colors are worth more. chance adds up to 1.
const STARS = [
  { color: '#ffe14a', points: 100, chance: 0.48 },
  { color: '#ff7fd0', points: 500, chance: 0.25 },
  { color: '#5ce65c', points: 1000, chance: 0.15 },
  { color: '#ff3b3b', points: 5000, chance: 0.07 },
  { color: '#ff8a1f', points: 10000, chance: 0.03 },
  { color: '#2a2633', points: 50000, chance: 0.015 },
  { color: '#8a5a2b', points: 100000, chance: 0.005 },
];
const GOLD_BAR = { min: 1, max: 100 }; // coins in a gold bar
// Level-up rewards. Each level up offers 3 of these at random.
const LEVEL_REWARDS = ['health', 'attack', 'free', 'booster'];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// ---------- Drawing helpers ----------

function drawText(g, str, x, y, size = 12, color = '#ffffff', align = 'left') {
  g.font = `${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'top';
  const o = Math.max(2, Math.round(size / 6));
  g.fillStyle = '#1d1b26';
  g.fillText(str, x + o, y + o);
  g.fillText(str, x - 1, y - 1);
  g.fillStyle = color;
  g.fillText(str, x, y);
}

function drawPanel(g, x, y, w, h) {
  g.fillStyle = 'rgba(29, 27, 54, 0.78)';
  g.fillRect(x, y, w, h);
  g.strokeStyle = '#1d1b26';
  g.lineWidth = 3;
  g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
}

// A dark pie that shrinks as something recharges. p is 0..1 of the wait left.
function drawCooldown(g, x, y, size, p) {
  if (p <= 0) return;
  g.fillStyle = 'rgba(18, 15, 31, 0.7)';
  g.save();
  g.beginPath();
  g.rect(x, y, size, size);
  g.clip();
  g.beginPath();
  g.moveTo(x + size / 2, y + size / 2);
  g.arc(x + size / 2, y + size / 2, size * 0.72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
  g.closePath();
  g.fill();
  g.restore();
}

// ---------- One play-through ----------

class Run {
  constructor(skin, diffId) {
    this.diff = DIFFICULTY[diffId];
    this.player = new Player(skin);
    this.runes = new Runes();
    this.pets = []; // the pets in battle (up to MAX_PETS)
    this.petsOwned = {}; // every pet bought: type -> Pet
    this.hazards = []; // lava puddles
    this.skyLava = []; // lava balls shot into the sky by lava holes
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.texts = [];
    this.bolts = []; // lightning from the wand and the hawk
    this.scoring = new Scoring();
    this.waves = new Waves(this.diff);
    // The city keeps the same look for the whole game.
    this.scene = Game.titleScene;
    this.smoke = new Art.Smoke(this.scene);
    this.shake = 0;
    this.bannerInfo = null;
    this.dying = null;
    this.shieldTimer = 10;
    this.starTimer = 5;
    this.goldTimer = 15;
  }

  text(x, y, str, color = '#ffffff', size = 10) {
    this.texts.push({ x, y, str, color, size, life: 1.1 });
  }

  banner(big, small = '') {
    this.bannerInfo = { big, small, life: 2.2 };
  }

  burst(x, y, colors, n = 10, speed = 120, size = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20,
        life: 0.4 + Math.random() * 0.4, size, color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  poof(x, y, big = false) {
    this.burst(x, y, ['#ffffff', '#e4e4f0', '#b7b7c9'], big ? 40 : 12, big ? 240 : 130, big ? 10 : 6);
  }

  addPet(type) {
    this.petsOwned[type] = new Pet(type, 0, this.player);
    this.equipPet(type);
  }

  // Every pet you buy joins the team (up to MAX_PETS, which is all of them).
  equipPet(type) {
    const pet = this.petsOwned[type];
    if (!pet || this.pets.includes(pet)) return;
    if (this.pets.length >= MAX_PETS) this.pets.shift();
    pet.x = this.player.x - 30;
    pet.y = this.player.y + 20;
    this.pets.push(pet);
    this.pets.forEach((p, i) => { p.slot = i; });
  }

  // Regular enemies get tougher every wave; bosses get tougher every boss wave.
  spawnEnemy(type, x, y, bossIndex = 0) {
    const w = this.waves;
    const mods = ENEMY_TYPES[type].boss
      ? { speed: this.diff.speed, hp: 1 + bossIndex * 0.35, dmg: this.diff.dmg * (1 + bossIndex * 0.15), coins: 1 + bossIndex * 0.1 }
      : { speed: w.speedMult(), hp: w.hpMult(), dmg: w.dmgMult(), coins: w.coinMult() };
    const e = new Enemy(type, x, y, mods, bossIndex);
    this.enemies.push(e);
    this.burst(e.x, e.y, this.scene.palette.rubble, 6, 60, 5);
    return e;
  }

  spawnAtEdge(type) {
    const p = this.player;
    let x = 0, y = 0;
    for (let tries = 0; tries < 8; tries++) {
      const side = Math.floor(Math.random() * 4);
      x = side === 0 ? WORLD.x0 : side === 1 ? WORLD.x1 : WORLD.x0 + Math.random() * (WORLD.x1 - WORLD.x0);
      y = side === 2 ? WORLD.y0 : side === 3 ? WORLD.y1 : WORLD.y0 + Math.random() * (WORLD.y1 - WORLD.y0);
      if (Math.hypot(x - p.x, y - p.y) > 240) break;
    }
    this.spawnEnemy(type, x, y);
  }

  // quiet is for damage over time (poison, light): no hit sound or sparks.
  damageEnemy(e, dmg, dx, dy, knockMult = 1, quiet = false) {
    if (e.dead || e.under > 0) return; // dirt zombies under the ground can't be hit
    e.hp -= dmg;
    e.flash = 0.1;
    const knock = (e.type === 'dragon' ? 0 : e.boss ? 50 : 240) * knockMult;
    e.kx += dx * knock;
    e.ky += dy * knock;
    if (!quiet) {
      this.burst(e.x, e.y, ['#ffffff', '#ffe14a'], 4, 90, 4);
      Sound.play('hit');
    }
    if (e.hp <= 0) this.killEnemy(e);
  }

  // Bombs and meteors hurt every enemy close to where they land.
  explode(x, y, radius, dmg) {
    this.burst(x, y, ['#ff7a1a', '#ffe14a', '#1d1b26', '#ffffff'], 26, 260, 8);
    this.shake = Math.max(this.shake, 7);
    Sound.play('boom');
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
      if (d > radius + e.r) continue;
      this.damageEnemy(e, dmg, d ? dx / d : 0, d ? dy / d : 0);
    }
  }

  // Lightning jumps from enemy to enemy, hitting up to n of them. fx, fy aim the first jump.
  zap(x, y, n, dmg, range, fx = 0, fy = 0) {
    const hit = [];
    const pts = [{ x, y }];
    let cx = x, cy = y, reach = range;
    for (let i = 0; i < n; i++) {
      let best = null, bestD = reach;
      for (const e of this.enemies) {
        if (e.dead || hit.includes(e)) continue;
        const dx = e.x - cx, dy = e.y - cy;
        let d = Math.hypot(dx, dy);
        if (i === 0 && (fx || fy) && dx * fx + dy * fy < 0) d *= 2; // prefer enemies in front
        if (d < bestD) { best = e; bestD = d; }
      }
      if (!best) break;
      hit.push(best);
      pts.push({ x: best.x, y: best.y });
      cx = best.x;
      cy = best.y;
      reach = 180;
    }
    if (pts.length === 1) pts.push({ x: x + fx * 70, y: y + fy * 70 });
    this.bolts.push({ pts, life: 0.16 });
    for (const e of hit) {
      this.burst(e.x, e.y, ['#ffe14a', '#ffffff'], 4, 80, 4);
      this.damageEnemy(e, dmg, 0, 0, 0.2);
    }
  }

  killEnemy(e) {
    e.dead = true;
    const boss = e.boss;
    this.poof(e.x, e.y, boss);
    this.scoring.addKill(e.points, e.x, e.y - 24, this);
    this.player.coins += e.coins;
    this.text(e.x, e.y - 6, `+${e.coins}c`, '#ffd23f', 8);
    this.player.gainXp(boss ? 15 : Math.max(1, Math.round(e.points / 100)), this);
    if (e.type === 'slime') {
      // Big slimes split into two little ones.
      for (const s of [-1, 1]) {
        const m = this.spawnEnemy('minislime', e.x + s * 14, e.y);
        m.kx = s * 160;
      }
    }
    if (!boss) {
      Sound.play('kill');
      this.rollDrop(e.x, e.y);
      return;
    }
    Sound.play('bossDown');
    this.shake = 16;
    this.dropRune(e.x, e.y + 30, true);
    const extra = e.type === 'dragon' ? 3 : 1;
    for (let i = 0; i < extra; i++) {
      this.addPickup('heart', e.x + 30 + i * 24, e.y - i * 16);
      this.addPickup('shield', e.x - 30 - i * 24, e.y - i * 16);
    }
    // Beating the last boss ends the fight: helpers vanish.
    if (this.waves.bosses.every(b => b.dead)) {
      for (const m of this.enemies) {
        if (!m.dead) { m.dead = true; this.poof(m.x, m.y); }
      }
      this.projectiles = this.projectiles.filter(p => p.owner === 'player');
    }
  }

  // Bosses always drop a rune you don't have yet; once you have them all they give coins.
  dropRune(x, y, fromBoss) {
    const missing = this.runes.missing().filter(r => !this.pickups.some(p => p.kind === 'rune' && p.rune === r.id));
    if (missing.length) {
      const r = missing[Math.floor(Math.random() * missing.length)];
      this.addPickup('rune', x, y, { rune: r.id, life: 30 });
    } else if (fromBoss) {
      this.player.coins += 150;
      this.text(x, y, 'ALL RUNES! +150c', '#ffd23f', 10);
    }
  }

  rollDrop(x, y) {
    const r = Math.random();
    const { heart, shield } = this.diff;
    if (r < heart) this.addPickup('heart', x, y);
    else if (r < heart + shield) this.addPickup('shield', x, y);
    else if (r < heart + shield + RUNE_DROP) this.dropRune(x, y, false);
  }

  addPickup(kind, x, y, extra = {}) {
    this.pickups.push({
      kind, x: Math.max(WORLD.x0, Math.min(WORLD.x1, x)), y: Math.max(WORLD.y0, Math.min(WORLD.y1, y)),
      life: 14, t: Math.random() * 6, ...extra,
    });
  }

  spawnCityItem(kind, extra = {}) {
    const p = this.player;
    let x = 0, y = 0;
    for (let tries = 0; tries < 10; tries++) {
      x = WORLD.x0 + 40 + Math.random() * (WORLD.x1 - WORLD.x0 - 80);
      y = WORLD.y0 + 20 + Math.random() * (WORLD.y1 - WORLD.y0 - 60);
      if (Math.hypot(x - p.x, y - p.y) > 140) break;
    }
    this.addPickup(kind, x, y, extra);
    this.burst(x, y, ['#ffe14a', '#ffffff'], 10, 80, 4);
  }

  waveCleared(n) {
    const bonus = this.scoring.waveCleared();
    const coins = 20 + n * 2;
    this.player.coins += coins;
    this.banner(`WAVE ${n} CLEAR! +${coins}c`, bonus ? `NO-HIT BONUS +${NO_HIT_BONUS}` : 'PRESS ENTER FOR THE SHOP');
    Sound.play(bonus ? 'bonus' : 'clear');
  }

  get shopOpen() { return this.dying === null; }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 30);
    this.smoke.update(dt);
    this.updateEffects(dt);

    if (this.dying !== null) {
      this.dying -= dt;
      if (this.dying <= 0) Game.gameOver();
      return;
    }

    if (Input.wasPressed('Enter') || Input.wasPressed('NumpadEnter')) { Game.openShop(); return; }

    this.player.update(dt, this);
    this.runes.update(dt, this);
    for (const pet of this.pets) pet.update(dt, this);
    this.waves.update(dt, this);
    for (const e of this.enemies) if (!e.dead) e.update(dt, this);
    this.separateEnemies();
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.enemies = this.enemies.filter(e => !e.dead);

    // Shields show up around the city now and then.
    this.shieldTimer -= dt;
    if (this.shieldTimer <= 0) {
      this.shieldTimer = 12 + Math.random() * 8;
      if (this.pickups.filter(p => p.kind === 'shield').length < 2) this.spawnCityItem('shield');
    }
    // Stars and gold bars show up at random spots.
    this.starTimer -= dt;
    if (this.starTimer <= 0) {
      this.starTimer = 6 + Math.random() * 6;
      if (this.pickups.filter(p => p.kind === 'star').length < 3) this.spawnCityItem('star', { star: pickStar() });
    }
    this.goldTimer -= dt;
    if (this.goldTimer <= 0) {
      this.goldTimer = 14 + Math.random() * 12;
      if (!this.pickups.some(p => p.kind === 'gold')) this.spawnCityItem('gold');
    }
    this.updateHazards(dt);

    if (this.player.health <= 0) {
      this.dying = 1.5;
      this.poof(this.player.x, this.player.y, true);
      Sound.play('over');
    } else if (this.player.pendingLevels > 0) {
      Game.openLevelUp();
    }
  }

  // Lava puddles left by lava zombies burn you if you step in them.
  // Some of them shoot a lava ball into the sky that comes down near you.
  updateHazards(dt) {
    const p = this.player;
    for (const h of this.hazards) {
      h.life -= dt;
      if (Math.hypot(p.x - h.x, (p.y + 10 - h.y) * 1.6) < h.r + p.r * 0.6) p.hurt(h.dmg, this);
      if (h.spit !== null && h.spit !== undefined) {
        h.spit -= dt;
        if (h.spit <= 0) {
          h.spit = null;
          const clamp = v => Math.max(-SKY_LAVA.reach, Math.min(SKY_LAVA.reach, v));
          const tx = h.x + clamp(p.x - h.x) + (Math.random() - 0.5) * 60;
          const ty = h.y + clamp(p.y + 10 - h.y) + (Math.random() - 0.5) * 40;
          this.skyLava.push({ sx: h.x, sy: h.y, tx: Math.max(WORLD.x0, Math.min(WORLD.x1, tx)), ty: Math.max(WORLD.y0, Math.min(WORLD.y1 + 10, ty)), t: 0 });
          this.burst(h.x, h.y, ['#ff7a1a', '#ffe14a'], 6, 120, 4);
          Sound.play('fire');
        }
      }
    }
    this.hazards = this.hazards.filter(h => h.life > 0);
    for (const b of this.skyLava) {
      b.t += dt;
      if (b.t < SKY_LAVA.fly) continue;
      this.burst(b.tx, b.ty, ['#ff7a1a', '#ffe14a', '#c8452a'], 14, 160, 5);
      Sound.play('boom');
      if (Math.hypot(p.x - b.tx, (p.y + 10 - b.ty) * 1.4) < SKY_LAVA.r + p.r) p.hurt(SKY_LAVA.dmg, this);
    }
    this.skyLava = this.skyLava.filter(b => b.t < SKY_LAVA.fly);
  }

  drawSkyLava(g) {
    for (const b of this.skyLava) {
      const f = b.t / SKY_LAVA.fly;
      // A growing warning shadow where it will land.
      g.globalAlpha = 0.25 + f * 0.35;
      g.fillStyle = '#8a2a1a';
      g.beginPath();
      g.ellipse(b.tx, b.ty, SKY_LAVA.r * (0.4 + f * 0.6), SKY_LAVA.r * 0.45 * (0.4 + f * 0.6), 0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
      const x = Math.round(b.sx + (b.tx - b.sx) * f);
      const y = Math.round(b.sy + (b.ty - b.sy) * f - Math.sin(f * Math.PI) * 220);
      g.fillStyle = '#1d1b26';
      g.fillRect(x - 9, y - 9, 18, 18);
      g.fillStyle = '#c8452a';
      g.fillRect(x - 7, y - 7, 14, 14);
      g.fillStyle = '#ffe14a';
      g.fillRect(x - 3, y - 3, 6, 6);
    }
  }

  updateEffects(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 200 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const t of this.texts) {
      t.y -= 30 * dt;
      t.life -= dt;
    }
    this.texts = this.texts.filter(t => t.life > 0);
    for (const b of this.bolts) b.life -= dt;
    this.bolts = this.bolts.filter(b => b.life > 0);
    if (this.bannerInfo) {
      this.bannerInfo.life -= dt;
      if (this.bannerInfo.life <= 0) this.bannerInfo = null;
    }
  }

  separateEnemies() {
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) {
      for (let j = i + 1; j < es.length; j++) {
        const a = es[i], b = es[j];
        if (a.dead || b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = a.r + b.r - 4;
        if (d >= min || d < 0.01) continue;
        const push = (min - d) / 2, nx = dx / d, ny = dy / d;
        const wa = a.boss ? 0 : b.boss ? 2 : 1;
        const wb = 2 - wa;
        a.x -= nx * push * wa;
        a.y -= ny * push * wa;
        b.x += nx * push * wb;
        b.y += ny * push * wb;
      }
    }
  }

  updateProjectiles(dt) {
    const pl = this.player;
    for (const p of this.projectiles) {
      const mine = p.owner === 'player';
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.x < -20 || p.x > WORLD.W + 20 || p.y < WORLD.GROUND_Y - 20 || p.y > WORLD.H + 20) p.life = 0;
      if (p.kind === 'bomb') {
        // Bombs blow up when they land or touch an enemy.
        const hit = this.enemies.some(e => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r);
        if (hit || p.life <= 0) {
          p.life = 0;
          this.explode(p.x, p.y, p.blast, p.dmg);
        }
        continue;
      }
      if (p.life <= 0) continue;
      // Lava arrows turn toward you as they fly.
      if (p.homing) {
        const sp = Math.hypot(p.vx, p.vy);
        const cur = Math.atan2(p.vy, p.vx);
        let diff = Math.atan2(pl.y - p.y, pl.x - p.x) - cur;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const turn = Math.max(-p.homing * dt, Math.min(p.homing * dt, diff));
        p.vx = Math.cos(cur + turn) * sp;
        p.vy = Math.sin(cur + turn) * sp;
        if (Math.random() < 0.5) this.particles.push({ x: p.x, y: p.y, vx: 0, vy: -30, life: 0.2, size: 3, color: Math.random() < 0.5 ? '#ffe14a' : '#ff7a1a' });
      }
      if (mine) {
        if (p.spin !== undefined) p.spin += dt * 10;
        for (const e of this.enemies) {
          if (e.dead || Math.hypot(e.x - p.x, e.y - p.y) > e.r + p.r) continue;
          // Boulders and gusts go through enemies, hitting each one once.
          if (p.pierce) {
            if (p.hit.has(e)) continue;
            p.hit.add(e);
          }
          const sp = Math.hypot(p.vx, p.vy) || 1;
          if (p.slow) e.slow = 2.5;
          if (p.poison) {
            e.poison = p.poison;
            e.poisonDps = p.dmg;
          }
          this.damageEnemy(e, p.dmg, p.vx / sp, p.vy / sp, p.knock || 1);
          if (!p.pierce) {
            p.life = 0;
            break;
          }
        }
        if (TRAILS[p.kind] && Math.random() < 0.6) {
          const t = TRAILS[p.kind];
          const c = t[Math.floor(Math.random() * t.length)];
          this.particles.push({ x: p.x, y: p.y, vx: 0, vy: -30, life: 0.25, size: 4, color: c });
        }
      } else if (Math.hypot(pl.x - p.x, pl.y - p.y) < pl.r + p.r && pl.hurt(p.dmg, this)) {
        p.life = 0;
        if (p.chill) pl.chill = p.chill;
      }
    }
    this.projectiles = this.projectiles.filter(p => p.life > 0);
  }

  updatePickups(dt) {
    const pl = this.player;
    for (const it of this.pickups) {
      it.life -= dt;
      it.t += dt;
      if (Math.hypot(pl.x - it.x, pl.y - it.y) > pl.r + 18) continue;
      if (it.kind === 'heart' && pl.health < pl.maxHealth) {
        pl.heal(HEART_HEAL);
        this.text(it.x, it.y - 20, `+${HEART_HEAL} HP`, '#ff8fb0', 10);
        Sound.play('heal');
        it.life = 0;
      } else if (it.kind === 'shield') {
        pl.shields++;
        this.text(it.x, it.y - 20, 'SHIELD +1', '#7fd0ff', 10);
        Sound.play('pickup');
        it.life = 0;
      } else if (it.kind === 'star') {
        this.scoring.addPoints(it.star.points);
        this.text(it.x, it.y - 20, `+${it.star.points} POINTS`, it.star.color, it.star.points >= 5000 ? 14 : 10);
        this.burst(it.x, it.y, [it.star.color, '#ffffff'], 14, 140, 5);
        Sound.play('bonus');
        it.life = 0;
      } else if (it.kind === 'gold') {
        const c = GOLD_BAR.min + Math.floor(Math.random() * (GOLD_BAR.max - GOLD_BAR.min + 1));
        pl.coins += c;
        this.text(it.x, it.y - 20, `GOLD BAR +${c}c`, '#ffd23f', 10);
        this.burst(it.x, it.y, ['#ffd23f', '#ffffff', '#e0902f'], 12, 120, 5);
        Sound.play('buy');
        it.life = 0;
      } else if (it.kind === 'rune' && !this.runes.has(it.rune)) {
        const info = RUNES.find(r => r.id === it.rune);
        this.runes.give(it.rune);
        this.banner(`RUNE: ${info.name.toUpperCase()}`, `PRESS ${info.key} TO USE IT`);
        Sound.play('rune');
        it.life = 0;
      }
    }
    this.pickups = this.pickups.filter(it => it.life > 0);
  }

  // ---------- Drawing ----------

  draw(g) {
    g.save();
    if (this.shake > 0) g.translate(Math.round((Math.random() - 0.5) * this.shake), Math.round((Math.random() - 0.5) * this.shake));
    g.drawImage(this.scene.canvas, 0, 0);
    this.smoke.draw(g);

    for (const h of this.hazards) this.drawHazard(g, h);
    for (const it of this.pickups) this.drawPickup(g, it);

    const actors = this.enemies.filter(e => !e.dead).concat(this.pets);
    if (this.dying === null) actors.push(this.player);
    actors.sort((a, b) => a.y - b.y);
    g.fillStyle = 'rgba(20, 15, 30, 0.25)';
    for (const a of actors) {
      const r = a.r || 12;
      const w = r * 2.2;
      g.fillRect(Math.round(a.x - w / 2), Math.round(a.y + (a.shadowY || 12)), Math.round(w), 6);
    }
    for (const a of actors) a.draw(g, this);

    for (const p of this.projectiles) this.drawProjectile(g, p);
    this.drawSkyLava(g);
    this.drawBolts(g);
    this.runes.draw(g, this);
    for (const p of this.particles) {
      g.fillStyle = p.color;
      g.globalAlpha = Math.min(1, p.life * 3);
      g.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
    }
    g.globalAlpha = 1;
    for (const t of this.texts) {
      g.globalAlpha = Math.min(1, t.life * 2);
      drawText(g, t.str, Math.round(t.x), Math.round(t.y), t.size, t.color, 'center');
    }
    g.globalAlpha = 1;
    g.restore();

    this.drawHUD(g);
    this.drawBanner(g);
  }

  drawHazard(g, h) {
    const fade = Math.min(1, h.life * 1.5);
    const r = Math.round(h.r * (0.8 + Math.min(1, (LAVA.life - h.life) * 4) * 0.2));
    g.globalAlpha = 0.85 * fade;
    g.fillStyle = '#8a2a1a';
    g.beginPath();
    g.ellipse(h.x, h.y, r + 3, r * 0.55 + 2, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = Math.floor(h.life * 4) % 2 ? '#ff7a1a' : '#ff9a3a';
    g.beginPath();
    g.ellipse(h.x, h.y, r, r * 0.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffe14a';
    g.fillRect(Math.round(h.x - r / 3), Math.round(h.y - 2), 5, 3);
    g.globalAlpha = 1;
  }

  drawPickup(g, it) {
    if (it.life < 3 && Math.floor(it.life * 8) % 2 === 0) return;
    let img;
    let useful = true;
    if (it.kind === 'heart') {
      img = Art.heart(4);
      useful = this.player.health < this.player.maxHealth;
    } else if (it.kind === 'shield') {
      img = Art.armor(4);
    } else if (it.kind === 'star') {
      img = Art.item('star', 4, it.star.color);
      if (Math.random() < 0.25) this.particles.push({ x: it.x + (Math.random() - 0.5) * 26, y: it.y - 4, vx: 0, vy: -30, life: 0.35, size: 3, color: it.star.color });
    } else if (it.kind === 'gold') {
      img = Art.item('goldbar', 4);
      if (Math.random() < 0.15) this.particles.push({ x: it.x + (Math.random() - 0.5) * 24, y: it.y - 6, vx: 0, vy: -20, life: 0.3, size: 3, color: '#ffffff' });
    } else {
      const info = RUNES.find(r => r.id === it.rune);
      img = Art.item('rune', 4, info.stone, info.color);
      if (Math.random() < 0.3) this.particles.push({ x: it.x + (Math.random() - 0.5) * 24, y: it.y, vx: 0, vy: -40, life: 0.4, size: 4, color: info.color });
    }
    const bob = Math.round(Math.sin(it.t * 4) * 3);
    g.globalAlpha = useful ? 1 : 0.4;
    g.fillStyle = 'rgba(255, 255, 255, 0.35)';
    g.beginPath();
    g.ellipse(it.x, it.y + 14, 16, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.drawImage(img, Math.round(it.x - img.width / 2), Math.round(it.y - img.height / 2 + bob - 4));
    g.globalAlpha = 1;
  }

  drawBolts(g) {
    for (const b of this.bolts) {
      for (const [color, width] of [['#ffe14a', 6], ['#ffffff', 2]]) {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(b.pts[0].x, b.pts[0].y);
        for (let i = 1; i < b.pts.length; i++) {
          const a = b.pts[i - 1], c = b.pts[i];
          // Jagged zigzag between each pair of points.
          for (let k = 1; k <= 4; k++) {
            const f = k / 4;
            const j = k < 4 ? (Math.random() - 0.5) * 18 : 0;
            g.lineTo(a.x + (c.x - a.x) * f + j, a.y + (c.y - a.y) * f + j);
          }
        }
        g.stroke();
      }
    }
  }

  drawProjectile(g, p) {
    const x = Math.round(p.x), y = Math.round(p.y);
    if (p.kind === 'fire' || p.kind === 'dragonfire' || p.kind === 'lavaball' || p.kind === 'blazefire') {
      const look = { fire: ['#ff7a1a', '#ffe14a', 6], dragonfire: ['#c03bff', '#ff8cf0', 9], lavaball: ['#c8452a', '#ff9a3a', 7], blazefire: ['#ffb02e', '#ffffff', 6] }[p.kind];
      const h = look[2];
      g.fillStyle = '#1d1b26';
      if (p.owner === 'enemy') g.fillRect(x - h - 2, y - h - 2, h * 2 + 4, h * 2 + 4);
      g.fillStyle = look[0];
      g.fillRect(x - h, y - h, h * 2, h * 2);
      g.fillStyle = look[1];
      g.fillRect(x - 3, y - 3, 6, 6);
    } else if (p.kind === 'poison') {
      g.fillStyle = '#1d1b26';
      g.fillRect(x - 7, y - 7, 14, 14);
      g.fillStyle = '#5ce65c';
      g.fillRect(x - 5, y - 5, 10, 10);
      g.fillStyle = '#9b3fe8';
      g.fillRect(x - 2, y - 2, 4, 4);
    } else if (p.kind === 'boulder') {
      // A rolling boulder: the light corner turns as it rolls.
      g.fillStyle = '#1d1b26';
      g.fillRect(x - 13, y - 13, 26, 26);
      g.fillStyle = '#8e8378';
      g.fillRect(x - 11, y - 11, 22, 22);
      const q = Math.floor(p.spin) % 4;
      g.fillStyle = '#c49a6c';
      g.fillRect(x - 11 + (q === 1 || q === 2 ? 11 : 0), y - 11 + (q >= 2 ? 11 : 0), 11, 11);
      g.fillStyle = '#5e564e';
      g.fillRect(x - 3, y - 3, 6, 6);
    } else if (p.kind === 'gust') {
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(p.vy, p.vx));
      g.globalAlpha = 0.85;
      g.fillStyle = '#e8f6ff';
      g.fillRect(-14, -16, 6, 32);
      g.fillStyle = '#7fe8d8';
      g.fillRect(-6, -12, 6, 24);
      g.fillStyle = '#ffffff';
      g.fillRect(2, -7, 6, 14);
      g.globalAlpha = 1;
      g.restore();
    } else if (p.kind === 'ice') {
      g.fillStyle = '#1d1b26';
      g.fillRect(x - 8, y - 3, 16, 6);
      g.fillRect(x - 3, y - 8, 6, 16);
      g.fillStyle = '#bfefff';
      g.fillRect(x - 6, y - 1, 12, 2);
      g.fillRect(x - 1, y - 6, 2, 12);
      g.fillStyle = '#ffffff';
      g.fillRect(x - 2, y - 2, 4, 4);
    } else if (p.kind === 'water') {
      g.fillStyle = '#1f5f9a';
      g.fillRect(x - 9, y - 9, 18, 18);
      g.fillStyle = '#5cb8ff';
      g.fillRect(x - 7, y - 7, 14, 14);
      g.fillStyle = '#e8f6ff';
      g.fillRect(x - 5, y - 5, 4, 4);
    } else if (p.kind === 'bone') {
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(p.vy, p.vx));
      g.fillStyle = '#1d1b26';
      g.fillRect(-9, -4, 18, 8);
      g.fillStyle = '#f4f1e6';
      g.fillRect(-7, -2, 14, 4);
      g.fillRect(-8, -3, 3, 6);
      g.fillRect(5, -3, 3, 6);
      g.restore();
    } else if (p.kind === 'snow') {
      g.fillStyle = '#1d1b26';
      g.fillRect(x - 7, y - 7, 14, 14);
      g.fillStyle = '#e8f6ff';
      g.fillRect(x - 5, y - 5, 10, 10);
      g.fillStyle = '#7ff7ff';
      g.fillRect(x - 1, y - 1, 4, 4);
    } else if (p.kind === 'bomb') {
      const img = Weapons.icon(Weapons.byId('bombs'), 0, 3);
      // The bomb arcs up while it flies.
      const lift = Math.round(Math.sin(Math.min(1, p.life / 0.68) * Math.PI) * 26);
      g.drawImage(img, x - img.width / 2, y - img.height / 2 - lift);
    } else if (p.kind === 'slimeball' || p.kind === 'dirt') {
      const slime = p.kind === 'slimeball';
      const h = slime ? 8 : 6;
      g.fillStyle = '#1d1b26';
      g.fillRect(x - h - 2, y - h - 2, h * 2 + 4, h * 2 + 4);
      g.fillStyle = slime ? '#7be36b' : '#8a5a2b';
      g.fillRect(x - h, y - h, h * 2, h * 2);
      g.fillStyle = slime ? '#e8ffe0' : '#b08350';
      g.fillRect(x - h + 2, y - h + 2, 4, 4);
    } else if (p.kind === 'bullet') {
      g.fillStyle = '#1d1b26';
      g.fillRect(x - 4, y - 4, 8, 8);
      g.fillStyle = '#ffe14a';
      g.fillRect(x - 2, y - 2, 4, 4);
    } else if (p.kind === 'rock') {
      g.fillStyle = '#1d1b26';
      g.fillRect(x - 8, y - 8, 16, 16);
      g.fillStyle = this.scene.palette.rubble[1];
      g.fillRect(x - 6, y - 6, 12, 12);
      g.fillStyle = this.scene.palette.rubble[0];
      g.fillRect(x - 6, y - 6, 6, 6);
    } else {
      const mine = p.owner === 'player';
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(p.vy, p.vx));
      const ice = p.kind === 'icearrow';
      const lava = p.kind === 'lavaarrow';
      const bolt = p.kind === 'xbolt';
      if (bolt) g.scale(1.3, 1.3);
      g.fillStyle = bolt ? '#4a3426' : mine ? '#8a5a2b' : ice ? '#7fb2e6' : lava ? '#c8452a' : '#d9d6c8';
      g.fillRect(-10, -1.5, 18, 3);
      g.fillStyle = mine ? '#c4ccd4' : ice ? '#bfefff' : lava ? '#ffe14a' : '#6f6a73';
      g.fillRect(6, -3, 5, 6);
      g.fillStyle = bolt ? '#ff3b3b' : mine ? '#9be15d' : ice ? '#7ff7ff' : lava ? '#ff7a1a' : '#f4f1e6';
      g.fillRect(-12, -3, 4, 2);
      g.fillRect(-12, 1, 4, 2);
      g.restore();
    }
  }

  drawHUD(g) {
    const pl = this.player;
    const sc = this.scoring;

    // Health, shields and coins, top left.
    drawPanel(g, 10, 10, 262, 104);
    drawText(g, 'HP', 22, 20, 10);
    const ratio = pl.health / pl.maxHealth;
    g.fillStyle = '#1d1b26';
    g.fillRect(52, 17, 154, 16);
    g.fillStyle = ratio > 0.5 ? '#5ce65c' : ratio > 0.25 ? '#ffd23f' : '#ff8c3a';
    g.fillRect(54, 19, Math.round(150 * ratio), 12);
    drawText(g, String(pl.health), 214, 20, 10);
    drawText(g, 'SHIELD', 22, 44, 8, '#b9b6d9');
    g.globalAlpha = pl.shields ? 1 : 0.25;
    g.drawImage(Art.armor(2), 78, 40);
    g.globalAlpha = 1;
    drawText(g, `x${pl.shields}`, 98, 44, 8, pl.shields ? '#7fd0ff' : '#5a5780');
    if (pl.armor) drawText(g, ARMOR_TIERS[pl.armor].name.split(' ')[0].toUpperCase(), 250, 44, 8, ARMOR_TIERS[pl.armor].color, 'right');
    g.drawImage(Art.item('coin', 2), 22, 64);
    drawText(g, String(pl.coins), 44, 67, 10, '#ffd23f');
    g.drawImage(Art.item('potion', 2), 170, 64);
    drawText(g, `${pl.potions} (CTRL)`, 192, 67, 8, pl.potions ? '#ff8fb0' : '#5a5780');
    // Level and XP bar, and booster potions.
    drawText(g, `LV ${pl.level}`, 22, 90, 8, '#7dffb0');
    g.fillStyle = '#1d1b26';
    g.fillRect(74, 88, 86, 12);
    g.fillStyle = '#7dffb0';
    g.fillRect(76, 90, Math.round(82 * Math.min(1, pl.xp / pl.xpNext)), 8);
    g.drawImage(Art.item('booster', 2), 170, 86);
    drawText(g, pl.boost > 0 ? `ON ${Math.ceil(pl.boost)}s` : `${pl.boosters} (SHIFT)`, 192, 90, 8, pl.boost > 0 ? '#ffe14a' : pl.boosters ? '#ffb02e' : '#5a5780');

    // Score, top right.
    drawPanel(g, 690, 10, 260, 58);
    drawText(g, 'SCORE', 702, 20, 8, '#b9b6d9');
    drawText(g, String(sc.score).padStart(7, '0'), 938, 18, 16, '#7ff7ff', 'right');
    drawText(g, `STREAK ${sc.streak}`, 938, 46, 8, sc.streak >= 5 ? '#ffe14a' : '#b9b6d9', 'right');

    // Wave or boss bars, top center.
    const bosses = this.waves.bosses.filter(b => !b.dead);
    if (bosses.length) {
      const h = 22 + bosses.length * 26;
      drawPanel(g, 300, 10, 360, h);
      bosses.forEach((boss, i) => {
        const y = 18 + i * 26;
        drawText(g, boss.name.toUpperCase(), 480, y, 8, '#ffd23f', 'center');
        g.fillStyle = '#1d1b26';
        g.fillRect(318, y + 12, 324, 12);
        g.fillStyle = '#ff6fae';
        g.fillRect(320, y + 14, Math.round(320 * Math.max(0, boss.hp / boss.maxHp)), 8);
      });
    } else {
      drawPanel(g, 380, 10, 200, 34);
      drawText(g, `WAVE ${Math.max(1, this.waves.wave)}`, 480, 20, 12, '#ffffff', 'center');
      if (this.waves.phase === 'break' && this.dying === null) {
        drawPanel(g, 330, 50, 300, 30);
        drawText(g, `NEXT WAVE ${Math.ceil(this.waves.timer)}`, 480, 60, 8, '#ffe14a', 'center');
      }
    }

    // The weapon in your hand, bottom center. Change it in the shop.
    const cur = Weapons.byId(pl.weapon);
    const lv = pl.owned[cur.id];
    const size = 52;
    const sx = Math.round(WORLD.W / 2 - size / 2), sy = WORLD.H - size - 10;
    g.globalAlpha = 0.9;
    drawPanel(g, sx, sy, size, size);
    const icon = Weapons.icon(cur, lv, 5);
    g.drawImage(icon, sx + (size - icon.width) / 2, sy + (size - icon.height) / 2);
    for (let i = 0; i < lv; i++) {
      g.fillStyle = '#ffe14a';
      g.fillRect(sx + size - 9, sy + size - 9 - i * 6, 4, 4);
    }
    g.globalAlpha = 1;
    const dl = pl.dmgUp[cur.id] || 0;
    drawText(g, Weapons.label(cur, lv).toUpperCase() + (dl ? ` DMG+${dl}` : ''), WORLD.W / 2, sy - 16, 8, '#ffe14a', 'center');
    if (!document.body.classList.contains('touch')) drawText(g, 'ENTER: SHOP', sx + size + 12, sy + 22, 8, '#b9b6d9');

    // Runes, bottom left (under the health panel on touch screens, where the stick is).
    const rs = 36;
    let rx = 14;
    const ry = document.body.classList.contains('touch') ? 124 : WORLD.H - rs - 14;
    const runeList = RUNES.filter(r => this.runes.has(r.id));
    for (const info of runeList) {
      const st = this.runes.owned[info.id];
      drawPanel(g, rx, ry, rs, rs);
      g.drawImage(Art.item('rune', 3, info.stone, info.color), rx + 6, ry + 6);
      if (st.active > 0) {
        g.strokeStyle = info.color;
        g.lineWidth = 3;
        g.strokeRect(rx + 1.5, ry + 1.5, rs - 3, rs - 3);
        g.fillStyle = info.color;
        g.fillRect(rx + 3, ry + rs - 6, Math.round((rs - 6) * Math.min(1, st.active / this.runes.duration)), 3);
      } else {
        drawCooldown(g, rx, ry, rs, st.cd / this.runes.cooldown);
      }
      drawText(g, info.key, rx + 3, ry + 3, 8, '#ffffff');
      rx += rs + 4;
    }
  }

  drawBanner(g) {
    const b = this.bannerInfo;
    if (!b) return;
    g.globalAlpha = Math.min(1, b.life * 2);
    drawText(g, b.big, WORLD.W / 2, 210, 24, '#ffd23f', 'center');
    if (b.small) drawText(g, b.small, WORLD.W / 2, 250, 12, '#ffffff', 'center');
    g.globalAlpha = 1;
  }
}

// ---------- Screens and menus ----------

const $ = id => document.getElementById(id);
const PANELS = { title: 'title', pause: 'pause', shop: 'shop', over: 'over', howto: 'howto', levelup: 'levelup', maker: 'maker' };
const SHOP_COLS = 8;
// Little particle trails behind some shots.
const TRAILS = { fire: ['#ffe14a', '#ff7a1a'], snow: ['#e8f6ff'], water: ['#5cb8ff', '#e8f6ff'], poison: ['#5ce65c', '#9b3fe8'], gust: ['#e8f6ff', '#7fe8d8'], boulder: ['#c49a6c', '#8e8378'] };

function pickStar() {
  let r = Math.random();
  for (const s of STARS) {
    if (r < s.chance) return s;
    r -= s.chance;
  }
  return STARS[0];
}
const PREFS_KEY = 'battleman.prefs';

const Game = {
  state: 'title',
  skin: 0,
  difficulty: 'normal',
  run: null,
  nav: 0,
  titleScene: Art.background(0),
  titleSmoke: null,

  setState(s) {
    this.state = s;
    document.body.dataset.state = s;
    if (document.activeElement) document.activeElement.blur();
    Touch.reset();
    Input.endStep(); // so the Enter that changed screens doesn't also open the shop
    this.nav = 0;
    this.updateFocus();
  },

  start() {
    this.savePrefs();
    this.run = new Run(this.skin, this.difficulty);
    this.setState('play');
    Sound.play('start');
  },

  pause() {
    if (this.state !== 'play') return;
    this.setState('pause');
    Sound.play('pause');
  },

  resume() {
    if (this.state !== 'pause') return;
    this.setState('play');
    Sound.play('pause');
  },

  // The shop pauses the game. Open it any time with Enter.
  openShop() {
    if (this.state !== 'play' || !this.run.shopOpen) return;
    Shop.render(this.run);
    this.setState('shop');
    Sound.play('pause');
  },

  closeShop() {
    if (this.state !== 'shop') return;
    Input.endStep(); // so the B that closed the shop doesn't open it again
    this.setState('play');
    Sound.play('pause');
  },

  // Leveling up pauses the game and shows 3 rewards to pick from.
  openLevelUp() {
    if (this.state !== 'play') return;
    const run = this.run;
    const pl = run.player;
    const frees = Shop.freeUpgrades(run);
    const pool = LEVEL_REWARDS.filter(r => r !== 'free' || frees.length);
    while (pool.length > 3) pool.splice(Math.floor(Math.random() * pool.length), 1);
    this.levelChoices = pool.map(kind => {
      if (kind === 'health') return { kind, name: `+${LEVEL_UP.hp} Max Health`, info: `Max health ${pl.maxHealth} to ${pl.maxHealth + LEVEL_UP.hp}, and heals ${LEVEL_UP.hp}`, icon: () => Art.heart(6) };
      if (kind === 'attack') return { kind, name: `+${Math.round(LEVEL_UP.attack * 100)}% Attack`, info: 'Every weapon does more damage', icon: () => Weapons.icon(Weapons.byId('sword'), 3, 6) };
      if (kind === 'booster') return { kind, name: 'Booster Potion', info: `Drink with Shift: faster and stronger for ${BOOST.time}s`, icon: () => Art.item('booster', 6) };
      const it = frees[Math.floor(Math.random() * frees.length)];
      return { kind, it, name: 'Free: ' + it.name, info: it.info, icon: it.icon };
    });
    const box = $('levelCards');
    box.innerHTML = '';
    this.levelChoices.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'card lvcard';
      b.dataset.nav = '';
      b.dataset.pick = String(i);
      const img = document.createElement('img');
      img.src = c.icon().toDataURL();
      img.alt = '';
      const name = document.createElement('span');
      name.className = 'cname';
      name.textContent = c.name;
      const info = document.createElement('span');
      info.className = 'cinfo';
      info.textContent = c.info;
      b.append(img, name, info);
      box.appendChild(b);
    });
    $('levelNum').textContent = `LEVEL ${pl.level - pl.pendingLevels + 1}`;
    this.levelOpened = performance.now();
    this.setState('levelup');
    Sound.play('clear');
  },

  pickLevel(i) {
    if (this.state !== 'levelup' || performance.now() - this.levelOpened < 350) return;
    const c = this.levelChoices[i];
    if (!c) return;
    const run = this.run;
    const pl = run.player;
    if (c.kind === 'health') {
      pl.maxHealth += LEVEL_UP.hp;
      pl.heal(LEVEL_UP.hp);
    } else if (c.kind === 'attack') {
      pl.attackMult += LEVEL_UP.attack;
    } else if (c.kind === 'booster') {
      pl.boosters++;
    } else {
      c.it.buy();
    }
    pl.pendingLevels--;
    run.text(pl.x, pl.y - 40, c.name.toUpperCase(), '#7dffb0', 10);
    Sound.play('buy');
    this.setState('play');
  },

  buy(key) {
    Shop.buy(this.run, key);
    const nav = this.nav;
    Shop.render(this.run);
    this.nav = nav;
    this.updateFocus();
  },

  toTitle() {
    this.run = null;
    updateTitle();
    this.setState('title');
  },

  // After a game you can type your name or nickname. Top 3 scores go on the board.
  gameOver() {
    const sc = this.run.scoring;
    const top = Leaderboard.qualifies(sc.score);
    this.finalScore = sc.score;
    this.nameSaved = false;
    $('finalScore').textContent = sc.score;
    $('finalStats').innerHTML = `${this.run.diff.label} &middot; Wave ${this.run.waves.wave} &middot; ${sc.kills} kills<br>Best streak ${sc.bestStreak}`;
    $('newBest').style.display = top ? '' : 'none';
    $('nameEntry').style.display = '';
    $('saveLine').textContent = '';
    $('nameInput').value = Leaderboard.lastName();
    fillBoard($('overBoard'), -1);
    this.setState('over');
    $('nameInput').focus();
    $('nameInput').select();
    if (top) Sound.play('bonus');
  },

  saveName() {
    if (this.state !== 'over' || this.nameSaved) return;
    this.nameSaved = true;
    const place = Leaderboard.add($('nameInput').value, this.finalScore);
    $('nameInput').blur();
    $('nameEntry').style.display = 'none';
    $('saveLine').textContent = place >= 0 ? `YOU ARE NUMBER ${place + 1}!` : 'NOT IN THE TOP 3 THIS TIME';
    fillBoard($('overBoard'), place);
    Sound.play(place >= 0 ? 'buy' : 'select');
    this.nav = 0;
    this.updateFocus();
  },

  // The skin and difficulty are remembered between visits.
  loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (Number.isInteger(p.skin) && Art.SKINS[p.skin]) this.skin = p.skin;
      if (DIFFICULTY[p.difficulty]) this.difficulty = p.difficulty;
    } catch (e) { /* storage blocked */ }
  },

  savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ skin: this.skin, difficulty: this.difficulty })); } catch (e) { /* storage blocked */ }
  },

  navItems() {
    const panel = PANELS[this.state] && $(PANELS[this.state]);
    return panel ? [...panel.querySelectorAll('[data-nav]')].filter(el => el.offsetParent !== null) : [];
  },

  updateFocus() {
    const items = this.navItems();
    if (items.length) this.nav = (this.nav + items.length) % items.length;
    items.forEach((el, i) => el.classList.toggle('focus', i === this.nav));
  },

  cycle(kind, step) {
    if (kind.startsWith('mk-')) {
      // Skin maker: change one part of your own skin.
      Art.MY_SKIN.pick[kind.slice(3)] += step;
      Art.applyMySkin();
      Art.saveMySkin();
      Sound.play('select');
      updateMaker();
      return;
    }
    if (kind === 'skin') this.skin = (this.skin + step + Art.SKINS.length) % Art.SKINS.length;
    else {
      const i = DIFFICULTY_ORDER.indexOf(this.difficulty);
      this.difficulty = DIFFICULTY_ORDER[(i + step + DIFFICULTY_ORDER.length) % DIFFICULTY_ORDER.length];
    }
    Sound.play('select');
    updateTitle();
  },

  action(name) {
    switch (name) {
      case 'start': case 'again': this.start(); break;
      case 'howto': this.setState('howto'); break;
      case 'maker': updateMaker(); this.setState('maker'); break;
      case 'makerDone':
        this.skin = Art.SKINS.indexOf(Art.MY_SKIN);
        this.savePrefs();
        this.toTitle();
        break;
      case 'back': case 'title': this.toTitle(); break;
      case 'resume': this.resume(); break;
      case 'quit': this.toTitle(); break;
      case 'shopDone': this.closeShop(); break;
      case 'sound': Sound.toggleMute(); updateSoundButton(); break;
      case 'saveName': this.saveName(); break;
    }
  },
};

function updateTitle() {
  $('skinName').textContent = Art.SKINS[Game.skin].name;
  $('diffName').textContent = DIFFICULTY[Game.difficulty].label;
  const pc = $('skinPreview').getContext('2d');
  pc.clearRect(0, 0, 64, 64);
  pc.drawImage(Art.player(Game.skin, false, false, 4), 0, 0);
  fillBoard($('titleBoard'), -1);
}

// The skin maker screen: a big preview and what each part is set to.
function updateMaker() {
  const k = Art.MY_SKIN.pick;
  const c = Art.MY_SKIN.colors;
  $('mk-hatStyle').textContent = Art.HATS[Art.HAT_ORDER[k.hatStyle]].name;
  const swatch = (id, color) => {
    const i = document.createElement('i');
    i.style.background = color;
    $(id).replaceChildren(i);
  };
  swatch('mk-hat', c.h);
  swatch('mk-skin', c.s);
  swatch('mk-shirt', c.b);
  swatch('mk-pants', c.p);
  swatch('mk-shoes', c.w);
  const pc = $('makerPreview').getContext('2d');
  pc.imageSmoothingEnabled = false;
  pc.clearRect(0, 0, 128, 128);
  pc.drawImage(Art.player(Art.SKINS.indexOf(Art.MY_SKIN), false, false, 8), 0, 0);
}

// Shows the top 3 names and scores. mine is the place to highlight, or -1.
function fillBoard(el, mine) {
  el.innerHTML = '';
  const top = Leaderboard.top();
  for (let i = 0; i < Leaderboard.SIZE; i++) {
    const li = document.createElement('li');
    const e = top[i];
    const name = document.createElement('span');
    name.textContent = `${i + 1}. ${e ? e.name : '---'}`;
    const score = document.createElement('b');
    score.textContent = e ? String(e.score) : '0';
    if (!e) li.className = 'empty';
    else if (i === mine) li.className = 'me';
    li.append(name, score);
    el.appendChild(li);
  }
}

function updateSoundButton() {
  $('soundBtn').textContent = `SOUND: ${Sound.isMuted() ? 'OFF' : 'ON'} (1)`;
}

// Mouse and touch on menu buttons.
document.addEventListener('click', e => {
  const arrow = e.target.closest('[data-step]');
  if (arrow) {
    Game.cycle(arrow.closest('[data-cycle]').dataset.cycle, Number(arrow.dataset.step));
    arrow.blur();
    return;
  }
  const pick = e.target.closest('[data-pick]');
  if (pick) {
    Game.pickLevel(Number(pick.dataset.pick));
    return;
  }
  const card = e.target.closest('[data-shop]');
  if (card) {
    Game.nav = Game.navItems().indexOf(card);
    Game.buy(card.dataset.shop);
    return;
  }
  const btn = e.target.closest('[data-action]');
  if (btn) {
    btn.blur();
    Game.action(btn.dataset.action);
  }
});
document.addEventListener('mouseover', e => {
  const el = e.target.closest('[data-nav]');
  const i = Game.navItems().indexOf(el);
  if (i >= 0 && i !== Game.nav) { Game.nav = i; Game.updateFocus(); }
});

// Keyboard on menus. Gameplay keys are read through Input.
window.addEventListener('keydown', e => {
  Sound.unlock();
  const s = Game.state;
  // Typing your name after a game: Enter saves it, Esc stops typing.
  if (e.target && e.target.id === 'nameInput') {
    if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); Game.saveName(); }
    else if (e.code === 'Escape') e.target.blur();
    return;
  }
  // 1 mutes and unmutes the sound on every screen.
  if (e.code === 'Digit1' || e.code === 'Numpad1') { Sound.toggleMute(); updateSoundButton(); return; }
  if (s === 'play') {
    if (e.code === 'Escape') Game.pause();
    return;
  }
  if (e.code === 'Escape') {
    if (s === 'pause') Game.resume();
    else if (s === 'shop') Game.closeShop();
    else if (s === 'howto' || s === 'maker') Game.toTitle();
    return;
  }

  const items = Game.navItems();
  const el = items[Game.nav];
  if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
    // The shop is a grid, so up and down jump a whole row.
    const down = e.code === 'ArrowDown';
    if (s === 'shop') {
      const cards = items.length - 1; // the last item is the DONE button
      if (Game.nav >= cards) Game.nav = down ? 0 : cards - 1;
      else Game.nav = down ? (Game.nav + SHOP_COLS >= cards ? cards : Game.nav + SHOP_COLS) : Math.max(0, Game.nav - SHOP_COLS);
    } else {
      Game.nav += down ? 1 : -1;
    }
    Game.updateFocus();
    Sound.play('select');
  } else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && el) {
    if (el.dataset.cycle) Game.cycle(el.dataset.cycle, e.code === 'ArrowRight' ? 1 : -1);
    else {
      Game.nav += e.code === 'ArrowRight' ? 1 : -1;
      Game.updateFocus();
    }
  } else if (e.code === 'Enter' && el) {
    // On the title screen, Enter on the hero or level row starts the game.
    if (el.dataset.cycle) { if (s === 'title') Game.start(); }
    else if (el.dataset.shop) Game.buy(el.dataset.shop);
    else if (el.dataset.pick) Game.pickLevel(Number(el.dataset.pick));
    else Game.action(el.dataset.action);
  }
});

window.addEventListener('pointerdown', () => Sound.unlock());

document.addEventListener('visibilitychange', () => { if (document.hidden) Game.pause(); });

// Scale the 960x540 stage to fit the window.
function fit() {
  const s = Math.min(window.innerWidth / WORLD.W, window.innerHeight / WORLD.H);
  $('stage').style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.addEventListener('resize', fit);

// ---------- Main loop ----------

let last = performance.now();
let acc = 0;

function update(dt) {
  if (Game.state === 'play') Game.run.update(dt);
  else if (!Game.run) Game.titleSmoke.update(dt);
}

function render() {
  if (Game.run) {
    Game.run.draw(ctx);
  } else {
    ctx.drawImage(Game.titleScene.canvas, 0, 0);
    Game.titleSmoke.draw(ctx);
  }
}

function frame(now) {
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    update(STEP);
    Input.endStep();
    acc -= STEP;
    steps++;
  }
  if (steps === 5) acc = 0;
  render();
  requestAnimationFrame(frame);
}

Game.titleSmoke = new Art.Smoke(Game.titleScene);
Game.loadPrefs();
updateTitle();
updateSoundButton();
fit();
Game.setState('title');
requestAnimationFrame(frame);
