// Weapon stats and damage upgrades. Damage is in health points; zombies and skeletons have 20.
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

  // range is reach in pixels for melee, and travel distance for projectiles.
  // Bombs explode where they land and hurt everything within blast pixels.
  const LIST = [
    { key: 1, id: 'sword', name: 'Sword', type: 'melee', cooldown: 0.3, damage: 10, range: 52, cone: 1.0, tiered: true, cost: 0 },
    { key: 2, id: 'wand', name: 'Fire Wand', type: 'ranged', cooldown: 0.14, damage: 5, range: 320, projSpeed: 520, tiered: false, cost: 150 },
    { key: 3, id: 'spear', name: 'Spear', type: 'melee', cooldown: 0.6, damage: 10, range: 104, cone: 0.4, tiered: true, cost: 200 },
    { key: 4, id: 'mace', name: 'Mace', type: 'melee', cooldown: 0.7, damage: 20, range: 54, cone: 1.1, tiered: true, cost: 250 },
    { key: 5, id: 'bow', name: 'Bow', type: 'ranged', cooldown: 0.32, damage: 10, range: 640, projSpeed: 700, tiered: false, cost: 300 },
    { key: 6, id: 'axe', name: 'Battle Axe', type: 'melee', cooldown: 0.75, damage: 26, range: 62, cone: 1.5, tiered: true, cost: 450 },
    { key: 7, id: 'bombs', name: 'Bombs', type: 'ranged', cooldown: 0.9, damage: 30, range: 260, projSpeed: 380, blast: 70, tiered: false, cost: 600 },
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
    if (w.id === 'bombs') return { ...base, m: '#3b3b4f', w: '#ffffff' };
    return { ...base, h: '#e0902f' };
  }

  function label(w, level) {
    if (w.tiered) return `${LEVELS[level].name} ${w.name}`;
    return level > 0 ? `${w.name} +${level}` : w.name;
  }

  function icon(w, level, scale = 3) {
    return Art.icon(w.id, iconColors(w, level), `${w.id}-${level}`, scale);
  }

  return { LEVELS, MAX_LEVEL, UPGRADE_COST, list: LIST, byId, damage, label, icon };
})();
