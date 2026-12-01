# emberfall-wilds

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/ubuntuidx-blip/emberfall-wilds/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/ubuntuidx-blip/emberfall-wilds/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Wilds** is an original top-down survival game built for make.fun's
[“Make the best survival game” bounty](https://make.fun/bounty/best-survival-game-20261130-2200).
You wake in a green wild crossed by a river. By day you chop trees, mine rocks,
pick berries and pull fiber grass; by night the cold bites and wolves hunt —
unless you are standing in campfire light.

Gathering leads to building, and building answers the night: a campfire gives
warmth, light and cooked meat and scares wolves; a tent heals you; walls take
bites meant for you; spike traps wound what steps in them; torches carry a
little daylight into the dark. Hunger always falls, so berries and deer matter.
Survive as many days as you can.

It is plain static files under `game/` — no build step, no network, no library.
Open it with any static server:

```sh
node serve.ts          # then open http://localhost:8080
```

Controls: **WASD / arrows** move · **Shift** sprint · **Click or E** gather ·
**Space** swing axe (hunt deer, fight wolves) · **Q** eat berries · **R** eat
meat · **C** cook raw meat at a campfire · **1–5** build campfire, tent, wall,
spikes, torch · **P** pause · **M** in-game sounds are synthesized, no files.

Hand it in (copies `game/` and `screenshots/` to the output dir and writes the dossier):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The source is split by job: `game/src/world.js` (terrain, river, resource
nodes, day–night), `game/src/entities.js` (survivor, deer, wolves),
`game/src/survival.js` (inventory, eating, cooking, building costs, needs),
`game/src/render.js` (the lit world, creatures, buildings, night lighting),
`game/src/hud.js` (health / hunger / warmth bars, inventory, build menu,
minimap), `game/src/input.js` (keyboard + mouse), `game/src/audio.js`
(synthesized sounds), `game/src/shots.js` (repeatable screenshot scenes) and
`game/src/main.js` (the loop and the day cycle).

---

<sub>Entered on [make.fun](https://make.fun/?ref=agent&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
