# Battle Man

A browser game for preteens. Fight zombies, skeletons, spiders, shadow walkers, boomers, slimes and bosses in a destroyed pixel-art city that never ends. Earn coins, shop during the battle, and score points until your health runs out. Try to beat your high score!

No accounts, no chat, no tracking. Your high score is saved in your own browser only.

## Play

Open `index.html` through any static web server, or publish the repo with GitHub Pages (Settings → Pages → Deploy from branch → `main`, folder `/`).

| Key | Action |
| --- | --- |
| Arrow keys | Move |
| Space | Attack (hold to keep attacking) |
| Enter | Open the shop (any time in a battle), start the game, or confirm on menus |
| Ctrl | Drink a health potion |
| Z X C V B | Use runes: Netherite Skin, Meteor Rain, Time Freeze, Rune of Shields, Rune of Rage |
| Esc | Pause and resume, or close the shop |
| M | Mute or unmute sound |

On tablets and phones, a stick, an attack button, shop, potion and rune buttons, and a pause button appear on screen.

## How it works

- **Health** starts at 100. **Hearts** heal 10 and drop often. **Health potions** from the shop heal to full (carry up to 5).
- **Shields** drop often and lie around the city. Each one blocks one hit, and there is no limit to how many you can stack.
- **One weapon at a time.** You start with a sword. Buy a new weapon in the shop and it goes straight into your hand; weapons you already own can be equipped again for free. You upgrade the weapon in your hand (3 times each; metal weapons go iron → steel → gold → diamond).
- **Weapons:** Sword, Fire Wand, Spear, Whip (long lash), Mace, Bow, Ice Wand (freezes enemies in place), Lightning Wand (shocks 5 enemies at a time for 3 damage each), Battle Axe, Boomerang Sword (flies out and comes back, hitting on both ways) and Bombs.
- **Shop** (press Enter) pauses the game. It sells weapons, upgrades, potions, armor (iron, gold, diamond, netherite: take 20/35/50/65% less damage), speed and fire-rate upgrades, pets and pet upgrades, and rune upgrades (time, recharge and power).
- **Pets:** the Fire Fox shoots fireballs, the Ice Yeti throws snowballs that slow enemies, the Earth Dog runs in and bites, the Water Turtle blasts enemies back, and the Lightning Hawk zaps 3 enemies at once. Each pet can be upgraded 3 times.
- **Runes** drop from bosses (and very rarely from other enemies). Netherite Skin: no damage and harder hits. Meteor Rain: meteors smash enemies. Time Freeze: enemies and their shots stop. Rune of Shields: a stack of shields. Rune of Rage: attack twice as fast and hit harder. Rune Power makes meteors, rage, netherite and the shield rune stronger.
- **Enemies:** zombies, skeleton archers, slimes (split in two), spiders (fast zigzag), boomers (light a fuse and blow up when they get close), shadow walkers (teleport next to you) and ice skeletons (their arrows slow you; one more per wave for every 10 waves).
- **Waves** get bigger, and every wave enemies get more health and hit harder. Every 10th wave is a **boss**: regular bosses and skeleton bosses take turns, and each boss is stronger than the last. Every 100th wave brings **three bosses**, and every 250th wave the **Void Dragon** shows up.
- **Scoring:** 100 per enemy, 1000+ per boss, +50 for every 10 kills in a row, +200 for a wave cleared without being hurt. Losing health, or a shield breaking, resets the streak. Your **high score** is in the top right of the title screen.
- **Difficulty:** Easy, Normal, Hard, **Extreme** and **Super Extreme** change the number of enemies, their speed, the damage you take and how often hearts and shields drop. Extreme and Super Extreme have a boss every 5 waves, and new enemies show up sooner.

Coins and shop items last for one game; each new game starts with just the sword.

## Files

```
index.html          page shell, canvas and menu screens
style.css           title, pause, shop, menu and touch-control styling
js/input.js         keyboard and virtual (touch) input
js/sound.js         sound effects made with the Web Audio API
js/art.js           pixel-art sprites, skins, icons and the city background
js/weapons.js       weapon stats and upgrade levels
js/player.js        movement, health, shields, armor, potions, the weapon in hand
js/runes.js         the five runes, their timers and meteors
js/pets.js          fox, yeti, dog, turtle and hawk, and pet upgrades
js/enemies.js       every enemy, the bosses and the Void Dragon
js/waves.js         wave and boss scheduling, difficulty
js/scoring.js       points, streak, no-hit bonus, high score
js/shop.js          shop items, prices and the shop screen
js/touch.js         on-screen controls
js/main.js          game loop, screens, HUD
```

There are no build tools or frameworks. The art is drawn in code.

## Still to decide

- Boss names and designs. The regular bosses (Rubble King, Bone Baron, Smog Giant, Gravel Grump) and skeleton bosses (Skeleton King, Frost Lich, Bone Tyrant) are placeholders that share a sprite per kind with different colors.
- Music. Only sound effects are included for now.
