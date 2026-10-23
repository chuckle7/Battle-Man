// Game loop, screens (title, play, pause, over, leaderboard, how to play), the run, and the HUD.
const STEP = 1 / 60; // fixed timestep, so the game runs at the same speed on every computer
const FONT = '"Press Start 2P", ui-monospace, monospace';
const HEART_HEAL = 30;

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

// ---------- One play-through ----------

class Run {
  constructor(skin, diffId) {
    this.diff = DIFFICULTY[diffId];
    this.player = new Player(skin);
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.texts = [];
    this.scoring = new Scoring();
    this.waves = new Waves(this.diff);
    this.level = 0;
    this.scene = Art.background(0);
    this.smoke = new Art.Smoke(this.scene);
    this.shake = 0;
    this.bannerInfo = null;
    this.dying = null;
    this.crateTimer = 6;
    this.armorTimer = 18;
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

  spawnEnemy(type, x, y, bossIndex = 0) {
    const e = new Enemy(type, x, y, this.waves.speedMult(), bossIndex);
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

  damageEnemy(e, dmg, dx, dy) {
    if (e.dead) return;
    e.hp -= dmg;
    e.flash = 0.1;
    const knock = e.type === 'boss' ? 50 : 240;
    e.kx += dx * knock;
    e.ky += dy * knock;
    this.burst(e.x, e.y, ['#ffffff', '#ffe14a'], 4, 90, 4);
    Sound.play('hit');
    if (e.hp <= 0) this.killEnemy(e);
  }

  killEnemy(e) {
    e.dead = true;
    const boss = e.type === 'boss';
    this.poof(e.x, e.y, boss);
    this.scoring.addKill(e.points, e.x, e.y - 24, this);
    if (!boss) {
      Sound.play('kill');
      this.rollDrop(e.x, e.y);
      return;
    }
    // Beating the boss ends the fight: helpers vanish and the city changes colors.
    Sound.play('bossDown');
    for (const m of this.enemies) {
      if (!m.dead) { m.dead = true; this.poof(m.x, m.y); }
    }
    this.projectiles = this.projectiles.filter(p => p.owner === 'player');
    this.shake = 16;
    this.level++;
    this.scene = Art.background(this.level);
    this.smoke.setScene(this.scene);
    this.addPickup('weapon', e.x - 30, e.y, this.randomWeapon());
    this.addPickup('heart', e.x + 30, e.y);
  }

  rollDrop(x, y) {
    const r = Math.random();
    const potion = this.diff.potion;
    if (r < potion) this.addPickup('heart', x, y);
    else if (r < potion + 0.03) this.addPickup('armor', x, y);
    else if (r < potion + 0.07) this.addPickup('weapon', x, y, this.randomWeapon());
  }

  // Weapons found in the city lean toward ones the player doesn't have yet.
  randomWeapon() {
    const list = Weapons.list;
    const missing = list.filter(w => !this.player.owned[w.id]);
    const pool = missing.length && Math.random() < 0.6 ? missing : list;
    const w = pool[Math.floor(Math.random() * pool.length)];
    return { weapon: w.id, tier: w.tiered ? Weapons.rollTier() : 'base' };
  }

  addPickup(kind, x, y, extra = {}) {
    this.pickups.push({
      kind, x: Math.max(WORLD.x0, Math.min(WORLD.x1, x)), y: Math.max(WORLD.y0, Math.min(WORLD.y1, y)),
      life: 14, t: Math.random() * 6, ...extra,
    });
  }

  spawnCityItem(kind) {
    const p = this.player;
    let x = 0, y = 0;
    for (let tries = 0; tries < 10; tries++) {
      x = WORLD.x0 + 40 + Math.random() * (WORLD.x1 - WORLD.x0 - 80);
      y = WORLD.y0 + 20 + Math.random() * (WORLD.y1 - WORLD.y0 - 60);
      if (Math.hypot(x - p.x, y - p.y) > 140) break;
    }
    this.addPickup(kind, x, y, kind === 'weapon' ? this.randomWeapon() : {});
    this.burst(x, y, ['#ffe14a', '#ffffff'], 10, 80, 4);
  }

  waveCleared(n) {
    const bonus = this.scoring.waveCleared();
    this.banner(`WAVE ${n} CLEAR!`, bonus ? `NO-HIT BONUS +${NO_HIT_BONUS}` : '');
    Sound.play(bonus ? 'bonus' : 'clear');
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 30);
    this.smoke.update(dt);
    this.updateEffects(dt);

    if (this.dying !== null) {
      this.dying -= dt;
      if (this.dying <= 0) Game.gameOver();
      return;
    }

    this.player.update(dt, this);
    this.waves.update(dt, this);
    for (const e of this.enemies) if (!e.dead) e.update(dt, this);
    this.separateEnemies();
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.enemies = this.enemies.filter(e => !e.dead);

    // Items show up around the city now and then.
    this.crateTimer -= dt;
    if (this.crateTimer <= 0) {
      this.crateTimer = 16 + Math.random() * 10;
      if (this.pickups.filter(p => p.kind === 'weapon').length < 2) this.spawnCityItem('weapon');
    }
    this.armorTimer -= dt;
    if (this.armorTimer <= 0) {
      this.armorTimer = 25 + Math.random() * 15;
      if (this.player.armor < 3 && !this.pickups.some(p => p.kind === 'armor')) this.spawnCityItem('armor');
    }

    if (this.player.health <= 0) {
      this.dying = 1.5;
      this.poof(this.player.x, this.player.y, true);
      Sound.play('over');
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
        const wa = a.type === 'boss' ? 0 : b.type === 'boss' ? 2 : 1;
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
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.x < -20 || p.x > WORLD.W + 20 || p.y < WORLD.GROUND_Y - 20 || p.y > WORLD.H + 20) p.life = 0;
      if (p.life <= 0) continue;
      if (p.owner === 'player') {
        for (const e of this.enemies) {
          if (e.dead || Math.hypot(e.x - p.x, e.y - p.y) > e.r + p.r) continue;
          const sp = Math.hypot(p.vx, p.vy) || 1;
          this.damageEnemy(e, p.dmg, p.vx / sp, p.vy / sp);
          p.life = 0;
          break;
        }
        if (p.kind === 'fire' && Math.random() < 0.6) {
          this.particles.push({ x: p.x, y: p.y, vx: 0, vy: -30, life: 0.25, size: 4, color: Math.random() < 0.5 ? '#ffe14a' : '#ff7a1a' });
        }
      } else if (Math.hypot(pl.x - p.x, pl.y - p.y) < pl.r + p.r && pl.hurt(p.dmg, this)) {
        p.life = 0;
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
      } else if (it.kind === 'armor' && pl.armor < 3) {
        pl.armor = 3;
        this.text(it.x, it.y - 20, 'ARMOR!', '#7fd0ff', 10);
        Sound.play('pickup');
        it.life = 0;
      } else if (it.kind === 'weapon') {
        const res = pl.giveWeapon(it.weapon, it.tier);
        if (res === 'same') continue;
        const w = Weapons.byId(it.weapon);
        this.text(it.x, it.y - 20, `${res === 'new' ? 'NEW' : 'UPGRADE'}: ${Weapons.label(w, it.tier).toUpperCase()}`, '#ffe14a', 9);
        Sound.play('pickup');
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

    for (const it of this.pickups) this.drawPickup(g, it);

    const actors = this.enemies.filter(e => !e.dead);
    if (this.dying === null) actors.push(this.player);
    actors.sort((a, b) => a.y - b.y);
    g.fillStyle = 'rgba(20, 15, 30, 0.25)';
    for (const a of actors) {
      const w = a.r * 2.2;
      g.fillRect(Math.round(a.x - w / 2), Math.round(a.y + (a.type === 'boss' ? 44 : 20)), Math.round(w), 6);
    }
    for (const a of actors) a.draw(g);

    for (const p of this.projectiles) this.drawProjectile(g, p);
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

  drawPickup(g, it) {
    if (it.life < 3 && Math.floor(it.life * 8) % 2 === 0) return;
    let img;
    let useful = true;
    if (it.kind === 'heart') {
      img = Art.heart(4);
      useful = this.player.health < this.player.maxHealth;
    } else if (it.kind === 'armor') {
      img = Art.armor(4);
      useful = this.player.armor < 3;
    } else {
      img = Weapons.icon(Weapons.byId(it.weapon), it.tier, 4);
      useful = this.player.weaponResult(it.weapon, it.tier) !== 'same';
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

  drawProjectile(g, p) {
    const x = Math.round(p.x), y = Math.round(p.y);
    if (p.kind === 'fire') {
      g.fillStyle = '#ff7a1a';
      g.fillRect(x - 6, y - 6, 12, 12);
      g.fillStyle = '#ffe14a';
      g.fillRect(x - 3, y - 3, 6, 6);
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
      g.fillStyle = mine ? '#8a5a2b' : '#d9d6c8';
      g.fillRect(-10, -1.5, 18, 3);
      g.fillStyle = mine ? '#c4ccd4' : '#6f6a73';
      g.fillRect(6, -3, 5, 6);
      g.fillStyle = mine ? '#9be15d' : '#f4f1e6';
      g.fillRect(-12, -3, 4, 2);
      g.fillRect(-12, 1, 4, 2);
      g.restore();
    }
  }

  drawHUD(g) {
    const pl = this.player;
    const sc = this.scoring;

    // Health and armor, top left.
    drawPanel(g, 10, 10, 262, 58);
    drawText(g, 'HP', 22, 20, 10);
    const ratio = pl.health / pl.maxHealth;
    g.fillStyle = '#1d1b26';
    g.fillRect(52, 17, 154, 16);
    g.fillStyle = ratio > 0.5 ? '#5ce65c' : ratio > 0.25 ? '#ffd23f' : '#ff8c3a';
    g.fillRect(54, 19, Math.round(150 * ratio), 12);
    drawText(g, String(pl.health), 214, 20, 10);
    drawText(g, 'ARMOR', 22, 44, 8, '#b9b6d9');
    const shield = Art.armor(2);
    for (let i = 0; i < 3; i++) {
      g.globalAlpha = i < pl.armor ? 1 : 0.2;
      g.drawImage(shield, 70 + i * 22, 40);
    }
    g.globalAlpha = 1;

    // Score, top right.
    drawPanel(g, 690, 10, 260, 58);
    drawText(g, 'SCORE', 702, 20, 8, '#b9b6d9');
    drawText(g, String(sc.score).padStart(7, '0'), 938, 18, 16, '#7ff7ff', 'right');
    drawText(g, `STREAK ${sc.streak}`, 938, 46, 8, sc.streak >= 5 ? '#ffe14a' : '#b9b6d9', 'right');

    // Wave or boss bar, top center.
    const boss = this.waves.boss;
    if (boss && !boss.dead) {
      drawPanel(g, 300, 10, 360, 50);
      drawText(g, boss.name.toUpperCase(), 480, 18, 10, '#ffd23f', 'center');
      g.fillStyle = '#1d1b26';
      g.fillRect(318, 36, 324, 14);
      g.fillStyle = '#ff6fae';
      g.fillRect(320, 38, Math.round(320 * Math.max(0, boss.hp / boss.maxHp)), 10);
    } else {
      drawPanel(g, 400, 10, 160, 34);
      drawText(g, `WAVE ${Math.max(1, this.waves.wave)}`, 480, 20, 12, '#ffffff', 'center');
    }

    // Weapon slots, bottom center.
    const size = 44, gap = 6;
    const total = Weapons.list.length * (size + gap) - gap;
    const sx = Math.round(WORLD.W / 2 - total / 2), sy = WORLD.H - size - 10;
    g.globalAlpha = 0.85;
    Weapons.list.forEach((w, i) => {
      const x = sx + i * (size + gap);
      const tier = pl.owned[w.id];
      drawPanel(g, x, sy, size, size);
      if (tier) {
        const icon = Weapons.icon(w, tier, 4);
        g.drawImage(icon, x + (size - icon.width) / 2, sy + (size - icon.height) / 2);
      } else {
        drawText(g, '?', x + size / 2, sy + 16, 12, '#5a5780', 'center');
      }
      drawText(g, String(w.key), x + 4, sy + 4, 8, '#ffffff');
      if (pl.weapon === w.id) {
        g.strokeStyle = '#ffe14a';
        g.lineWidth = 3;
        g.strokeRect(x + 1.5, sy + 1.5, size - 3, size - 3);
      }
    });
    g.globalAlpha = 1;
    const cur = Weapons.byId(pl.weapon);
    drawText(g, Weapons.label(cur, pl.owned[cur.id]).toUpperCase(), WORLD.W / 2, sy - 16, 8, '#ffe14a', 'center');
  }

  drawBanner(g) {
    const b = this.bannerInfo;
    if (!b) return;
    g.globalAlpha = Math.min(1, b.life * 2);
    drawText(g, b.big, WORLD.W / 2, 210, 28, '#ffd23f', 'center');
    if (b.small) drawText(g, b.small, WORLD.W / 2, 254, 12, '#ffffff', 'center');
    g.globalAlpha = 1;
  }
}

// ---------- Screens and menus ----------

const $ = id => document.getElementById(id);
const PANELS = { title: 'title', pause: 'pause', over: 'over', leaderboard: 'leaderboard', howto: 'howto' };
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
    if (document.activeElement && document.activeElement !== $('nameInput')) document.activeElement.blur();
    Touch.reset();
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

  toTitle() {
    this.run = null;
    this.setState('title');
  },

  gameOver() {
    const sc = this.run.scoring;
    $('finalScore').textContent = sc.score;
    $('finalStats').innerHTML = `Wave ${this.run.waves.wave} &middot; ${sc.kills} kills<br>Best streak ${sc.bestStreak}`;
    const top = Leaderboard.qualifies(sc.score);
    $('nameForm').style.display = top ? '' : 'none';
    $('notTop').style.display = top ? 'none' : '';
    $('nameError').textContent = '';
    $('nameInput').value = '';
    renderBoard($('overBoard'), -1);
    this.setState('over');
    if (top) setTimeout(() => $('nameInput').focus(), 50);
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
      case 'leaderboard': renderBoard($('mainBoard'), -1); this.setState('leaderboard'); break;
      case 'howto': this.setState('howto'); break;
      case 'back': case 'title': this.toTitle(); break;
      case 'resume': this.resume(); break;
      case 'quit': this.toTitle(); break;
      case 'sound': Sound.toggleMute(); updateSoundButton(); break;
      case 'reset':
        if (confirm('Clear all scores saved on this device?')) {
          Leaderboard.reset();
          renderBoard($('mainBoard'), -1);
        }
        break;
    }
  },
};

function renderBoard(tbody, highlight) {
  const list = Leaderboard.load();
  tbody.innerHTML = '';
  if (!list.length) {
    tbody.innerHTML = '<tr><td class="empty" colspan="4">No scores yet!</td></tr>';
    return;
  }
  list.forEach((e, i) => {
    const tr = document.createElement('tr');
    if (i === highlight) tr.className = 'me';
    for (const [cls, val] of [['num', i + 1], ['', e.name], ['score', e.score], ['date', e.date]]) {
      const td = document.createElement('td');
      td.className = cls;
      td.textContent = val; // names go in as text, never HTML
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  });
}

function updateTitle() {
  $('skinName').textContent = Art.SKINS[Game.skin].name;
  $('diffName').textContent = DIFFICULTY[Game.difficulty].label;
  const pc = $('skinPreview').getContext('2d');
  pc.clearRect(0, 0, 64, 64);
  pc.drawImage(Art.player(Game.skin, false, false, 4), 0, 0);
}

function updateSoundButton() {
  $('soundBtn').textContent = `SOUND: ${Sound.isMuted() ? 'OFF' : 'ON'} (M)`;
}

// Mouse and touch on menu buttons.
document.addEventListener('click', e => {
  const arrow = e.target.closest('[data-step]');
  if (arrow) {
    Game.cycle(arrow.closest('[data-cycle]').dataset.cycle, Number(arrow.dataset.step));
    arrow.blur();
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
  if (e.target === $('nameInput')) return;
  const s = Game.state;
  if (s === 'play') {
    if (e.code === 'Escape') Game.pause();
    if (e.code === 'KeyM') { Sound.toggleMute(); updateSoundButton(); }
    return;
  }
  if (e.code === 'Escape') {
    if (s === 'pause') Game.resume();
    else if (s === 'leaderboard' || s === 'howto') Game.toTitle();
    return;
  }
  if (s === 'pause' && e.code === 'KeyM') { Sound.toggleMute(); updateSoundButton(); return; }

  const items = Game.navItems();
  const el = items[Game.nav];
  if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
    Game.nav += e.code === 'ArrowDown' ? 1 : -1;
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
    if (el.dataset.cycle) Game.start();
    else Game.action(el.dataset.action);
  }
});

window.addEventListener('pointerdown', () => Sound.unlock());

// Nickname entry: letters and numbers only, 3 to 12 long.
$('nameInput').addEventListener('input', e => {
  const clean = e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
  if (clean !== e.target.value) {
    e.target.value = clean;
    $('nameError').textContent = 'Letters and numbers only, no spaces.';
  } else {
    $('nameError').textContent = '';
  }
});
$('nameForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('nameInput').value;
  const err = Leaderboard.validate(name);
  if (err) {
    $('nameError').textContent = err;
    return;
  }
  const place = Leaderboard.add(name, Game.run.scoring.score);
  $('nameForm').style.display = 'none';
  $('nameInput').blur();
  renderBoard($('overBoard'), place);
  Sound.play('bonus');
  Game.nav = 0;
  Game.updateFocus();
});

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
