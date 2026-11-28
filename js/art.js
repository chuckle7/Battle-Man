// Pixel-art sprites drawn in code, character skins, and the destroyed-city backgrounds.

// Shared world layout: the canvas size and where characters may walk.
const WORLD = { W: 960, H: 540, GROUND_Y: 130, x0: 24, x1: 936, y0: 152, y1: 516 };

const Art = (() => {
  const OUTLINE = '#1d1b26';

  // '.' is transparent and 'k' is the outline; other letters come from a palette.
  const SPRITES = {
    player: [
      '....kkkkkkkk....',
      '...khhhhhhhhk...',
      '...khhhhhhhhk...',
      '...kssssssssk...',
      '...kskssssksk...',
      '...kssssssssk...',
      '...kssskksssk...',
      '....kkkkkkkk....',
      '..kbbbbbbbbbbk..',
      '.ksbbbbbbbbbbsk.',
      '.ksbbbbbbbbbbsk.',
      '..kcccccccccck..',
      '...kppppppppk...',
      '...kpppkkpppk...',
      '...kwwwkkwwwk...',
      '...kkkkkkkkkk...',
    ],
    // Zombies face right with both arms stretched out in front. Two frames for walking legs.
    zombie: [
      '....kkkkkkkk......',
      '...kggggggggk.....',
      '...kgggdggggk.....',
      '...kggggggdgk.....',
      '...kggekggekk.....',
      '...kggggggggk.....',
      '...kgggkkkkgk.....',
      '....kkkkkkkk......',
      '....kttttttkkkkkk.',
      '....kttdtttggggggk',
      '....kttttttkkkkkk.',
      '....ktttttdggggggk',
      '....kttttttkkkkkk.',
      '....kppppppk......',
      '....kppkkppk......',
      '...kppk..kppk.....',
      '...kkkk..kkkk.....',
    ],
    zombie2: [
      '....kkkkkkkk......',
      '...kggggggggk.....',
      '...kgggdggggk.....',
      '...kggggggdgk.....',
      '...kggekggekk.....',
      '...kggggggggk.....',
      '...kgggkkkkgk.....',
      '....kkkkkkkk......',
      '....kttttttkkkkkk.',
      '....kttdtttggggggk',
      '....kttttttkkkkkk.',
      '....ktttttdggggggk',
      '....kttttttkkkkkk.',
      '....kppppppk......',
      '....kppkkppk......',
      '....kppkkppk......',
      '....kkkkkkkk......',
    ],
    slime: [
      '...kkkkkk...',
      '..kllllllk..',
      '.kllwwllllk.',
      '.klwllllllk.',
      'kllllllllllk',
      'kllwkllwkllk',
      'kllllllllllk',
      'kddddddddddk',
      '.kkkkkkkkkk.',
    ],
    // Pets face right: b body, w belly, a tail tip (flame, frost or leaf), e eye.
    pet: [
      '........k.k.',
      '.......kbkbk',
      'aa.....kbbbk',
      'aak...kbbebk',
      '.akkkkkkbbbk',
      '..kbbbbbbbk.',
      '..kbwwwwwbk.',
      '..kbk..kbk..',
      '..kkk..kkk..',
    ],
    yeti: [
      '..kkkkkkkk..',
      '.kbbbbbbbbk.',
      '.kbaebbeabk.',
      '.kbbbwwbbbk.',
      'kkbbbbbbbbkk',
      'kbkbwwwwbkbk',
      'kbkbwwwwbkbk',
      '.kkbbbbbbkk.',
      '..kbbkkbbk..',
      '..kkkk.kkkk.',
    ],
    skeleton: [
      '.....kkkkkk.....',
      '....kooooook....',
      '...kooooooook...',
      '...kokkookkok...',
      '...kokkookkok...',
      '...koookkoook...',
      '....kokokokk....',
      '.....kkkkkk.....',
      '....kokkkkok....',
      '...ookoooookoo..',
      '...o.kkkkkk.o...',
      '.....kooook.....',
      '.....ko..ok.....',
      '.....ko..ok.....',
      '.....ko..ok.....',
      '....kkk..kkk....',
    ],
    boss: [
      '...y.y.yy.y.y...',
      '...yyyyyyyyyy...',
      '...yyryyyyryy...',
      '..kggggggggggk..',
      '..kgekggggekgk..',
      '..kggggggggggk..',
      '..kggkkkkkkggk..',
      '..kggkwkwkwggk..',
      '.kkkkkkkkkkkkkk.',
      'kggkttttttttkggk',
      'kggkttyttyttkggk',
      'kggkttttttttkggk',
      '.kkkttttttttkkk.',
      '...kppppppppk...',
      '...kpppkkpppk...',
      '...kkkkkkkkkk...',
    ],
    // Skeleton bosses wear a crown: y crown, o bone.
    skelboss: [
      '....y.y..y.y....',
      '....yyyyyyyy....',
      '.....kkkkkk.....',
      '....kooooook....',
      '...kooooooook...',
      '...kokkookkok...',
      '...kokkookkok...',
      '...koookkoook...',
      '....kokokokk....',
      '.....kkkkkk.....',
      '....kokkkkok....',
      '...ookoooookoo..',
      '...o.kkkkkk.o...',
      '.....kooook.....',
      '.....ko..ok.....',
      '.....ko..ok.....',
      '.....ko..ok.....',
      '....kkk..kkk....',
    ],
    // Healers float behind the mobs and heal them: r robe, w trim, s face, e eyes, h staff, x glowing orb.
    healer: [
      '..........kk..',
      '....kkkk.kxxk.',
      '...krrrrkkxxk.',
      '..krrrrrrk.h..',
      '..krseesrk.h..',
      '..krssssrk.h..',
      '...kkkkkk..h..',
      '..krrrrrrkkh..',
      '.krrwwrrrrsh..',
      '.krrwwrrrrkh..',
      '.krrrrrrrrkh..',
      '.krrrrrrrrkh..',
      '.kkkkkkkkkkh..',
      '...kk..kk..h..',
    ],
    // Blazes are floating fire spirits: o flame, y hot flame, e eyes, r embers.
    blaze: [
      '....y..y....',
      '...yoyyoy...',
      '..kkkkkkkk..',
      '.kooooooook.',
      '.koekooekok.',
      '.kooooooook.',
      '.kokkkkkkok.',
      '..kooooook..',
      'r..kkkkkk..r',
      '.r..yooy..r.',
      '..r.oyyo.r..',
      '....yoyo....',
      '.....yo.....',
      '......y.....',
    ],
    // Poison snake faces right: b body, a stripes, e eye, r tongue.
    snake: [
      '..........kkkk..',
      '.........kbbbek.',
      '..kkkk...kbbbbkr',
      '.kbaabk.kbbkkk..',
      'kbbkkbbkbbk.....',
      'kbk..kbbbak.....',
      '.kk...kkkk......',
    ],
    // Air horse faces right: b body, a windy mane and tail, w belly, e eye.
    horse: [
      '.........kkk..',
      '........kaabk.',
      '.......kaabbek',
      'aa....kaabbbbk',
      'aak..kabbkkkk.',
      '.akkkkbbbk....',
      '..kbbbbbbbk...',
      '..kbwwwwwbk...',
      '..kbk...kbk...',
      '..kbk...kbk...',
      '..kkk...kkk...',
    ],
    // The Void Dragon faces right: b body, w wing, l belly, y horn, e eye, m teeth.
    dragon: [
      '..........kkkk..............',
      '.........kwwwwk.............',
      '........kwwwwwwk........yk..',
      '.......kwwwwwwwwk......kyk..',
      '......kwwwwwwwwwk.....kbbbk.',
      '.....kwwwkwwwkwwk....kbbebbk',
      'kk..kwwk.kwwk.kk..kkbbbbbbbk',
      'kbk..kkbbbbbbbbbbbbbbbbbbbmk',
      '.kbkkbbbbbbbbbbbbbbbbbbbkkk.',
      '..kbbbbbbbbbbllllllllbbbk...',
      '...kkbbbbbbbllllllllbbk.....',
      '.....kkbbbkkkkkkkkbbk.......',
      '.......kbk......kbk.........',
      '......kkkk.....kkkk.........',
    ],
    dragon2: [
      '............................',
      '............................',
      '........................yk..',
      '.......................kyk..',
      '......................kbbbk.',
      '.....................kbbebbk',
      'kk.......kkkkkkk..kkbbbbbbbk',
      'kbk..kkbbwwwwwwwkbbbbbbbbbmk',
      '.kbkkbbbkwwwwwwwwkbbbbbbkkk.',
      '..kbbbbbbkwwwwwwwwkbbbbk....',
      '...kkbbbbbkwwwwwkkkkbbk.....',
      '.....kkbbbkkkkkkkkbbk.......',
      '.......kbk......kbk.........',
      '......kkkk.....kkkk.........',
    ],
    // Water turtle: s shell, a shell pattern, d shell rim, b skin, e eye.
    turtle: [
      '..kkkkkk......',
      '.ksasasak..kk.',
      'ksasasasakkbbk',
      'ksssssssssbbek',
      'kddddddddkbbbk',
      '.kbkkkkkkbkkk.',
      '.kkk....kkk...',
    ],
    // Lightning hawk: b body, w belly, a wing, e eye, y beak and talons.
    hawk: [
      '........kk..',
      '.......kbbk.',
      '......kbbeyk',
      'kk...kbbbbk.',
      'kaak.kbbbbk.',
      '.kaaakbwwbk.',
      '..kaaaawwbk.',
      '...kkkbbbk..',
      '.....kyky...',
    ],
  };

  // 8x8 icons. Blades point up-right, so a 45 degree turn lines them up with a direction.
  // The minigun and the crossbow point right instead, and the fist is drawn without turning.
  const ICONS = {
    minigun: [
      '........',
      '..kkkkkk',
      'hhmmmmmm',
      'hhkkkkkk',
      'hhmmmmmm',
      '.hkkkkkk',
      '.h......',
      '........',
    ],
    crossbow: [
      '......h.',
      '.....sh.',
      '....s.h.',
      'wwwwwwmm',
      '....s.h.',
      '.....sh.',
      '......h.',
      '........',
    ],
    fists: [
      '.kkkkkk.',
      'kmkmkmmk',
      'kmmmmmmk',
      'kwmmmmmk',
      'kmmmmmmk',
      '.kmmmmk.',
      '..kmmk..',
      '...kk...',
    ],
    wand: [
      '......y.',
      '.....yfy',
      '......f.',
      '.....h..',
      '....h...',
      '...h....',
      '..h.....',
      '.h......',
    ],
    sword: [
      '......mm',
      '.....mmm',
      '....mmm.',
      '...mmm..',
      'w.mmm...',
      '.wmm....',
      '.hw.....',
      'h..w....',
    ],
    mace: [
      '.....m..',
      '....mmm.',
      '...mmmmm',
      '....mmm.',
      '...h.m..',
      '..h.....',
      '.h......',
      'h.......',
    ],
    spear: [
      '......mm',
      '.....mmm',
      '......m.',
      '.....h..',
      '....h...',
      '...h....',
      '..h.....',
      '.h......',
    ],
    bow: [
      '..sh....',
      '..s.h...',
      '..s..h..',
      '..s..h..',
      '..s..h..',
      '..s..h..',
      '..s.h...',
      '..sh....',
    ],
    axe: [
      '....mmm.',
      '...mmmmm',
      '...wmmmm',
      '...hwmm.',
      '..h..m..',
      '.h......',
      'h.......',
      '........',
    ],
    bombs: [
      '.....y..',
      '....w.y.',
      '...w....',
      '..kkk...',
      '.kmmmk..',
      '.kmwmk..',
      '.kmmmk..',
      '..kkk...',
    ],
    potion: [
      '...kk...',
      '...ww...',
      '..kwwk..',
      '.krrrrk.',
      'krrwrrrk',
      'krwrrrrk',
      'krrrrrrk',
      '.kkkkkk.',
    ],
    chest: [
      '.mm..mm.',
      'mmmmmmmm',
      'mwmmmmmm',
      '.mwmmmm.',
      '.mmmmmm.',
      '.mmmmmm.',
      '.mmmmmm.',
      '..mmmm..',
    ],
    star: [
      '...mm...',
      '...mm...',
      '..mmmm..',
      'mmmwmmmm',
      '.mmmmmm.',
      '..mmmm..',
      '.mm..mm.',
      'mm....mm',
    ],
    goldbar: [
      '........',
      '........',
      '..kkkkk.',
      '.kywwyok',
      'kyyyyook',
      'kooooook',
      '.kkkkkk.',
      '........',
    ],
    runepower: [
      '..kkkk..',
      '.kssssk.',
      'ksxssxsk',
      'ksxxxxsk',
      'ksxssxsk',
      'ksxssxsk',
      '.kssssk.',
      '..kkkk..',
    ],
    boots: [
      '..kkk...',
      '..kbbk..',
      '..kbbk..',
      '..kbbk..',
      '..kbbkkk',
      '.kbbbbbk',
      '.kkkkkkk',
      '........',
    ],
    bolt: [
      '....yy..',
      '...yy...',
      '..yy....',
      '.yyyyyy.',
      '....yy..',
      '...yy...',
      '..yy....',
      '.y......',
    ],
    rune: [
      '..kkkk..',
      '.kssssk.',
      'kssxsssk',
      'ksxxxssk',
      'ksssxssk',
      'kssxsssk',
      '.kssssk.',
      '..kkkk..',
    ],
    clock: [
      '..kkkk..',
      '.kwwwwk.',
      'kwwkwwwk',
      'kwwkwwwk',
      'kwwkkkwk',
      'kwwwwwwk',
      '.kwwwwk.',
      '..kkkk..',
    ],
    coin: [
      '..kkkk..',
      '.kyyyyk.',
      'kyywyyyk',
      'kywyyyyk',
      'kyyyyyok',
      'kyyyyook',
      '.kyoook.',
      '..kkkk..',
    ],
    heart: [
      '.rr..rr.',
      'rwwrrrrr',
      'rwrrrrrr',
      'rrrrrrrr',
      '.rrrrrr.',
      '..rrrr..',
      '...rr...',
      '........',
    ],
    armor: [
      '.kkkkkk.',
      'kbwwbbbk',
      'kbwbbbbk',
      'kbbbbbbk',
      'kbbbbbbk',
      '.kbbbbk.',
      '..kbbk..',
      '...kk...',
    ],
  };

  // Hats replace the top three rows of the player sprite.
  const HATS = {
    helmet: { name: 'Helmet', rows: ['....kkkkkkkk....', '...khhhhhhhhk...', '...khhhhhhhhk...'] },
    cap: { name: 'Cap', rows: ['....kkkkkkkk....', '...khhhhhhhhk...', '...khhhhhhhhhhk.'] },
    crown: { name: 'Crown', rows: ['...khkkhhkkhk...', '...khhhhhhhhk...', '...khhhhhhhhk...'] },
    hair: { name: 'Hair', rows: ['....kkkkkkkk....', '...khhhhhhhhk...', '...khsssssshk...'] },
  };
  const HAT_ORDER = ['helmet', 'cap', 'crown', 'hair'];
  function playerRows(hat) {
    const top = (HATS[hat] || HATS.helmet).rows;
    return top.concat(SPRITES.player.slice(3));
  }

  // Colors the skin maker can pick from.
  const SKIN_TONES = ['#f6c79a', '#f1b98b', '#e0b890', '#c98d5e', '#8a5a3c', '#5e3a24'];
  const CLOTH_COLORS = ['#e8372c', '#ff8a1f', '#ffd23f', '#9be15d', '#2f9e3c', '#2fd0e8', '#1f6fe0', '#2f4b9a',
    '#a14fe8', '#ff6fae', '#f4f1e6', '#8a5a2b', '#5a5060', '#1d1b26'];

  // Your own skin from the skin maker, saved in this browser.
  const MY_SKIN_KEY = 'battleman.myskin';
  const MY_SKIN = { name: 'My Skin', custom: true, hat: 'cap', ver: 0,
    pick: { hatStyle: 1, hat: 0, skin: 0, shirt: 6, pants: 7, shoes: 13 } };
  try {
    const saved = JSON.parse(localStorage.getItem(MY_SKIN_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      for (const k of Object.keys(MY_SKIN.pick)) if (Number.isInteger(saved[k])) MY_SKIN.pick[k] = saved[k];
    }
  } catch (e) { /* storage blocked */ }

  // How many choices each part of the skin maker has.
  const MAKER_PARTS = {
    hatStyle: HAT_ORDER.length,
    hat: CLOTH_COLORS.length,
    skin: SKIN_TONES.length,
    shirt: CLOTH_COLORS.length,
    pants: CLOTH_COLORS.length,
    shoes: CLOTH_COLORS.length,
  };

  function applyMySkin() {
    const k = MY_SKIN.pick;
    for (const part of Object.keys(MAKER_PARTS)) k[part] = ((k[part] % MAKER_PARTS[part]) + MAKER_PARTS[part]) % MAKER_PARTS[part];
    MY_SKIN.hat = HAT_ORDER[k.hatStyle];
    const pants = CLOTH_COLORS[k.pants];
    MY_SKIN.colors = {
      h: CLOTH_COLORS[k.hat], s: SKIN_TONES[k.skin], b: CLOTH_COLORS[k.shirt],
      c: shade(pants, -0.35), p: pants, w: CLOTH_COLORS[k.shoes],
    };
    MY_SKIN.ver++;
  }

  function saveMySkin() {
    try { localStorage.setItem(MY_SKIN_KEY, JSON.stringify(MY_SKIN.pick)); } catch (e) { /* storage blocked */ }
  }

  // Skins are cosmetic only: h helmet, s skin, b shirt, c belt, p pants, w boots.
  const SKINS = [
    { name: 'Blaze', colors: { h: '#e8372c', s: '#f6c79a', b: '#ff8a1f', c: '#6b3410', p: '#2f4b9a', w: '#3a2414' } },
    { name: 'Tide', colors: { h: '#1f6fe0', s: '#c98d5e', b: '#2fd0e8', c: '#173a7a', p: '#273050', w: '#151a2e' } },
    { name: 'Moss', colors: { h: '#2f9e3c', s: '#8a5a3c', b: '#9be15d', c: '#355e1e', p: '#5a3d22', w: '#2b1d10' } },
    { name: 'Frost', colors: { h: '#e8f6ff', s: '#f2d5c0', b: '#7ff7ff', c: '#3a7fbf', p: '#2a5fa0', w: '#bfefff' } },
    { name: 'Venom', colors: { h: '#3fbf3f', s: '#e0b890', b: '#9b3fe8', c: '#5ce65c', p: '#2a4a2a', w: '#1a2a1a' } },
    { name: 'Volt', colors: { h: '#ffe14a', s: '#f1c49b', b: '#2f5fff', c: '#ffe14a', p: '#1a2a6a', w: '#111a3a' } },
    { name: 'Gale', colors: { h: '#d0f0e8', s: '#f6d2b0', b: '#9ff0d8', c: '#ffffff', p: '#5fa8a0', w: '#3f7a74' } },
    MY_SKIN,
  ];

  const ZOMBIE = { g: '#6fcf5a', d: '#4c9a3e', e: '#fff36b', t: '#8a5cc4', p: '#4a5a8a' };
  const SKELETON = { o: '#f4f1e6' };
  const ICE_SKELETON = { o: '#a8e4ff' };
  const LAVA_ZOMBIE = { g: '#d8542a', d: '#ffb02e', e: '#ffe14a', t: '#3a2a2a', p: '#2a1a1a' };
  const DIRT_ZOMBIE = { g: '#b08350', d: '#6b4a2a', e: '#ffe14a', t: '#5a3d22', p: '#3a2a1a' };
  const ICE_ZOMBIE = { g: '#a8e4ff', d: '#e8f6ff', e: '#1f6fe0', t: '#2f5f9a', p: '#1f3f6a' };
  const LAVA_SKELETON = { o: '#ff8a3a' };
  const HEALER = { r: '#f4f1e6', w: '#5ce65c', s: '#9be15d', e: '#1d1b26', h: '#8a5a2b', x: '#7dffb0' };
  const BLAZE = { o: '#ff8a1f', y: '#ffe14a', e: '#ffffff', r: '#c8452a' };
  const DRAGON = { b: '#3a2d6e', w: '#38c8c8', l: '#8a7fd8', y: '#f4f1e6', e: '#ffe14a', m: '#ffffff' };
  const SLIME = { l: '#7be36b', d: '#4fae4a', w: '#e8ffe0' };
  const NETHERITE = { h: '#3a3340', s: '#5a5060', b: '#4a4250', c: '#b48cff', p: '#2e2834', w: '#1f1b24' };
  const PETS = {
    fox: { rows: 'pet', scale: 3, colors: { b: '#ff7a1a', w: '#fff0d6', a: '#ffe14a', e: '#1d1b26' } },
    yeti: { rows: 'yeti', scale: 3, colors: { b: '#e8f6ff', w: '#a8d8f0', a: '#7ff7ff', e: '#1f6fe0' } },
    dog: { rows: 'pet', scale: 3, colors: { b: '#a0703c', w: '#e0c290', a: '#7ed957', e: '#1d1b26' } },
    turtle: { rows: 'turtle', scale: 3, colors: { s: '#2f8fd8', a: '#7fd0ff', d: '#1f5f9a', b: '#7be3b0', e: '#1d1b26' } },
    hawk: { rows: 'hawk', scale: 3, colors: { b: '#3b4fb8', w: '#ffffff', a: '#ffe14a', e: '#ffffff', y: '#ffb02e' } },
    snake: { rows: 'snake', scale: 3, colors: { b: '#5ce65c', a: '#9b3fe8', e: '#ffe14a', r: '#ff3b3b' } },
    horse: { rows: 'horse', scale: 3, colors: { b: '#e8f6ff', a: '#7fe8d8', w: '#bfefff', e: '#1d1b26' } },
  };
  const ITEM_COLORS = {
    potion: { r: '#ff4f7a', w: '#ffffff' },
    booster: { r: '#ffb02e', w: '#ffffff' },
    star: { m: '#ffe14a', w: '#ffffff' },
    goldbar: { y: '#ffd23f', o: '#e0902f', w: '#ffffff' },
    chest: { m: '#c4ccd4', w: '#ffffff' },
    runepower: { s: '#5a1a1a', x: '#ffe14a' },
    boots: { b: '#ff8a1f' },
    bolt: { y: '#ffe14a' },
    rune: { s: '#6f6a8a', x: '#7ff7ff' },
    clock: { w: '#ffffff' },
    coin: { y: '#ffd23f', o: '#e0902f', w: '#ffffff' },
  };

  // Boss names are placeholders until the final designs are picked.
  const BOSSES = [
    { name: 'Rubble King', colors: { y: '#ffd23f', r: '#ff4fa0', g: '#7fd36a', e: '#ffffff', w: '#ffffff', t: '#c0563a', p: '#5b4636' } },
    { name: 'Bone Baron', colors: { y: '#d9d9e8', r: '#5ce1e6', g: '#e8e4d4', e: '#5ce1e6', w: '#ffffff', t: '#4b3b8f', p: '#2b2440' } },
    { name: 'Smog Giant', colors: { y: '#9aa0b5', r: '#ffe14a', g: '#8fa3b8', e: '#ffe14a', w: '#ffffff', t: '#3d4a5c', p: '#2a3240' } },
    { name: 'Gravel Grump', colors: { y: '#ff914d', r: '#7ed957', g: '#c49a6c', e: '#ffffff', w: '#ffffff', t: '#6b8f3a', p: '#4a3a2a' } },
  ];
  const SKEL_BOSSES = [
    { name: 'Skeleton King', colors: { o: '#f4f1e6', y: '#ffd23f' } },
    { name: 'Frost Lich', colors: { o: '#a8e4ff', y: '#7ff7ff' } },
    { name: 'Bone Tyrant', colors: { o: '#e8d4b0', y: '#ff5a3a' } },
  ];

  const cache = new Map();

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function build(rows, colors, scale, flip, flash) {
    const h = rows.length, w = rows[0].length;
    const c = makeCanvas(w * scale, h * scale);
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch === '.') continue;
        const col = flash ? '#ffffff' : (ch === 'k' ? OUTLINE : colors[ch]);
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect((flip ? w - 1 - x : x) * scale, y * scale, scale, scale);
      }
    }
    return c;
  }

  function get(kind, rows, colors, id, scale, flip = false, flash = false) {
    const key = `${kind}|${id}|${scale}|${flip ? 1 : 0}|${flash ? 1 : 0}`;
    let c = cache.get(key);
    if (!c) {
      c = build(rows, colors, scale, flip, flash);
      cache.set(key, c);
    }
    return c;
  }

  // ---------- City backgrounds ----------

  // One bright palette per level; the level changes after each boss.
  const LEVELS = [
    { sky: ['#6ec6ff', '#8fd4ff', '#b8e6ff'], sun: '#fff3a0', far: '#9cc9e6',
      bld: ['#ff8c61', '#ffc75f', '#7bd389', '#5fb4e6', '#c38bff'], win: '#35325e', lit: '#fff1a8',
      walk: '#c9c0b6', ground: '#a39a91', road: '#6f6a73', line: '#ffe14a', rubble: ['#d6cabe', '#8e8378', '#d7a77a'], smoke: '#f2f2f7' },
    { sky: ['#ff7e67', '#ffa96b', '#ffd8a8'], sun: '#fff0c2', far: '#e88d7a',
      bld: ['#6a4c93', '#c06c84', '#f67280', '#355c7d', '#f8b195'], win: '#2d2342', lit: '#ffe29a',
      walk: '#d3b8a8', ground: '#a88f86', road: '#6e5d6b', line: '#fff0a0', rubble: ['#e0c3b2', '#8a6f69', '#f2a97e'], smoke: '#fde2d4' },
    { sky: ['#1b1d4d', '#2c2f73', '#454aa3'], sun: '#f4f1e6', far: '#33367f',
      bld: ['#3b4b8a', '#5a3f8a', '#2f6f8a', '#6b4f9a', '#3f7a6a'], win: '#20203a', lit: '#ffe066',
      walk: '#7c7f99', ground: '#5e6178', road: '#41435a', line: '#ffd23f', rubble: ['#8d90ab', '#4a4c60', '#9a86b8'], smoke: '#b9bde0' },
    { sky: ['#b388ff', '#c9a6ff', '#e6d4ff'], sun: '#ffffff', far: '#b49ae0',
      bld: ['#ff6fae', '#5ce1e6', '#ffde59', '#7ed957', '#ff914d'], win: '#4a2f6e', lit: '#ffffff',
      walk: '#d9c8e8', ground: '#a996b8', road: '#6f5f80', line: '#ffffff', rubble: ['#e6d4f2', '#7f6b91', '#ffb3d1'], smoke: '#ffffff' },
  ];

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
    return '#' + ((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1);
  }

  applyMySkin();

  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function blockEllipse(g, cx, cy, rx, ry, color) {
    g.fillStyle = color;
    for (let y = -ry; y <= ry; y += 4) {
      for (let x = -rx; x <= rx; x += 4) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) g.fillRect(cx + x, cy + y, 4, 4);
      }
    }
  }

  function background(level) {
    const L = LEVELS[level % LEVELS.length];
    const GY = WORLD.GROUND_Y;
    const c = makeCanvas(WORLD.W, WORLD.H);
    const g = c.getContext('2d');
    const rand = rng(level * 7919 + 101);
    const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));

    // Sky in flat bands, plus a blocky sun or moon.
    const bh = Math.ceil(GY / L.sky.length);
    L.sky.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * bh, WORLD.W, bh); });
    blockEllipse(g, 820, 34, 20, 20, L.sun);

    // Far skyline.
    g.fillStyle = L.far;
    for (let x = 0; x < WORLD.W;) {
      const w = ri(30, 60), h = ri(24, 56);
      g.fillRect(x, GY - h, w, h);
      x += w;
    }

    // Broken buildings with jagged tops and some smashed windows.
    const smoke = [];
    const step = 6;
    for (let x = -ri(0, 20); x < WORLD.W;) {
      const w = ri(64, 120), h = ri(56, 112), top = GY - h;
      const col = L.bld[ri(0, L.bld.length - 1)];
      const dark = shade(col, -0.25), light = shade(col, 0.25);
      const broken = rand() < 0.75;
      const side = rand() < 0.5;
      const dips = [];
      for (let cx = 0; cx < w; cx += step) {
        let dip = 0;
        if (broken) {
          const edge = side ? cx / w : 1 - cx / w;
          dip = ri(0, 2) * step + Math.floor((edge * edge * h * 0.55) / step) * step;
        }
        dips.push(dip);
        const cw = Math.min(step, w - cx);
        g.fillStyle = cx >= w - step * 2 ? dark : col;
        g.fillRect(x + cx, top + dip, cw, h - dip);
        g.fillStyle = light;
        g.fillRect(x + cx, top + dip, cw, 3);
      }
      for (let wy = top + 16; wy < GY - 16; wy += 20) {
        for (let wx = x + 10; wx < x + w - 18; wx += 18) {
          const ci = Math.floor((wx - x) / step);
          const highest = Math.max(dips[ci] || 0, dips[ci + 1] || 0, dips[ci + 2] || 0);
          if (wy < top + highest + 6) continue;
          const r = rand();
          g.fillStyle = r < 0.25 ? L.lit : L.win;
          g.fillRect(wx, wy, 10, 12);
          if (r > 0.85) {
            g.fillStyle = L.sky[L.sky.length - 1];
            g.fillRect(wx + 2, wy + 2, 4, 4);
            g.fillRect(wx + 6, wy + 6, 2, 2);
          }
        }
      }
      if (broken && rand() < 0.55) {
        const ci = ri(0, dips.length - 1);
        smoke.push({ x: x + ci * step + 3, y: top + dips[ci] });
      }
      x += w + ri(-8, 6);
    }

    // Sidewalk and curb.
    g.fillStyle = L.walk;
    g.fillRect(0, GY, WORLD.W, 24);
    g.fillStyle = shade(L.walk, -0.15);
    for (let x = 0; x < WORLD.W; x += 32) g.fillRect(x, GY, 2, 24);
    g.fillStyle = shade(L.walk, -0.35);
    g.fillRect(0, GY + 24, WORLD.W, 4);

    // Ground and a cracked road with dashed lines.
    g.fillStyle = L.ground;
    g.fillRect(0, GY + 28, WORLD.W, WORLD.H - GY - 28);
    const roadY = 300;
    g.fillStyle = L.road;
    g.fillRect(0, roadY, WORLD.W, 110);
    g.fillStyle = shade(L.road, 0.25);
    g.fillRect(0, roadY, WORLD.W, 4);
    g.fillRect(0, roadY + 106, WORLD.W, 4);
    g.fillStyle = L.line;
    for (let x = 8; x < WORLD.W; x += 64) if (rand() > 0.15) g.fillRect(x, roadY + 52, 36, 6);

    // Grit, cracks, craters and rubble piles.
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
      g.fillRect(ri(0, 239) * 4, ri((GY + 28) / 4, 134) * 4, 4, 4);
    }
    g.fillStyle = 'rgba(20,15,30,0.35)';
    for (let i = 0; i < 16; i++) {
      let cx = ri(0, 239) * 4, cy = ri((GY + 40) / 4, 132) * 4;
      const dir = rand() < 0.5 ? 1 : -1;
      for (let s = ri(6, 14); s > 0; s--) {
        g.fillRect(cx, cy, 4, 4);
        cx += 4 * dir;
        cy += ri(-1, 1) * 4;
      }
    }
    for (let i = 0; i < 5; i++) {
      const cx = ri(6, 234) * 4, cy = ri(45, 128) * 4, rx = ri(5, 9) * 4;
      blockEllipse(g, cx, cy, rx, Math.round(rx / 8) * 4, 'rgba(20,15,30,0.3)');
      blockEllipse(g, cx, cy + 4, rx - 8, Math.max(4, Math.round(rx / 8) * 4 - 4), 'rgba(20,15,30,0.25)');
    }
    for (let i = 0; i < 18; i++) {
      const cx = ri(0, 960), cy = rand() < 0.5 ? ri(GY + 4, GY + 26) : ri(GY + 40, 528);
      for (let j = ri(5, 12); j > 0; j--) {
        const s = ri(1, 3) * 4;
        g.fillStyle = L.rubble[ri(0, L.rubble.length - 1)];
        g.fillRect(cx + ri(-5, 5) * 4, cy + ri(-2, 2) * 4, s, s);
      }
    }

    return { canvas: c, smoke, palette: L };
  }

  // Simple smoke puffs rising from the broken rooftops.
  class Smoke {
    constructor(scene) {
      this.puffs = [];
      this.timer = 0;
      this.setScene(scene);
    }
    setScene(scene) {
      this.points = scene.smoke;
      this.color = scene.palette.smoke;
    }
    update(dt) {
      this.timer -= dt;
      if (this.timer <= 0 && this.points.length) {
        this.timer = 0.22;
        const p = this.points[Math.floor(Math.random() * this.points.length)];
        this.puffs.push({ x: p.x + Math.random() * 6, y: p.y, r: 4, life: 3, max: 3 });
      }
      for (const p of this.puffs) {
        p.y -= 14 * dt;
        p.x += 8 * dt;
        p.r += 4 * dt;
        p.life -= dt;
      }
      this.puffs = this.puffs.filter(p => p.life > 0);
    }
    draw(g) {
      g.fillStyle = this.color;
      for (const p of this.puffs) {
        g.globalAlpha = (p.life / p.max) * 0.65;
        const s = Math.round(p.r / 2) * 2;
        g.fillRect(Math.round(p.x - s), Math.round(p.y - s / 2), s * 2, s);
        g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s), s, s * 2);
      }
      g.globalAlpha = 1;
    }
  }

  return {
    SKINS,
    HATS,
    HAT_ORDER,
    MAKER_PARTS,
    MY_SKIN,
    applyMySkin,
    saveMySkin,
    BOSSES,
    SKEL_BOSSES,
    SPRITES,
    LEVELS,
    Smoke,
    background,
    player: (skin, flip, flash, scale = 3) => {
      const sk = SKINS[skin];
      return get('player', playerRows(sk.hat), sk.colors, `${skin}.${sk.ver || 0}`, scale, flip, flash);
    },
    netherite: flip => get('netherite', SPRITES.player, NETHERITE, 'n', 3, flip),
    zombie: (flip, flash, frame = 0) => get('zombie' + frame, frame ? SPRITES.zombie2 : SPRITES.zombie, ZOMBIE, 'z', 3, flip, flash),
    skeleton: (flip, flash) => get('skeleton', SPRITES.skeleton, SKELETON, 's', 3, flip, flash),
    iceSkeleton: (flip, flash) => get('iceskeleton', SPRITES.skeleton, ICE_SKELETON, 'i', 3, flip, flash),
    lavaZombie: (flip, flash, frame = 0, scale = 3) => get('lavazombie' + frame, frame ? SPRITES.zombie2 : SPRITES.zombie, LAVA_ZOMBIE, 'lz', scale, flip, flash),
    iceZombie: (flip, flash, frame = 0) => get('icezombie' + frame, frame ? SPRITES.zombie2 : SPRITES.zombie, ICE_ZOMBIE, 'iz', 3, flip, flash),
    lavaSkeleton: (flip, flash, scale = 3) => get('lavaskeleton', SPRITES.skeleton, LAVA_SKELETON, 'ls', scale, flip, flash),
    dirtZombie: (flip, flash, frame = 0) => get('dirtzombie' + frame, frame ? SPRITES.zombie2 : SPRITES.zombie, DIRT_ZOMBIE, 'dz', 3, flip, flash),
    healer: (flip, flash) => get('healer', SPRITES.healer, HEALER, 'h', 3, flip, flash),
    blaze: (flip, flash) => get('blaze', SPRITES.blaze, BLAZE, 'bz', 3, flip, flash),
    dragon: (flip, flash, frame = 0) => get('dragon' + frame, frame ? SPRITES.dragon2 : SPRITES.dragon, DRAGON, 'd', 5, flip, flash),
    skelboss: (i, flip, flash) => get('skelboss', SPRITES.skelboss, SKEL_BOSSES[i % SKEL_BOSSES.length].colors, i % SKEL_BOSSES.length, 5, flip, flash),
    slime: (flip, flash, scale) => get('slime', SPRITES.slime, SLIME, 'l', scale, flip, flash),
    pet: (type, flip, scale) => get('pet', SPRITES[PETS[type].rows], PETS[type].colors, type, scale || PETS[type].scale + (type === 'yeti' ? 1 : 0), flip),
    // Shop and HUD icons. color swaps the main color (armor metal, rune stone).
    item: (name, scale = 3, color = null, symbol = null) => {
      const colors = { ...ITEM_COLORS[name] };
      const rows = ICONS[name === 'booster' ? 'potion' : name];
      if (color) colors[name === 'rune' ? 's' : 'm'] = color;
      if (symbol) colors.x = symbol;
      return get('item-' + name, rows, colors, `${color}|${symbol}`, scale);
    },
    boss: (i, flip, flash) => get('boss', SPRITES.boss, BOSSES[i % BOSSES.length].colors, i % BOSSES.length, 6, flip, flash),
    icon: (name, colors, id, scale = 3) => get('icon-' + name, ICONS[name], colors, id, scale),
    heart: (scale = 3) => get('heart', ICONS.heart, { r: '#ff4f7a', w: '#ffffff' }, 'h', scale),
    armor: (scale = 3) => get('armor', ICONS.armor, { b: '#7fd0ff', w: '#ffffff' }, 'a', scale),
  };
})();
