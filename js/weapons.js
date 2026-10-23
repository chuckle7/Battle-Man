// Weapon stats and metal tiers. Damage is in health points; zombies and skeletons have 20.
const Weapons = (() => {
  // Metal tiers apply to the sword, mace and spear.
  const TIERS = {
    iron: { name: 'Iron', mult: 1.0, color: '#c4ccd4', weight: 60 },
    steel: { name: 'Steel', mult: 1.2, color: '#7fb2e6', weight: 25 },
    gold: { name: 'Gold', mult: 1.4, color: '#ffd23f', weight: 11 },
    diamond: { name: 'Diamond', mult: 1.7, color: '#7ff7ff', weight: 4 },
  };
  const TIER_ORDER = ['iron', 'steel', 'gold', 'diamond'];

  // range is reach in pixels for melee, and travel distance for projectiles.
  const LIST = [
    { key: 1, id: 'wand', name: 'Fire Wand', type: 'ranged', cooldown: 0.14, damage: 5, range: 320, projSpeed: 520, tiered: false },
    { key: 2, id: 'sword', name: 'Sword', type: 'melee', cooldown: 0.3, damage: 10, range: 52, cone: 1.0, tiered: true },
    { key: 3, id: 'mace', name: 'Mace', type: 'melee', cooldown: 0.7, damage: 20, range: 54, cone: 1.1, tiered: true },
    { key: 4, id: 'spear', name: 'Spear', type: 'melee', cooldown: 0.6, damage: 10, range: 104, cone: 0.4, tiered: true },
    { key: 5, id: 'bow', name: 'Bow', type: 'ranged', cooldown: 0.32, damage: 10, range: 640, projSpeed: 700, tiered: false },
  ];

  const byId = id => LIST.find(w => w.id === id);

  function damage(w, tier) {
    return w.tiered ? w.damage * TIERS[tier].mult : w.damage;
  }

  function rollTier() {
    let r = Math.random() * TIER_ORDER.reduce((n, t) => n + TIERS[t].weight, 0);
    for (const t of TIER_ORDER) {
      r -= TIERS[t].weight;
      if (r < 0) return t;
    }
    return 'iron';
  }

  // Colors for the weapon icon. The wand and bow have one tier each, shown by their color.
  function iconColors(w, tier) {
    const base = { h: '#8a5a2b', w: '#4a3426', s: '#f4f1e6', f: '#ff7a1a', y: '#ffe14a' };
    if (w.tiered) return { ...base, m: TIERS[tier].color };
    if (w.id === 'wand') return { ...base, h: '#9b5de5' };
    return { ...base, h: '#e0902f' };
  }

  function label(w, tier) {
    return w.tiered ? `${TIERS[tier].name} ${w.name}` : w.name;
  }

  function icon(w, tier, scale = 3) {
    return Art.icon(w.id, iconColors(w, tier), `${w.id}-${tier}`, scale);
  }

  return { TIERS, TIER_ORDER, list: LIST, byId, damage, rollTier, label, icon };
})();
