# Floodlight Derby: Lantern Lane Cup

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Unknown77777777777/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Unknown77777777777/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A 7-v-7 arcade soccer game under the floodlights at the fictional Lantern
Lane Ground. Ember Rovers (deep red and gold) face Tide Athletic (teal and
white) across two halves, with lanterns over the stands, a live commentary
line, charged shots that lift off the turf, stamina, pressing, tackles,
keepers who parry and distribute, and a demo match that is already running
when the page opens. Press WASD or click to take charge of Ember Rovers in
the same match.

## How to play

- **WASD / arrow keys** — move the active player
- **Mouse** — aim
- **Hold and release left click** — charged shot toward the mouse
  (overcharging sprays the shot); while defending, left click tackles
- **Right click / Space** — pass to the best teammate toward your aim;
  while defending, send a teammate to press
- **Shift** — sprint (drains stamina; a heavy touch can be stolen)
- **Q / Tab** — switch active player to the teammate nearest the ball
- **P** pause, **R** restart / rematch, **M** mute
- **F** match speed (1x / 2x / 4x), **L** match length (short / medium / long)

The ball is loose, not glued: passes can be cut out, high shots can beat an
advancing keeper or sail over the bar, posts clang, and throw-ins, corners
and goal kicks restart play quickly. Sound is generated in the browser and
starts after your first input.

## Run locally

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
```

then visit the printed local address. The game is fully offline and uses no
external libraries or assets.
