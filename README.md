# Battle Man

A browser game for preteens. Fight zombies, skeleton archers, slimes and bosses in a destroyed pixel-art city that never ends. Earn coins, shop between waves, and score points until your health runs out, then put your nickname on the leaderboard.

No accounts, no chat, no tracking. Scores are saved in your own browser only.

## Play

Open `index.html` through any static web server, or publish the repo with GitHub Pages (Settings → Pages → Deploy from branch → `main`, folder `/`).

| Key | Action |
| --- | --- |
| Arrow keys | Move |
| Space | Attack (hold to keep attacking) |
| 1 to 7 | Switch weapon |
| B | Open or close the shop (between waves) |
| H | Drink a health potion |
| Shift | Dash (once bought) |
| Z X C V | Use runes: Netherite Skin, Meteor Rain, Invisibility, Time Freeze |
| Esc | Pause and resume |
| M | Mute or unmute sound |
| Enter | Start the game, or confirm on menus |

On tablets and phones, a stick, an attack button, weapon, shop, potion, dash and rune buttons, and a pause button appear on screen.

## How it works

- **Health** starts at 100. **Hearts** heal 10 and drop often. **Health potions** from the shop heal to full (carry up to 5).
- **Shields** drop often and lie around the city. Each one blocks one hit (up to 3).
- **Damage:** zombies 3, skeletons and their arrows 1, slimes 2, bosses 10. Difficulty multiplies these.
- **Weapons:** you start with a sword. The shop sells the Fire Wand, Spear, Mace, Bow, Battle Axe and Bombs. Every weapon can be upgraded 3 times (metal weapons go iron → steel → gold → diamond).
- **Shop** opens between waves (press B). Coins come from every kill and every cleared wave. It sells weapons, upgrades, potions, armor (iron, gold, diamond: take 20/35/50% less damage), dash, speed and fire-rate upgrades, pets, and rune upgrades.
- **Pets:** the Fire Fox shoots fireballs, the Ice Yeti throws snowballs that slow enemies, the Earth Dog runs in and bites.
- **Runes** drop from bosses (and very rarely from other enemies). Netherite Skin: no damage and 50% harder hits. Meteor Rain: meteors smash enemies. Invisibility: enemies lose track of you. Time Freeze: enemies and their shots stop. Shop upgrades make runes last longer and recharge faster.
- **Slimes** join from wave 3. Big slimes split into two little ones.
- **Waves** get bigger and faster. Every 10th wave is a **boss**; every 100th wave brings **three bosses**. The city stays the same the whole game.
- **Scoring:** 100 per enemy, 1000 per boss, +50 for every 10 kills in a row, +200 for a wave cleared without being hurt. Losing health, or a shield breaking, resets the streak.
- **Difficulty:** Easy, Normal, Hard and **Extreme** change the number of enemies, their speed, the damage you take and how often hearts and shields drop. Extreme also has a boss every 5 waves.

Coins and shop items last for one game; each new game starts with just the sword.

## Files

```
index.html          page shell, canvas and menu screens
style.css           title, pause, shop, menu and touch-control styling
js/input.js         keyboard and virtual (touch) input
js/sound.js         sound effects made with the Web Audio API
js/art.js           pixel-art sprites, skins, icons and the city background
js/weapons.js       weapon stats and upgrade levels
js/player.js        movement, health, shields, armor, dash, potions, weapons
js/runes.js         the four runes, their timers and meteors
js/pets.js          fire fox, ice yeti and earth dog
js/enemies.js       zombies, skeleton archers, slimes, bosses
js/waves.js         wave and boss scheduling, difficulty
js/scoring.js       points, streak, no-hit bonus
js/leaderboard.js   top 10 in localStorage, nickname rules
js/shop.js          shop items, prices and the shop screen
js/touch.js         on-screen controls
js/main.js          game loop, screens, HUD
```

There are no build tools or frameworks. The art is drawn in code.

## Still to decide

- Boss names and designs. The four bosses (Rubble King, Bone Baron, Smog Giant, Gravel Grump) are placeholders that share one sprite with different colors.
- Music. Only sound effects are included for now.
