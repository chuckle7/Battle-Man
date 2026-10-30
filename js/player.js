// The player: movement, health, shields, armor, weapons, dash, potions and attacks.
const MAX_SHIELDS = 3;
const MAX_POTIONS = 5;
const DASH = { time: 0.16, mult: 3.6, cooldown: 1.2 };
// Shop armor takes this much off every hit: none, iron, gold, diamond.
const ARMOR_TIERS = [
  { name: 'No armor', cut: 0, color: null },
  { name: 'Iron Armor', cut: 0.2, color: '#c4ccd4' },
  { name: 'Gold Armor', cut: 0.35, color: '#ffd23f' },
  { name: 'Diamond Armor', cut: 0.5, color: '#7ff7ff' },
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
    this.shields = 0; // hits left before the shield breaks
    this.armor = 0; // index into ARMOR_TIERS
    this.coins = 0;
    this.potions = 0;
    this.speedLevel = 0;
    this.rateLevel = 0;
    this.hasDash = false;
    this.dashCd = 0;
    this.dashT = 0;
    this.facing = { x: 1, y: 0 };
    this.owned = { sword: 0 }; // weapon id -> upgrade level 0..3
    this.weapon = 'sword';
    this.cooldown = 0;
    this.invuln = 0;
    this.swing = null;
    this.moving = false;
    this.walkT = 0;
  }

  get speed() { return this.baseSpeed * (1 + this.speedLevel * 0.1); }
  get rateMult() { return 1 - this.rateLevel * 0.1; }

  update(dt, run) {
    const m = Input.move();
    const len = Math.hypot(m.x, m.y);
    this.moving = len > 0.15;
    if (this.moving) this.facing = { x: m.x / len, y: m.y / len };

    this.dashCd -= dt;
    if (this.hasDash && Input.dashPressed() && this.dashCd <= 0) {
      this.dashT = DASH.time;
      this.dashCd = DASH.cooldown;
      this.invuln = Math.max(this.invuln, DASH.time + 0.1);
      Sound.play('dash');
    }
    if (this.dashT > 0) {
      this.dashT -= dt;
      this.x += this.facing.x * this.speed * DASH.mult * dt;
      this.y += this.facing.y * this.speed * DASH.mult * dt;
      if (Math.random() < 0.8) run.particles.push({ x: this.x, y: this.y + 10, vx: 0, vy: 0, life: 0.25, size: 6, color: '#ffffff' });
    } else if (this.moving) {
      this.x += m.x * this.speed * dt;
      this.y += m.y * this.speed * dt;
      this.walkT += dt;
    }
    this.x = Math.max(WORLD.x0, Math.min(WORLD.x1, this.x));
    this.y = Math.max(WORLD.y0, Math.min(WORLD.y1, this.y));

    for (const w of Weapons.list) {
      if (Input.wasPressed('Digit' + w.key) || Input.wasPressed('Numpad' + w.key)) this.equip(w.id, run);
    }
    if (Input.wasPressed('KeyH')) this.drinkPotion(run);

    this.cooldown -= dt;
    this.invuln -= dt;
    if (this.swing) {
      this.swing.t += dt;
      if (this.swing.t >= this.swing.dur) this.swing = null;
    }
    if (Input.attackHeld() && this.cooldown <= 0) this.attack(run);
  }

  equip(id, run) {
    if (this.owned[id] === undefined) {
      run.text(this.x, this.y - 40, 'BUY IT IN THE SHOP', '#d9d6f0', 8);
      return;
    }
    if (this.weapon !== id) {
      this.weapon = id;
      this.swing = null;
      Sound.play('select');
    }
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

  attack(run) {
    const w = Weapons.byId(this.weapon);
    const dmg = Weapons.damage(w, this.owned[w.id]) * run.runes.damageMult();
    const fx = this.facing.x, fy = this.facing.y;
    this.cooldown = w.cooldown * this.rateMult;

    if (w.type === 'ranged') {
      const kind = w.id === 'wand' ? 'fire' : w.id === 'bombs' ? 'bomb' : 'arrow';
      run.projectiles.push({
        owner: 'player', kind,
        x: this.x + fx * 20, y: this.y + 4 + fy * 20,
        vx: fx * w.projSpeed, vy: fy * w.projSpeed,
        life: w.range / w.projSpeed, dmg, r: kind === 'fire' ? 7 : kind === 'bomb' ? 8 : 5, blast: w.blast,
      });
      this.swing = { t: 0, dur: 0.1 };
      Sound.play(kind === 'fire' ? 'fire' : kind === 'bomb' ? 'throw' : 'bow');
      return;
    }

    this.swing = { t: 0, dur: w.id === 'spear' ? 0.18 : w.id === 'axe' ? 0.22 : 0.16 };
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
    Sound.play(w.id === 'mace' || w.id === 'axe' ? 'smash' : 'swing');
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
    const invis = run.runes.isActive('invis');
    if (invis) g.globalAlpha = 0.3;
    else if (this.invuln > 0 && this.dashT <= 0 && Math.floor(this.invuln * 14) % 2 === 0) g.globalAlpha = 0.45;
    const flip = this.facing.x < -0.1;
    const bob = this.moving ? Math.round(Math.abs(Math.sin(this.walkT * 12)) * 3) : 0;
    const img = run.runes.isActive('netherite') ? Art.netherite(flip) : Art.player(this.skin, flip);
    const behind = this.facing.y < -0.5;
    const top = Math.round(this.y - img.height / 2 - bob);

    if (behind) this.drawWeapon(g);
    g.drawImage(img, Math.round(this.x - img.width / 2), top);
    // Shop armor shows as a colored chest plate.
    const plate = ARMOR_TIERS[this.armor].color;
    if (plate && !run.runes.isActive('netherite')) {
      g.fillStyle = plate;
      g.fillRect(Math.round(this.x - 15), top + 24, 30, 9);
      g.fillStyle = 'rgba(255,255,255,0.6)';
      g.fillRect(Math.round(this.x - 12), top + 25, 6, 3);
    }
    if (!behind) this.drawWeapon(g);

    if (this.shields > 0) {
      g.strokeStyle = 'rgba(127, 208, 255, 0.75)';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(this.x, this.y, 30 + Math.sin(performance.now() / 150) * 2, 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  drawWeapon(g) {
    const w = Weapons.byId(this.weapon);
    const icon = Weapons.icon(w, this.owned[w.id]);
    const base = Math.atan2(this.facing.y, this.facing.x);
    let ang = base;
    let dist = 20;
    if (this.swing) {
      const p = this.swing.t / this.swing.dur;
      if (w.id === 'spear') dist = 20 + Math.sin(p * Math.PI) * 44;
      else if (w.type === 'melee') ang = base - 1.1 + 2.2 * p;
      else dist = 20 - Math.sin(p * Math.PI) * 4;

      if (w.type === 'melee' && w.id !== 'spear') {
        g.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        g.lineWidth = w.id === 'mace' || w.id === 'axe' ? 8 : 5;
        g.beginPath();
        g.arc(this.x, this.y + 4, w.range - 10, base - 1.1, ang);
        g.stroke();
      }
    }
    g.save();
    g.translate(this.x + Math.cos(ang) * dist, this.y + 4 + Math.sin(ang) * dist);
    g.rotate(w.id === 'bow' ? ang : w.id === 'bombs' ? 0 : ang + Math.PI / 4);
    g.drawImage(icon, -icon.width / 2, -icon.height / 2);
    g.restore();
  }
}
