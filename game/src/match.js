// Match state and the laws of the sheet: ends, hammer, who throws next,
// and scoring — only the team with the stone closest to the button scores,
// one point for each of its stones nearer than the opponent's best.

import { ENDS, SHEET, STONE_R, STONES_PER_END } from './config.js';
import { createGlaze, clearGlaze } from './glaze.js';

export function createMatch() {
  return {
    end: 1,                 // 1..ENDS
    hammer: 1,              // Lockmasters hold last stone in end 1
    thrown: [0, 0],         // stones delivered this end, per team
    stones: [],             // every stone on the sheet this end
    glaze: createGlaze(),
    lineScore: [[], []],    // points per finished end, per team
    totals: [0, 0],
    lastEndNote: '',
  };
}

// The team without the hammer throws first; then they alternate.
export function teamToThrow(match) {
  const first = 1 - match.hammer;
  const total = match.thrown[0] + match.thrown[1];
  if (total >= STONES_PER_END * 2) return -1;
  return total % 2 === 0 ? first : match.hammer;
}

export function stonesLeft(match, team) {
  return STONES_PER_END - match.thrown[team];
}

export function distToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y - SHEET.centerY);
}

export function inHouse(stone) {
  return !stone.out && distToButton(stone) <= SHEET.houseR + STONE_R;
}

// Live "who is counting" picture: shot team and how many stones count
// right now, for the scoreboard's shot indicator.
export function countingStones(stones) {
  const live = stones.filter(inHouse)
    .map((s) => ({ stone: s, d: distToButton(s) }))
    .sort((a, b) => a.d - b.d);
  if (!live.length) return { team: -1, count: 0, stones: [] };
  const shotTeam = live[0].stone.team;
  const oppBest = live.find((e) => e.stone.team !== shotTeam);
  const limit = oppBest ? oppBest.d : Infinity;
  const counting = live.filter((e) => e.stone.team === shotTeam && e.d < limit);
  return { team: shotTeam, count: counting.length, stones: counting.map((e) => e.stone) };
}

export function scoreEnd(stones) {
  const c = countingStones(stones);
  return c.team === -1 ? { team: -1, points: 0 } : { team: c.team, points: c.count };
}

// Close the end: bank the points, hand the hammer to the team that did
// not score (a blank end keeps it where it is), clear the sheet.
export function finishEnd(match) {
  const result = scoreEnd(match.stones);
  match.lineScore[0].push(result.team === 0 ? result.points : 0);
  match.lineScore[1].push(result.team === 1 ? result.points : 0);
  if (result.team !== -1) {
    match.totals[result.team] += result.points;
    match.hammer = 1 - result.team;
  }
  match.lastEndNote = result.team === -1
    ? 'BLANK END — hammer stays'
    : `${result.points} point${result.points > 1 ? 's' : ''} — hammer changes hands`;
  match.end += 1;
  match.thrown = [0, 0];
  match.stones = [];
  clearGlaze(match.glaze);
  return result;
}

export function matchOver(match) {
  return match.end > ENDS;
}

export function winner(match) {
  if (match.totals[0] === match.totals[1]) return -1;
  return match.totals[0] > match.totals[1] ? 0 : 1;
}
