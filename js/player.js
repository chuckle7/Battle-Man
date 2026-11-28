// The player: movement, health, shields, armor, the weapon in hand, potions, levels and attacks.
// Health potions have no limit. Booster potions (Shift) make you faster and stronger for a while.
const BOOST = { time: 15, dmg: 1.5, speed: 1.3, rate: 0.7 };
// Leveling up: you need more XP for every level. Each level gives a choice of 3 rewards.
const LEVEL_UP = { hp: 20, attack: 0.15 };
const xpForLevel = level => 5 + level * 5;
// Shop armor takes this much off every hit.
const ARMOR_TIERS = [
  { name: 'No armor', cut: 0, color: null },
  { name: 'Iron Armor', cut: 0.2, color: '#c4ccd4' },
  { name: 'Gold Armor', cut: 0.35, color: '#ffd23f' },
  { name: 'Diamond Armor', cut: 0.5, color: '#7ff7ff' },
  { name: 'Netherite Armor', cut: 0.65, color: '#5a4f66' },
];

class Player {
  constructor(skin) {
    this.skin = skin;
    this.x = WORLD.W / 2;
    this.y = 340;
    this.r = 14;
    this.baseSpeed = 190;
    this.maxHealth = 100;
    this.health = 100;
    this.shields = 0; // each one blocks a hit, and there is no limit
    this.armor = 0; // index into ARMOR_TIERS
    this.coins = 0;
    this.potions = 0; // no limit
    this.boosters = 0;
    this.boost = 0; // seconds of booster potion left
    this.level = 1;
    this.xp = 0;
    this.pendingLevels = 0; // level ups waiting for you to pick a reward
    this.attackMult = 1; // from level-up rewards
    this.dmgUp = {}; // weapon id -> Damage upgrades bought
    this.speedLevel = 0;
    this.rateLevel = 0;
    this.chill = 0; // ice arrows slow you down for a moment
    this.facing = { x: 1, y: 0 };
    this.owned = { sword: 0 }; // weapon id -> upgrade level 0..3
    this.weapon = 'sword'; // the one weapon in your hand
    this.cooldown = 0;
    this.invuln = 0;
    this.swing = null;
    this.moving = false;
    this.walkT = 0;
  }

  get speed() { return this.baseSpeed * (1 + this.speedLevel * 0.1) * (this.chill > 0 ? 0.55 : 1) * (this.boost > 0 ? BOOST.speed : 1); }
  get rateMult() { return (1 - this.rateLevel * 0.1) * (this.boost > 0 ? BOOST.rate : 1); }
  get xpNext() { return xpForLevel(this.level); }

  weaponDamage(run) {
    const w = Weapons.byId(this.weapon);
    return Weapons.damage(w, this.owned[w.id], this.dmgUp[w.id] || 0) * this.attackMult * (this.boost > 0 ? BOOST.dmg : 1) * run.runes.damageMult();
  }

  gainXp(n, run) {
    this.xp += n;
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.level++;
      this.pendingLevels++;
      run.text(this.x, this.y - 50, 'LEVEL UP!', '#7dffb0', 12);
    }
  }

  update(dt, run) {
    const m = Input.move();
    const len = Math.hypot(m.x, m.y);
    this.moving = len > 0.15;
    if (this.moving) {
      this.facing = { x: m.x / len, y: m.y / len };
      this.x += m.x * this.speed * dt;
      this.y += m.y * this.speed * dt;
      this.walkT += dt;
    }
    this.x = Math.max(WORLD.x0, Math.min(WORLD.x1, this.x));
    this.y = Math.max(WORLD.y0, Math.min(WORLD.y1, this.y));

    if (Input.wasPressed('ControlLeft') || Input.wasPressed('ControlRight')) this.drinkPotion(run);
    if (Input.wasPressed('ShiftLeft') || Input.wasPressed('ShiftRight')) this.drinkBooster(run);
    this.boost -= dt;
    if (this.boost > 0 && Math.random() < 0.25) {
      run.particles.push({ x: this.x + (Math.random() - 0.5) * 26, y: this.y + 8, vx: 0, vy: -60, life: 0.3, size: 4, color: Math.random() < 0.5 ? '#ffb02e' : '#ffffff' });
    }

    this.chill -= dt;
    if (this.chill > 0 && Math.random() < 0.3) {
      run.particles.push({ x: this.x + (Math.random() - 0.5) * 24, y: this.y, vx: 0, vy: -30, life: 0.3, size: 4, color: '#bfefff' });
    }
    this.cooldown -= dt;
    this.invuln -= dt;
    if (this.swing) {
      this.swing.t += dt;
      if (this.swing.t >= this.swing.dur) this.swing = null;
    }
    if (Input.attackHeld() && this.cooldown <= 0) this.attack(run);
  }

  drinkPotion(run) {
    if (!this.potions) {
      run.text(this.x, this.y - 40, 'NO POTIONS', '#d9d6f0', 8);
      return;
    }
    if (this.health >= this.maxHealth) {
      run.text(this.x, this.y - 40, 'HEALTH IS FULL', '#d9d6f0', 8);
      return;
    }
    this.potions--;
    this.health = this.maxHealth;
    run.text(this.x, this.y - 40, 'FULL HEALTH!', '#ff8fb0', 10);
    run.burst(this.x, this.y, ['#ff4f7a', '#ffffff', '#ff8fb0'], 14, 120, 5);
    Sound.play('heal');
  }

  drinkBooster(run) {
    if (!this.boosters) {
      run.text(this.x, this.y - 40, 'NO BOOSTERS', '#d9d6f0', 8);
      return;
    }
    this.boosters--;
    this.boost = BOOST.time;
    run.banner('BOOSTED!', 'FASTER AND STRONGER');
    run.burst(this.x, this.y, ['#ffb02e', '#ffffff', '#ffe14a'], 18, 160, 5);
    Sound.play('rune');
  }

  attack(run) {
    const w = Weapons.byId(this.weapon);
    const dmg = this.weaponDamage(run);
    const fx = this.facing.x, fy = this.facing.y;
    this.cooldown = w.cooldown * this.rateMult * run.runes.rateMult();

    if (w.type === 'ranged') {
      const kind = w.shot;
      // The minigun sprays a little, so its shots don't all go in one line.
      const a = Math.atan2(fy, fx) + (w.spread ? (Math.random() - 0.5) * w.spread : 0);
      const ax = Math.cos(a), ay = Math.sin(a);
      run.projectiles.push({
        owner: 'player', kind,
        x: this.x + fx * 20, y: this.y + 4 + fy * 20,
        vx: ax * w.projSpeed, vy: ay * w.projSpeed,
        life: w.range / w.projSpeed, dmg, r: { arrow: 5, bomb: 8, bullet: 4, xbolt: 6 }[kind] || 7,
        blast: w.blast, pierce: !!w.pierce, hit: w.pierce ? new Set() : null, knock: kind === 'bullet' ? 0.15 : 1,
      });
      this.swing = { t: 0, dur: kind === 'bullet' ? 0.04 : 0.1 };
      Sound.play({ fire: 'fire', bomb: 'throw', arrow: 'bow', xbolt: 'bow', bullet: 'gun' }[kind]);
      return;
    }

    if (w.type === 'zap') {
      run.zap(this.x + fx * 22, this.y + 4 + fy * 22, w.chain, dmg, w.range, fx, fy);
      this.swing = { t: 0, dur: 0.12 };
      Sound.play('zap');
      return;
    }

    this.swing = { t: 0, dur: w.id === 'spear' ? 0.18 : w.id === 'axe' ? 0.22 : w.id === 'fists' ? 0.12 : 0.16 };
    for (const e of run.enemies) {
      if (e.dead) continue;
      const dx = e.x - this.x, dy = e.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d - e.r > w.range) continue;
      if (d > e.r) {
        const ang = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dy * fy) / d)));
        if (ang > w.cone + Math.atan2(e.r, d)) continue;
      }
      run.damageEnemy(e, dmg, d ? dx / d : fx, d ? dy / d : fy);
    }
    Sound.play(w.id === 'mace' || w.id === 'axe' ? 'smash' : w.id === 'fists' ? 'punch' : 'swing');
  }

  // Returns true when the hit landed (false while blinking after a previous hit).
  hurt(amount, run) {
    if (this.invuln > 0 || this.health <= 0) return false;
    if (run.runes.isActive('netherite')) {
      this.invuln = 0.4;
      run.text(this.x, this.y - 40, 'NO DAMAGE', '#b48cff', 8);
      Sound.play('block');
      return true;
    }
    if (this.shields > 0) {
      this.shields--;
      this.invuln = 0.6;
      if (this.shields === 0) {
        // A broken shield counts as damage for the streak and the no-hit bonus.
        run.scoring.onDamaged();
        run.text(this.x, this.y - 40, 'SHIELD BROKE!', '#7fd0ff', 10);
        Sound.play('armorBreak');
      } else {
        run.text(this.x, this.y - 40, 'BLOCK', '#7fd0ff', 10);
        Sound.play('block');
      }
      return true;
    }
    const cut = ARMOR_TIERS[this.armor].cut;
    const dmg = Math.max(1, Math.round(amount * (1 - cut)));
    this.invuln = 1.0;
    this.health = Math.max(0, this.health - dmg);
    run.text(this.x, this.y - 30, '-' + dmg, '#ff6b6b', 10);
    run.scoring.onDamaged();
    run.shake = 8;
    Sound.play('hurt');
    return true;
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  draw(g, run) {
    if (this.invuln > 0 && Math.floor(this.invuln * 14) % 2 === 0) g.globalAlpha = 0.45;
    const flip = this.facing.x < -0.1;
    const bob = this.moving ? Math.round(Math.abs(Math.sin(this.walkT * 12)) * 3) : 0;
    const skin = run.runes.isActive('netherite');
    const img = skin ? Art.netherite(flip) : Art.player(this.skin, flip);
    const behind = this.facing.y < -0.5;
    const top = Math.round(this.y - img.height / 2 - bob);

    if (run.runes.isActive('rage')) {
      g.fillStyle = 'rgba(255, 59, 59, 0.3)';
      g.beginPath();
      g.ellipse(this.x, this.y, 30, 34, 0, 0, Math.PI * 2);
      g.fill();
      if (Math.random() < 0.5) run.particles.push({ x: this.x + (Math.random() - 0.5) * 30, y: this.y + 10, vx: 0, vy: -90, life: 0.3, size: 4, color: Math.random() < 0.5 ? '#ff3b3b' : '#ffe14a' });
    }

    if (behind) this.drawWeapon(g, run);
    g.drawImage(img, Math.round(this.x - img.width / 2), top);
    // Shop armor shows as a colored chest plate.
    const plate = ARMOR_TIERS[this.armor].color;
    if (plate && !skin) {
      g.fillStyle = plate;
      g.fillRect(Math.round(this.x - 15), top + 24, 30, 9);
      g.fillStyle = this.armor === 4 ? '#b48cff' : 'rgba(255,255,255,0.6)';
      g.fillRect(Math.round(this.x - 12), top + 25, 6, 3);
    }
    if (!behind) this.drawWeapon(g, run);

    if (this.shields > 0) {
      g.strokeStyle = 'rgba(127, 208, 255, 0.75)';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(this.x, this.y, 30 + Math.sin(performance.now() / 150) * 2, 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  drawWeapon(g, run) {
    const w = Weapons.byId(this.weapon);
    const icon = Weapons.icon(w, this.owned[w.id]);
    const base = Math.atan2(this.facing.y, this.facing.x);
    let ang = base;
    let dist = 20;
    if (this.swing) {
      const p = this.swing.t / this.swing.dur;
      if (w.id === 'spear') dist = 20 + Math.sin(p * Math.PI) * 44;
      else if (w.id === 'fists') dist = 20 + Math.sin(p * Math.PI) * 18;
      else if (w.type === 'melee') ang = base - 1.1 + 2.2 * p;
      else dist = 20 - Math.sin(p * Math.PI) * 4;

      if (w.type === 'melee' && w.id !== 'spear' && w.id !== 'fists') {
        g.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        g.lineWidth = w.id === 'mace' || w.id === 'axe' ? 8 : 5;
        g.beginPath();
        g.arc(this.x, this.y + 4, w.range - 10, base - 1.1, ang);
        g.stroke();
      }
    }
    g.save();
    g.translate(this.x + Math.cos(ang) * dist, this.y + 4 + Math.sin(ang) * dist);
    if (w.id === 'minigun' || w.id === 'crossbow') {
      // These point right, so turn them to face the way you look and keep them upright.
      g.rotate(ang);
      if (Math.cos(ang) < 0) g.scale(1, -1);
    } else {
      g.rotate(w.id === 'bow' ? ang : w.id === 'bombs' || w.id === 'fists' ? 0 : ang + Math.PI / 4);
    }
    g.drawImage(icon, -icon.width / 2, -icon.height / 2);
    g.restore();
  }
}
