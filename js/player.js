// The player: movement, health, armor, weapons and attacks.
class Player {
  constructor(skin) {
    this.skin = skin;
    this.x = WORLD.W / 2;
    this.y = 340;
    this.r = 14;
    this.speed = 190;
    this.maxHealth = 100;
    this.health = 100;
    this.armor = 0; // hits left before the armor breaks
    this.facing = { x: 1, y: 0 };
    this.owned = { sword: 'iron' }; // weapon id -> tier ('base' for the wand and bow)
    this.weapon = 'sword';
    this.cooldown = 0;
    this.invuln = 0;
    this.swing = null;
    this.moving = false;
    this.walkT = 0;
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

    for (const w of Weapons.list) {
      if (Input.wasPressed('Digit' + w.key) || Input.wasPressed('Numpad' + w.key)) this.equip(w.id, run);
    }

    this.cooldown -= dt;
    this.invuln -= dt;
    if (this.swing) {
      this.swing.t += dt;
      if (this.swing.t >= this.swing.dur) this.swing = null;
    }
    if (Input.attackHeld() && this.cooldown <= 0) this.attack(run);
  }

  equip(id, run) {
    if (!this.owned[id]) {
      run.text(this.x, this.y - 40, 'NOT FOUND YET', '#d9d6f0', 8);
      return;
    }
    if (this.weapon !== id) {
      this.weapon = id;
      this.swing = null;
      Sound.play('select');
    }
  }

  attack(run) {
    const w = Weapons.byId(this.weapon);
    const dmg = Weapons.damage(w, this.owned[w.id]);
    const fx = this.facing.x, fy = this.facing.y;
    this.cooldown = w.cooldown;

    if (w.type === 'ranged') {
      const fire = w.id === 'wand';
      run.projectiles.push({
        owner: 'player', kind: fire ? 'fire' : 'arrow',
        x: this.x + fx * 20, y: this.y + 4 + fy * 20,
        vx: fx * w.projSpeed, vy: fy * w.projSpeed,
        life: w.range / w.projSpeed, dmg, r: fire ? 7 : 5,
      });
      this.swing = { t: 0, dur: 0.1 };
      Sound.play(fire ? 'fire' : 'bow');
      return;
    }

    this.swing = { t: 0, dur: w.id === 'spear' ? 0.18 : 0.16 };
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
    Sound.play(w.id === 'mace' ? 'smash' : 'swing');
  }

  // Returns true when the hit landed (false while blinking after a previous hit).
  hurt(amount, run) {
    if (this.invuln > 0 || this.health <= 0) return false;
    if (this.armor > 0) {
      this.armor--;
      this.invuln = 0.6;
      if (this.armor === 0) {
        // A broken armor counts as damage for the streak and the no-hit bonus.
        run.scoring.onDamaged();
        run.text(this.x, this.y - 40, 'ARMOR BROKE!', '#7fd0ff', 10);
        Sound.play('armorBreak');
      } else {
        run.text(this.x, this.y - 40, 'BLOCK', '#7fd0ff', 10);
        Sound.play('block');
      }
      return true;
    }
    this.invuln = 1.0;
    this.health = Math.max(0, this.health - Math.round(amount));
    run.scoring.onDamaged();
    run.shake = 8;
    Sound.play('hurt');
    return true;
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  // 'new', 'upgrade', or 'same' when the pickup would not help.
  weaponResult(id, tier) {
    const cur = this.owned[id];
    if (!cur) return 'new';
    if (Weapons.byId(id).tiered && Weapons.TIER_ORDER.indexOf(tier) > Weapons.TIER_ORDER.indexOf(cur)) return 'upgrade';
    return 'same';
  }

  giveWeapon(id, tier) {
    const res = this.weaponResult(id, tier);
    if (res === 'same') return res;
    this.owned[id] = tier;
    if (res === 'new') this.weapon = id;
    return res;
  }

  draw(g) {
    if (this.invuln > 0 && Math.floor(this.invuln * 14) % 2 === 0) g.globalAlpha = 0.45;
    const flip = this.facing.x < -0.1;
    const bob = this.moving ? Math.round(Math.abs(Math.sin(this.walkT * 12)) * 3) : 0;
    const img = Art.player(this.skin, flip);
    const behind = this.facing.y < -0.5;

    if (behind) this.drawWeapon(g);
    g.drawImage(img, Math.round(this.x - img.width / 2), Math.round(this.y - img.height / 2 - bob));
    if (!behind) this.drawWeapon(g);

    if (this.armor > 0) {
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
        g.lineWidth = w.id === 'mace' ? 8 : 5;
        g.beginPath();
        g.arc(this.x, this.y + 4, w.range - 10, base - 1.1, ang);
        g.stroke();
      }
    }
    g.save();
    g.translate(this.x + Math.cos(ang) * dist, this.y + 4 + Math.sin(ang) * dist);
    g.rotate(w.id === 'bow' ? ang : ang + Math.PI / 4);
    g.drawImage(icon, -icon.width / 2, -icon.height / 2);
    g.restore();
  }
}
