// Deterministic screenshot staging (?shot=cover|glaze|takeout|final).
// Each scene is a real mid-match state — stones, glaze tracks, score,
// hammer, sweepers — frozen at the dramatic instant, rendered by the
// same code that draws live play.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';
import { beginStroke, layGlaze } from './glaze.js';
import { chipBurst } from './fx.js';

function place(g, team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.delivered = true;
  s.angle = angle;
  g.match.stones.push(s);
  return s;
}

function glazeCurve(g, x0, y0, cx, cy, x1, y1) {
  beginStroke(g.match.glaze);
  for (let i = 0; i <= 46; i++) {
    const t = i / 46;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    layGlaze(g.match.glaze, x, y);
  }
}

function runningStone(g, team, x, y, vx, vy, spin) {
  const s = place(g, team, x, y, 1.2);
  s.vx = vx; s.vy = vy; s.spin = spin; s.moving = true;
  g.activeStone = s;
  g.sweeping = true;
  g.sweepIntensity = 1;
  return s;
}

function setScore(g, end, hammer, line0, line1, thrown) {
  const m = g.match;
  m.end = end;
  m.hammer = hammer;
  m.lineScore = [line0, line1];
  m.totals = [line0.reduce((a, b) => a + b, 0), line1.reduce((a, b) => a + b, 0)];
  m.thrown = thrown;
}

export function stageShot(g, name) {
  g.mode = 'slide';
  g.frozen = true;
  if (name === 'glaze') {
    setScore(g, 2, 1, [2], [0], [4, 4]);
    place(g, 0, 806, 338, 0.4);           // orange shot stone
    place(g, 0, 772, 398, 1.9);
    place(g, 0, 618, 352, 2.6);           // centre guard
    place(g, 1, 848, 404, 1.1);
    place(g, 1, 700, 262, 0.2);           // corner guard
    place(g, 1, 884, 318, 2.2);
    place(g, 0, 884, 452, 1.4);
    glazeCurve(g, 300, 470, 560, 520, 800, 430);
    glazeCurve(g, 330, 262, 580, 210, 790, 300);
    runningStone(g, 1, 560, 478, 210, -34, -1);
    g.statusLine = 'Lockmasters ride the glaze highway built two stones ago.';
    g.banner = { text: 'RIDING THE GLAZE HIGHWAY', sub: 'polished ice: -35% drag · -50% curl', until: Infinity };
  } else if (name === 'takeout') {
    setScore(g, 3, 0, [2, 0], [0, 3], [5, 6]);
    place(g, 1, 818, 352, 0.9);
    place(g, 1, 852, 392, 2.4);
    place(g, 1, 640, 300, 1.7);
    place(g, 0, 768, 430, 0.3);
    place(g, 0, 884, 300, 2.9);
    place(g, 0, 700, 478, 1.2);
    glazeCurve(g, 260, 392, 520, 386, 770, 372);
    const s = runningStone(g, 0, 786, 366, 330, -8, 1);
    s.touched = true;
    chipBurst(g.fx, 812, 360, 0.95);
    chipBurst(g.fx, 800, 380, 0.6);
    g.statusLine = 'Peel weight! The double takeout is on.';
    g.banner = { text: 'DOUBLE TAKEOUT!', sub: 'granite meets granite at peel weight', until: Infinity };
  } else if (name === 'final') {
    setScore(g, 4, 0, [2, 0, 2], [0, 3, 1], [5, 6]);
    place(g, 1, 798, 358, 0.5);           // teal shot by inches
    place(g, 1, 838, 398, 1.8);
    place(g, 1, 764, 404, 2.7);
    place(g, 1, 866, 322, 1.0);
    place(g, 0, 828, 336, 2.1);
    place(g, 0, 742, 330, 0.8);
    place(g, 0, 612, 384, 1.5);           // guard
    place(g, 1, 668, 262, 2.4);
    glazeCurve(g, 290, 300, 540, 268, 760, 330);
    glazeCurve(g, 310, 452, 560, 486, 780, 420);
    runningStone(g, 0, 668, 318, 128, 16, 1);
    g.statusLine = 'Last stone of the match. Freeze it on the button to win.';
    g.banner = { text: 'HAMMER STONE — FOR THE MATCH', sub: 'Stokers 4 · Lockmasters 4 · sweep it home', until: Infinity };
  } else { // cover
    setScore(g, 3, 0, [2, 1], [0, 2], [4, 5]);
    place(g, 1, 814, 392, 1.3);
    place(g, 1, 772, 322, 2.5);
    place(g, 1, 622, 398, 0.7);           // guard
    place(g, 0, 852, 348, 1.9);
    place(g, 0, 736, 452, 0.2);
    place(g, 1, 892, 428, 2.8);
    place(g, 0, 676, 252, 1.6);
    glazeCurve(g, 280, 438, 520, 470, 780, 420);
    glazeCurve(g, 300, 292, 540, 250, 770, 318);
    runningStone(g, 0, 548, 306, 196, 30, 1);
    g.statusLine = 'Your draw is running — sweep to hold the line past the guard.';
    g.banner = { text: 'END 3 · DRAW AROUND THE GUARD', sub: 'sweeping lays glaze the whole sheet can reuse', until: Infinity };
  }
  g.charge = 0.52;
  return g;
}

export const SHOT_NAMES = ['cover', 'glaze', 'takeout', 'final'];
export { SHEET };
