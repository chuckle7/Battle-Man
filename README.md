# Battle Man

A browser game for preteens. Fight zombies, skeleton archers and bosses in a destroyed pixel-art city that never ends. Score points until your health runs out, then put your nickname on the leaderboard.

No accounts, no chat, no tracking. Scores are saved in your own browser only.

## Play

Open `index.html` through any static web server, or publish the repo with GitHub Pages (Settings → Pages → Deploy from branch → `main`, folder `/`).

| Key | Action |
| --- | --- |
| Arrow keys | Move |
| Space | Attack (hold to keep attacking) |
| 1 to 5 | Switch weapon |
| Esc | Pause and resume |
| M | Mute or unmute sound |
| Enter | Start the game, or confirm on menus |

On tablets and phones, a stick, an attack button, weapon buttons and a pause button appear on screen.

## How it works

- **Health** starts at 100 and can never go above 100. **Hearts** restore 30.
- **Armor** blocks the next 3 hits, then breaks. Look for it lying around the city.
- **Weapons** are found in the city or dropped by enemies. Sword, mace and spear come in iron, steel (+20%), gold (+40%) and diamond (+70%). Faded pickups are ones you already have.
- **Waves** get bigger and faster. Skeleton archers join from wave 2. Every 10th wave is a **boss**. Beating one changes the city's colors.
- **Scoring:** 100 per zombie or skeleton, 1000 per boss, +50 for every 10 kills in a row, +200 for a wave cleared without being hurt. Losing health, or armor breaking, resets the streak.
- **Difficulty** (Easy, Normal, Hard) changes the number of enemies, their speed, the damage you take, and how often hearts drop.

## Files

```
index.html          page shell, canvas and menu screens
style.css           title, pause, menu and touch-control styling
js/input.js         keyboard and virtual (touch) input
js/sound.js         sound effects made with the Web Audio API
js/art.js           pixel-art sprites, skins and city backgrounds
js/weapons.js       weapon stats and metal tiers
js/player.js        movement, health, armor, weapons
js/enemies.js       zombies, skeleton archers, bosses
js/waves.js         wave and boss scheduling, difficulty
js/scoring.js       points, streak, no-hit bonus
js/leaderboard.js   top 10 in localStorage, nickname rules
js/touch.js         on-screen controls
js/main.js          game loop, screens, HUD
```

There are no build tools or frameworks. The art is drawn in code, so the `assets/` folder from the plan isn't needed yet.

## Still to decide

- Boss names and designs. The four bosses (Rubble King, Bone Baron, Smog Giant, Gravel Grump) are placeholders that share one sprite with different colors.
- Music. Only sound effects are included for now.
