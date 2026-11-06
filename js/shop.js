// The shop opens any time during a battle (Enter) and pauses the game.
// Coins come from beating enemies and clearing waves.
const SHOP = {
  potion: 120,
  armor: [300, 700, 1400, 2500],
  speed: [150, 250, 400, 600, 900],
  rate: [150, 250, 400, 600, 900],
  runeDur: [400, 800, 1500],
  runeCd: [400, 800, 1500],
  runePower: [500, 1000, 2000],
};

const Shop = (() => {
  const grid = document.getElementById('shopGrid');
  const coinsEl = document.getElementById('shopCoins');
  const icons = new Map();

  function iconUrl(key, make) {
    if (!icons.has(key)) icons.set(key, make().toDataURL());
    return icons.get(key);
  }

  // One card per thing to buy. price is null when it's sold out or maxed; 0 means a free action.
  function items(run) {
    const p = run.player;
    const list = [];

    // Weapons: buy one to hold it. Owned weapons can be equipped for free.
    // The weapon in your hand is the one you can upgrade.
    for (const w of Weapons.list) {
      const lv = p.owned[w.id];
      const inHand = p.weapon === w.id;
      if (lv === undefined) {
        list.push({ key: 'w-' + w.id, icon: () => Weapons.icon(w, 0, 6), name: w.name, info: w.desc, price: w.cost,
          buy: () => { p.owned[w.id] = 0; p.weapon = w.id; } });
      } else if (!inHand) {
        list.push({ key: 'we-' + w.id + lv, icon: () => Weapons.icon(w, lv, 6), name: w.name, info: `Owned. ${Weapons.label(w, lv)}`, price: 0, tag: 'EQUIP',
          buy: () => { p.weapon = w.id; p.swing = null; } });
      } else if (lv < Weapons.MAX_LEVEL) {
        list.push({ key: 'w-' + w.id + lv, icon: () => Weapons.icon(w, lv + 1, 6), name: w.name, info: `In hand. Upgrade ${lv + 1}/3: ${Weapons.label(w, lv + 1)}`, price: Weapons.UPGRADE_COST[lv], hand: true,
          buy: () => { p.owned[w.id] = lv + 1; } });
      } else {
        list.push({ key: 'w-' + w.id + lv, icon: () => Weapons.icon(w, lv, 6), name: w.name, info: 'In hand. Fully upgraded', price: null, hand: true });
      }
    }

    list.push({ key: 'potion', icon: () => Art.item('potion', 6), name: 'Health Potion', info: `Heals to max (Ctrl). Have ${p.potions}/${MAX_POTIONS}`,
      price: p.potions < MAX_POTIONS ? SHOP.potion : null, buy: () => { p.potions++; } });
    const nextArmor = ARMOR_TIERS[p.armor + 1];
    list.push({ key: 'armor' + p.armor, icon: () => Art.item('chest', 6, nextArmor ? nextArmor.color : ARMOR_TIERS[p.armor].color), name: nextArmor ? nextArmor.name : ARMOR_TIERS[p.armor].name,
      info: nextArmor ? `Take ${Math.round(nextArmor.cut * 100)}% less damage` : 'Best armor', price: nextArmor ? SHOP.armor[p.armor] : null, buy: () => { p.armor++; } });
    list.push(levelItem('speed', 'boots', 'Speed', p.speedLevel, SHOP.speed, '+10% speed', () => { p.speedLevel++; }));
    list.push(levelItem('rate', 'bolt', 'Fire Rate', p.rateLevel, SHOP.rate, 'Attack 10% faster', () => { p.rateLevel++; }));

    // Pets: buy them, then upgrade each one 3 times.
    PET_ORDER.forEach(id => {
      const pt = PET_TYPES[id];
      const pet = run.pets.find(x => x.type === id);
      const icon = () => Art.pet(id, false, 4);
      if (!pet) {
        list.push({ key: 'pet-' + id, icon, name: pt.name, info: pt.desc, price: pt.cost, buy: () => run.addPet(id) });
      } else if (pet.level < PET_UPGRADE.max) {
        list.push({ key: 'pet-' + id, icon, name: pt.name, info: `Upgrade ${pet.level + 1}/${PET_UPGRADE.max}: stronger, faster`,
          price: PET_UPGRADE.cost[pet.level], buy: () => { pet.level++; } });
      } else {
        list.push({ key: 'pet-' + id, icon, name: pt.name, info: 'Fully upgraded', price: null });
      }
    });

    const rn = run.runes;
    list.push(levelItem('runeDur', 'rune', 'Rune Time', rn.durLevel, SHOP.runeDur, `Runes last +${RUNE_UPGRADE.duration}s`, () => { rn.durLevel++; }));
    list.push(levelItem('runeCd', 'clock', 'Rune Recharge', rn.cdLevel, SHOP.runeCd, `Runes recharge ${RUNE_UPGRADE.cooldown}s faster`, () => { rn.cdLevel++; }));
    list.push(levelItem('runePower', 'runepower', 'Rune Power', rn.powerLevel, SHOP.runePower, `Runes do ${Math.round(RUNE_UPGRADE.power * 100)}% more`, () => { rn.powerLevel++; }));
    return list;
  }

  function levelItem(id, icon, name, level, prices, what, buy) {
    const max = prices.length;
    return { key: id + level, icon: () => Art.item(icon, 6), name, info: level < max ? `${what} (${level}/${max})` : `Maxed (${max}/${max})`,
      price: level < max ? prices[level] : null, buy };
  }

  function render(run) {
    coinsEl.textContent = run.player.coins;
    grid.innerHTML = '';
    for (const it of items(run)) {
      const b = document.createElement('button');
      b.className = 'card';
      b.dataset.nav = '';
      b.dataset.shop = it.key;
      const can = it.price !== null && run.player.coins >= it.price;
      if (it.hand) b.classList.add('hand');
      if (it.price === null) b.classList.add('done');
      else if (!can) b.classList.add('poor');
      const img = document.createElement('img');
      img.src = iconUrl(it.key, it.icon);
      img.alt = '';
      const name = document.createElement('span');
      name.className = 'cname';
      name.textContent = it.name;
      const info = document.createElement('span');
      info.className = 'cinfo';
      info.textContent = it.info;
      const price = document.createElement('span');
      price.className = 'cprice';
      price.textContent = it.tag || (it.price === null ? (it.hand ? 'IN HAND' : 'SOLD') : `${it.price}c`);
      b.append(img, name, info, price);
      grid.appendChild(b);
    }
  }

  function buy(run, key) {
    const it = items(run).find(x => x.key === key);
    if (!it || it.price === null) return;
    if (run.player.coins < it.price) {
      Sound.play('nope');
      return;
    }
    run.player.coins -= it.price;
    it.buy();
    Sound.play(it.price ? 'buy' : 'select');
  }

  return { render, buy };
})();
