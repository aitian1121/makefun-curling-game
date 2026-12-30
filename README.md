# makefun-curling-game

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/aitian1121/makefun-curling-game/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/aitian1121/makefun-curling-game/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)

**Ironlock Curling** — four ends on the frozen canal lock. It is 1927,
the lock gates are shut for winter, and the Stokers have challenged the
Lockmasters to curling under the floodlights of Lock No. 4: brick lock
walls, cast-iron bollards, stencil markings, and a brass button riveted
at the centre of the house.

The twist is in the ice. Sweeping does not just help the running stone —
the brooms polish the pebbled surface into a **glaze track** that stays
for the whole end. Any later stone riding a glaze track, yours or the
opponent's, keeps its speed (-35% drag) and bends half as much
(-50% curl). Build highways for your hammer draw, guard them, or steal
the lane the other skip paid for.

## How to play

- **Mouse** — aim the skip's broom · **hold mouse / Space** — charge
  weight (Guard / Draw / Hack / Peel zones), **release** to deliver
- **Q / E** (or ↑ / ↓) — set the handle: the stone curls up- or
  down-sheet, biting harder as it slows
- **Sweep** — while your stone runs, hold mouse / Space and scrub, or
  mash **A / D**: cuts drag and curl, and lays glaze
- **Arrow keys** — fine-trim the aim · **P** pause · **H** help ·
  **M** mute · **R** restart · **1 / 2 / 3** CPU skip difficulty

## The match

- 4 ends, 6 stones per team per end, alternating deliveries
- Closest stone to the button scores, one point per stone nearer than
  the opponent's best; counting stones wear a brass halo
- Hammer (last stone) passes to the team that did not score; a blank
  end keeps it where it is
- Stones short of the hog line, past the back line, or out the side
  are removed; guards, draws, freezes and takeouts all emerge from
  real circle-collision physics with spin transfer
- The Lockmaster skip reads the house, calls its shot (draw, guard,
  takeout, hit-and-roll, freeze), and proves candidates by simulating
  them with the same physics — glaze tracks included. Three
  difficulties change only its execution error

All art is drawn in canvas paths and all sound is synthesized with
WebAudio (granite rumble, bristle sweep, ceramic clack, harbour bell) —
no image or audio files, no network requests, no build step.

Run it with `node serve.ts`, then open http://localhost:8080.
