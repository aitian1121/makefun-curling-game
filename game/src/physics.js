// Stone physics: pebbled-ice drag, handle curl that bites harder as the
// stone slows, glaze-track relief, active sweeping, and granite collisions
// with spin transfer. Pure functions over plain stone objects so the AI
// can simulate candidate deliveries with the exact same code.

import { ICE, SHEET, STONE_R } from './config.js';
import { onGlaze } from './glaze.js';

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0, spin: 0, angle: 0,
    moving: false, out: false, delivered: false, touched: false,
    id: Math.random().toString(36).slice(2, 8),
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

// Advance every moving stone by dt seconds. opts.sweeping applies to the
// delivered stone only; opts.onClack(speed, x, y) fires on impacts.
export function stepStones(stones, glaze, dt, opts = {}) {
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (!s.moving || s.out) continue;
      const speed = Math.hypot(s.vx, s.vy);
      if (speed <= ICE.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      const ux = s.vx / speed, uy = s.vy / speed;
      const glazed = glaze ? onGlaze(glaze, s.x, s.y) : false;
      const sweeping = opts.sweeping && s === opts.active;
      let drag = ICE.drag;
      let curlMul = 1;
      if (glazed) { drag *= ICE.glazeDragMul; curlMul *= ICE.glazeCurlMul; }
      if (sweeping) { drag *= ICE.sweepDragMul; curlMul *= ICE.sweepCurlMul; }
      // Curl: lateral acceleration, weak at peel weight, strong as the
      // stone dies — that late bend is what draws around guards.
      const curl = s.spin * ICE.curlAccel * curlMul *
        Math.max(0, 1 - speed / 560) * Math.min(1, speed / 90);
      const px = -uy, py = ux; // left of travel; spin>0 bends left... sign set at delivery
      s.vx += (px * curl - ux * drag) * h;
      s.vy += (py * curl - uy * drag) * h;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * 1.9;
      if (Math.hypot(s.vx, s.vy) <= ICE.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; }
    }
    collide(stones, opts.onClack);
  }
  for (const s of stones) {
    if (s.out) continue;
    if (s.y < SHEET.sideTop || s.y > SHEET.sideBottom || s.x - STONE_R > SHEET.backX) {
      if (s.delivered || s.touched) { s.out = true; s.moving = false; s.vx = 0; s.vy = 0; }
    }
  }
}

function collide(stones, onClack) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.out) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      const min = STONE_R * 2;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d, ny = dy / d;
      // Separate the overlap evenly.
      const push = (min - d) / 2 + 0.01;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Equal-mass elastic exchange along the line of centres.
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along >= 0) continue;
      const impulse = -(1 + ICE.restitution) / 2 * along;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // A glancing hit spins the struck stone; it will curl as it runs.
      const tangent = rvx * -ny + rvy * nx;
      b.spin = clamp(b.spin + tangent * 0.004, -1, 1);
      a.spin = clamp(a.spin - tangent * 0.002, -1, 1);
      a.touched = true; b.touched = true;
      if (Math.hypot(a.vx, a.vy) > ICE.stopSpeed) a.moving = true;
      if (Math.hypot(b.vx, b.vy) > ICE.stopSpeed) b.moving = true;
      if (onClack) onClack(Math.abs(along), (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.out);
}

// Simulate one delivery on cloned stones until everything rests.
// Returns the settled clone list; used by the AI and the aim preview.
export function simulateDelivery(stones, glaze, team, angle, speed, spin) {
  const sim = cloneStones(stones);
  const stone = makeStone(team, SHEET.hackX, SHEET.centerY);
  stone.delivered = true;
  stone.moving = true;
  stone.spin = spin;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  sim.push(stone);
  let guard = 0;
  while (anyMoving(sim) && guard++ < 2400) stepStones(sim, glaze, 1 / 120);
  return sim;
}

// The dotted aim preview: where this delivery would run, glaze and all.
export function previewPath(stones, glaze, angle, speed, spin) {
  const ghost = makeStone(0, SHEET.hackX, SHEET.centerY);
  ghost.delivered = true; ghost.moving = true; ghost.spin = spin;
  ghost.vx = Math.cos(angle) * speed;
  ghost.vy = Math.sin(angle) * speed;
  const pts = [{ x: ghost.x, y: ghost.y }];
  const others = cloneStones(stones);
  let guard = 0, lastX = ghost.x, lastY = ghost.y;
  while (ghost.moving && !ghost.out && guard++ < 1600) {
    stepStones([ghost, ...others], glaze, 1 / 120);
    if (Math.hypot(ghost.x - lastX, ghost.y - lastY) > 26) {
      pts.push({ x: ghost.x, y: ghost.y, glaze: glaze ? onGlaze(glaze, ghost.x, ghost.y) : false });
      lastX = ghost.x; lastY = ghost.y;
    }
  }
  pts.push({ x: ghost.x, y: ghost.y, end: true });
  return pts;
}
