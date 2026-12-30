// The Lockmaster skip: reads the house, names a shot (draw, guard,
// takeout, freeze), then proves it by simulating candidate deliveries
// with the real physics — glaze tracks included — and playing the best.
// Difficulty is honest execution error on angle and weight, not cheating.

import { DIFFICULTY, SHEET, STONE_R } from './config.js';
import { simulateDelivery } from './physics.js';
import { countingStones, distToButton, inHouse, stonesLeft } from './match.js';

const DRAW_SPEED = 318;   // hack to button on fresh ice, roughly
const GUARD_SPEED = 262;
const TAKEOUT_SPEED = 452;

function angleTo(x, y) {
  return Math.atan2(y - SHEET.centerY, x - SHEET.hackX);
}

// Judge a settled sheet from the AI's chair: counting stones dominate,
// then shot rock, then guards that protect, then opp stones left alive.
function evaluate(stones, aiTeam) {
  const c = countingStones(stones);
  let score = 0;
  if (c.team === aiTeam) score += c.count * 100;
  else if (c.team !== -1) score -= c.count * 100;
  for (const s of stones) {
    if (s.out) continue;
    const d = distToButton(s);
    if (s.team === aiTeam) {
      if (inHouse(s)) score += Math.max(0, 26 - d / 6);
      else if (s.x > SHEET.hogX && s.x < SHEET.teeX - 60 && Math.abs(s.y - SHEET.centerY) < 90) score += 7; // guard
    } else if (inHouse(s)) {
      score -= Math.max(0, 20 - d / 7);
    }
  }
  return score;
}

function tryShot(match, aiTeam, angle, speed, spin) {
  const settled = simulateDelivery(match.stones, match.glaze, aiTeam, angle, speed, spin);
  return evaluate(settled, aiTeam);
}

// Pick the delivery: { angle, speed, spin, call } where call is the
// skip's shouted shot name shown on screen.
export function chooseAiShot(match, difficultyIndex, rng) {
  const aiTeam = 1;
  const diff = DIFFICULTY[difficultyIndex] || DIFFICULTY[1];
  const counting = countingStones(match.stones);
  const oppInHouse = match.stones.filter((s) => s.team === 0 && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  const myInHouse = match.stones.filter((s) => s.team === aiTeam && inHouse(s));
  const lastStone = stonesLeft(match, aiTeam) === 1 && match.hammer === aiTeam;

  const candidates = [];
  const add = (call, angle, speed, spin) => candidates.push({ call, angle, speed, spin });

  // Draws to the button and to either wing, both handles.
  for (const spin of [1, -1]) {
    add('DRAW TO THE BUTTON', angleTo(SHEET.teeX, SHEET.centerY - spin * 46), DRAW_SPEED, spin);
    add('DRAW TO THE WING', angleTo(SHEET.teeX - 30, SHEET.centerY + spin * 88), DRAW_SPEED - 12, spin);
    add('COME AROUND', angleTo(SHEET.teeX + 26, SHEET.centerY - spin * 60), DRAW_SPEED + 16, spin);
  }
  // Guards: centre and corner, protecting shot rock or the draw lane.
  if (counting.team === aiTeam || myInHouse.length) {
    add('CENTRE GUARD', angleTo(SHEET.teeX - 205, SHEET.centerY - 30), GUARD_SPEED, 1);
    add('CENTRE GUARD', angleTo(SHEET.teeX - 205, SHEET.centerY + 30), GUARD_SPEED, -1);
    add('CORNER GUARD', angleTo(SHEET.teeX - 190, SHEET.centerY - 118), GUARD_SPEED + 6, 1);
    add('CORNER GUARD', angleTo(SHEET.teeX - 190, SHEET.centerY + 118), GUARD_SPEED + 6, -1);
  } else if (!oppInHouse.length) {
    add('CENTRE GUARD', angleTo(SHEET.teeX - 215, SHEET.centerY + 24), GUARD_SPEED, -1);
  }
  // Takeouts and hit-and-roll on every opposing stone in the house.
  for (const target of oppInHouse.slice(0, 3)) {
    for (const spin of [1, -1]) {
      add('TAKEOUT!', angleTo(target.x, target.y - spin * 14), TAKEOUT_SPEED, spin);
      add('HIT AND ROLL', angleTo(target.x - STONE_R * 0.7, target.y - spin * 20), TAKEOUT_SPEED - 58, spin);
    }
    // Freeze onto their shot stone when it sits deep.
    if (target.x > SHEET.teeX - 40) {
      add('FREEZE', angleTo(target.x - STONE_R * 2 - 4, target.y + 26), DRAW_SPEED + 26, -1);
      add('FREEZE', angleTo(target.x - STONE_R * 2 - 4, target.y - 26), DRAW_SPEED + 26, 1);
    }
  }
  if (lastStone && counting.team === 0) {
    // Hammer stone, chasing: heavier draws that can move things.
    add('HAMMER DRAW', angleTo(SHEET.teeX, SHEET.centerY - 40), DRAW_SPEED + 34, 1);
    add('HAMMER DRAW', angleTo(SHEET.teeX, SHEET.centerY + 40), DRAW_SPEED + 34, -1);
  }

  let best = null, bestScore = -Infinity;
  for (const cand of candidates) {
    // Small fan of angle/weight trims around each called shot.
    for (const da of [-0.008, 0, 0.008]) {
      for (const ds of [-9, 0, 9]) {
        const score = tryShot(match, aiTeam, cand.angle + da, cand.speed + ds, cand.spin)
          + rng() * 2.5; // variety between near-equal calls
        if (score > bestScore) {
          bestScore = score;
          best = { ...cand, angle: cand.angle + da, speed: cand.speed + ds };
        }
      }
    }
  }
  // Execution error, scaled by difficulty.
  best.angle += (rng() * 2 - 1) * diff.aimJitter;
  best.speed *= 1 + (rng() * 2 - 1) * diff.weightJitter;
  return best;
}
