// Weapon stats and damage upgrades. Damage is in health points; a zombie starts with 20.
// You hold one weapon at a time. Buy and equip weapons in the shop.
const Weapons = (() => {
  // Every weapon can be upgraded 3 times in the shop. Metal weapons change metal as they go.
  const LEVELS = [
    { name: 'Iron', mult: 1.0, color: '#c4ccd4' },
    { name: 'Steel', mult: 1.3, color: '#7fb2e6' },
    { name: 'Gold', mult: 1.6, color: '#ffd23f' },
    { name: 'Diamond', mult: 2.0, color: '#7ff7ff' },
  ];
  const MAX_LEVEL = LEVELS.length - 1;
  const UPGRADE_COST = [150, 350, 700];

  // type: melee swings hit everything in a cone, ranged fires a shot,
  // zap chains lightning between enemies, boomerang flies out and comes back.
  // range is reach in pixels for melee, and travel distance for everything else.
  // art picks the icon when a weapon shares a look with another one.
  const LIST = [
    { id: 'sword', name: 'Sword', desc: 'Quick slashes', type: 'melee', cooldown: 0.3, damage: 10, range: 52, cone: 1.0, tiered: true, cost: 0 },
    { id: 'wand', name: 'Fire Wand', desc: 'Rapid fireballs', type: 'ranged', shot: 'fire', cooldown: 0.14, damage: 5, range: 320, projSpeed: 520, cost: 150, art: 'wand' },
    { id: 'spear', name: 'Spear', desc: 'Long poke', type: 'melee', cooldown: 0.6, damage: 10, range: 104, cone: 0.4, tiered: true, cost: 200 },
    { id: 'whip', name: 'Whip', desc: 'Lashes far ahead', type: 'melee', cooldown: 0.45, damage: 9, range: 140, cone: 0.45, cost: 250 },
    { id: 'mace', name: 'Mace', desc: 'Heavy smash', type: 'melee', cooldown: 0.7, damage: 20, range: 54, cone: 1.1, tiered: true, cost: 250 },
    { id: 'bow', name: 'Bow', desc: 'Long-range arrows', type: 'ranged', shot: 'arrow', cooldown: 0.32, damage: 10, range: 640, projSpeed: 700, cost: 300 },
    { id: 'icewand', name: 'Ice Wand', desc: 'Freezes enemies in place', type: 'ranged', shot: 'ice', cooldown: 0.5, damage: 4, range: 380, projSpeed: 480, freeze: 2.2, cost: 350, art: 'wand' },
    { id: 'zapwand', name: 'Lightning Wand', desc: 'Shocks 5 enemies at a time', type: 'zap', cooldown: 0.4, damage: 3, range: 300, chain: 5, cost: 400, art: 'wand' },
    { id: 'axe', name: 'Battle Axe', desc: 'Wide, strong swing', type: 'melee', cooldown: 0.75, damage: 26, range: 62, cone: 1.5, tiered: true, cost: 450 },
    { id: 'boomerang', name: 'Boomerang Sword', desc: 'Flies out and comes back', type: 'boomerang', cooldown: 0.3, damage: 14, range: 300, projSpeed: 540, tiered: true, cost: 500 },
    { id: 'bombs', name: 'Bombs', desc: 'Big explosions', type: 'ranged', shot: 'bomb', cooldown: 0.9, damage: 30, range: 260, projSpeed: 380, blast: 70, cost: 600 },
  ];

  const byId = id => LIST.find(w => w.id === id);

  function damage(w, level) {
    return w.damage * LEVELS[level].mult;
  }

  // Colors for the weapon icon. Metal weapons show their level by color; the others keep one look.
  function iconColors(w, level) {
    const base = { h: '#8a5a2b', w: '#4a3426', s: '#f4f1e6', f: '#ff7a1a', y: '#ffe14a' };
    if (w.tiered) return { ...base, m: LEVELS[level].color };
    if (w.id === 'wand') return { ...base, h: '#9b5de5' };
    if (w.id === 'icewand') return { ...base, h: '#7fb2e6', f: '#7ff7ff', y: '#ffffff' };
    if (w.id === 'zapwand') return { ...base, h: '#3b4fb8', f: '#ffe14a', y: '#ffffff' };
    if (w.id === 'whip') return { ...base, h: '#a0703c', w: '#4a3426' };
    if (w.id === 'bombs') return { ...base, m: '#3b3b4f', w: '#ffffff' };
    return { ...base, h: '#e0902f' };
  }

  function label(w, level) {
    if (w.tiered) return `${LEVELS[level].name} ${w.name}`;
    return level > 0 ? `${w.name} +${level}` : w.name;
  }

  function icon(w, level, scale = 3) {
    return Art.icon(w.art || w.id, iconColors(w, level), `${w.id}-${level}`, scale);
  }

  return { LEVELS, MAX_LEVEL, UPGRADE_COST, list: LIST, byId, damage, label, icon };
})();
