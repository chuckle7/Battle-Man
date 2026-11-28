# Battle Man

A browser game for preteens. Fight zombies, skeletons, lava and ice mobs, healers, blazes, slimes and bosses in a destroyed pixel-art city that never ends. Earn coins, shop during the battle, and score points until your health runs out. Try to beat your high score!

No accounts, no chat, no tracking. The top 3 scores (with the names you type) and your own skin are saved in your own browser only.

## Play

Open `index.html` through any static web server, or publish the repo with GitHub Pages (Settings → Pages → Deploy from branch → `main`, folder `/`).

| Key | Action |
| --- | --- |
| Arrow keys | Move |
| Space | Attack (hold to keep attacking) |
| Enter | Open the shop (any time in a battle), start the game, or confirm on menus |
| Ctrl | Drink a health potion |
| Shift | Drink a booster potion |
| 2 3 4 5 6 | Use runes: Netherite Skin, Meteor Rain, Rune of Shields, Rune of Rage, Rune of Recharge |
| M | Use the Rune of Light |
| Esc | Pause and resume, or close the shop |
| 1 | Mute or unmute sound |

On tablets and phones, a stick, an attack button, shop, potion, booster and rune buttons, and a pause button appear on screen.

## How it works

- **Health** starts at 100. **Hearts** heal 10 and drop often. **Health potions** from the shop heal to full, and you can buy as many as you want.
- **Levels:** you start at level 1 and earn XP for every enemy you beat. Each level up pauses the game and offers 3 of these: +20 max health, +15% attack damage, a free upgrade (something from the shop), or a booster potion (Shift: faster and stronger for 15 seconds).
- **Stars** pop up around the city: yellow 100 points, pink 500, green 1,000, red 5,000, orange 10,000, black 50,000 and brown 100,000. **Gold bars** show up too and give 1 to 100 coins.
- **Shields** drop often and lie around the city. Each one blocks one hit, and there is no limit to how many you can stack.
- **One weapon at a time.** You start with a sword. Buy a new weapon in the shop and it goes straight into your hand; weapons you already own can be equipped again for free. You upgrade the weapon in your hand (3 times each; metal weapons go iron → steel → gold → diamond), and every weapon also has its own Damage upgrade (+15% each, up to 10 times).
- **Weapons:** Sword, Fire Wand, Spear, Mace, Bow, Lightning Wand (shocks 5 enemies at a time for 3 damage each), Battle Axe, Bombs, Iron Fists (super fast punches), Crossbow (bolts go through enemies) and Minigun (10,000 coins: tons of tiny shots that each do little damage).
- **Shop** (press Enter) pauses the game. It sells weapons, upgrades, weapon damage, potions, armor (iron, gold, diamond, netherite: take 20/35/50/65% less damage), speed and fire-rate upgrades, pets and pet upgrades, and rune upgrades (time, recharge and power).
- **Pets:** the Fire Fox shoots fireballs, the Ice Yeti throws snowballs that slow enemies, the Earth Dog makes boulders and rolls them through enemies and bosses, the Water Turtle blasts enemies back, the Lightning Hawk zaps 3 enemies at once, the Poison Snake poisons enemies, and the Air Horse sends gusts that blow enemies away. **Every pet** you buy joins your team. Each pet can be upgraded 3 times.
- **Runes** drop from bosses (and very rarely from other enemies). Netherite Skin: no damage and harder hits. Meteor Rain: meteors smash enemies. Rune of Shields: a stack of shields. Rune of Rage: attack twice as fast and hit harder. Rune of Recharge: while it is on, your other runes recharge right away (it doesn't recharge itself). Rune of Light: light burns every enemy around you. Rune Power makes every rune stronger.
- **Enemies:** zombies, skeleton archers, slimes (split in two), lava zombies (leave lava holes that burn, and some holes shoot a lava ball into the sky that lands near you for 10 damage: watch for the shadow), ice zombies (touching one slows you), dirt zombies (dig under the ground, sneak up and pop out throwing dirt; they can't be hit while underground), lava skeletons (shoot lava arrows that follow you), healers (heal the mobs around them), blazes (floating fire spirits that shoot three fireballs in a row) and ice skeletons (their arrows slow you; they can show up in any wave, plus one more per wave for every 10 waves).
- **Waves** get bigger, and every wave enemies get more health and hit harder. Every 10th wave is a **boss**: regular bosses, skeleton bosses, the **Giant Slime**, the **Giant Lava Skeleton** and the **Giant Lava Zombie** take turns, and each boss is stronger than the last. Every 100th wave brings **three bosses**, and every 250th wave the **Void Dragon** shows up.
- **Scoring:** 100 to 300 per enemy and 1000+ per boss, **multiplied by your streak** (the 5th kill in a row is worth 5 times as much). +50 for every 10 kills in a row, +200 for a wave cleared without being hurt. Losing health, or a shield breaking, resets the streak. The **top 3 scores** with names are in the top right of the main menu. When you die, type your name or nickname to go on the board.
- **Difficulty:** **Super Easy**, Easy, Normal, Hard, **Extreme** and **Super Extreme** change the number of enemies, their speed, the damage you take and how often hearts and shields drop. Extreme and Super Extreme have a boss every 5 waves, and new enemies show up sooner.

- **Skin maker** (main menu): build your own hero with a hat (helmet, cap, crown or hair), hat color, skin color, shirt, pants and shoes. It shows up as **My Skin**.

Coins and shop items last for one game; each new game starts with just the sword.

## Files

```
index.html          page shell, canvas and menu screens
style.css           title, pause, shop, menu and touch-control styling
js/input.js         keyboard and virtual (touch) input
js/sound.js         sound effects made with the Web Audio API
js/art.js           pixel-art sprites, skins, hats, the skin maker colors, icons and the city background
js/weapons.js       weapon stats and upgrade levels
js/player.js        movement, health, shields, armor, potions, the weapon in hand
js/runes.js         the six runes, their timers, meteors and light
js/pets.js          fox, yeti, dog, turtle, hawk, snake and horse, and pet upgrades
js/enemies.js       every enemy, the bosses, the giant bosses and the Void Dragon
js/waves.js         wave and boss scheduling, difficulty
js/scoring.js       points, streak multiplier, no-hit bonus, top 3 leaderboard
js/shop.js          shop items, prices and the shop screen
js/touch.js         on-screen controls
js/main.js          game loop, screens, skin maker, level ups, stars and gold bars, lava balls, HUD
```

There are no build tools or frameworks. The art is drawn in code.

## Still to decide

- Boss names and designs. The regular bosses (Rubble King, Bone Baron, Smog Giant, Gravel Grump) and skeleton bosses (Skeleton King, Frost Lich, Bone Tyrant) are placeholders that share a sprite per kind with different colors.
- Music. Only sound effects are included for now.
