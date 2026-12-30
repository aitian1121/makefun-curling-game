// Drawing the granite: shaded stone bodies with team-coloured striking
// bands and rotating handles, the skip's target broom, the two sweepers'
// brooms scrubbing ahead of a running stone, and the dotted aim preview.

import { STONE_R, TEAMS } from './config.js';

export function drawStone(ctx, stone, opts = {}) {
  const team = TEAMS[stone.team];
  const { x, y } = stone;
  ctx.save();
  // Contact shadow.
  ctx.fillStyle = 'rgba(18,34,52,0.38)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 6, STONE_R + 2, STONE_R * 0.82, 0, 0, 6.284);
  ctx.fill();
  // Granite body.
  const g = ctx.createRadialGradient(x - 6, y - 7, 3, x, y, STONE_R + 2);
  g.addColorStop(0, '#f4f6f8');
  g.addColorStop(0.55, '#c9d2da');
  g.addColorStop(1, '#7e8b97');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, STONE_R, 0, 6.284); ctx.fill();
  // Speckle.
  ctx.fillStyle = 'rgba(70,84,98,0.5)';
  for (let i = 0; i < 9; i++) {
    const a = stone.angle * 0.4 + i * 2.399;
    const r = 5 + (i % 4) * 3.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.1, 0, 6.284);
    ctx.fill();
  }
  // Team striking band.
  const band = ctx.createLinearGradient(x, y - STONE_R, x, y + STONE_R);
  band.addColorStop(0, team.granite);
  band.addColorStop(1, team.graniteDark);
  ctx.strokeStyle = band;
  ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.arc(x, y, STONE_R - 3.4, 0, 6.284); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(x, y, STONE_R - 0.8, 0, 6.284); ctx.stroke();
  // Handle: a gooseneck bar that turns with the stone's rotation.
  ctx.translate(x, y);
  ctx.rotate(stone.angle);
  ctx.fillStyle = 'rgba(20,28,38,0.35)';
  roundBar(ctx, -11, -3.4 + 2.5, 22, 7.5, 3.5); ctx.fill();
  const hg = ctx.createLinearGradient(0, -6, 0, 6);
  hg.addColorStop(0, team.handleTop);
  hg.addColorStop(1, team.handle);
  ctx.fillStyle = hg;
  roundBar(ctx, -11.5, -4, 23, 8, 4); ctx.fill();
  ctx.fillStyle = team.handle;
  ctx.beginPath(); ctx.arc(-9, 0, 4.6, 0, 6.284); ctx.fill();
  ctx.beginPath(); ctx.arc(9, 0, 4.6, 0, 6.284); ctx.fill();
  ctx.restore();
  if (opts.counting) {
    // Counting stones wear a pulsing brass halo.
    ctx.save();
    ctx.strokeStyle = `rgba(244,196,48,${0.65 + 0.3 * Math.sin(opts.time * 4)})`;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(x, y, STONE_R + 6, opts.time * 1.5, opts.time * 1.5 + 6.284); ctx.stroke();
    ctx.restore();
  }
  if (opts.active) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, STONE_R + 4, 0, 6.284); ctx.stroke();
    ctx.restore();
  }
}

function roundBar(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// One sweeper's broom: angled handle, head with bristle strokes, scrubbing
// side to side. phase drives the scrub; side is -1/+1 of the stone.
export function drawBroom(ctx, x, y, angle, phase, team) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const scrub = Math.sin(phase) * 7;
  // Handle reaching back toward the sweeper.
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(scrub * 0.4, 0);
  ctx.lineTo(-44 + scrub, team * 21);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,225,180,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(scrub * 0.4 - 1, -1);
  ctx.lineTo(-45 + scrub, team * 21 - 1);
  ctx.stroke();
  // Head block.
  ctx.translate(scrub, 0);
  ctx.fillStyle = '#8a5a33';
  roundBar(ctx, -5, -21, 10, 42, 3); ctx.fill();
  ctx.fillStyle = '#a8743f';
  roundBar(ctx, -5, -21, 10, 10, 3); ctx.fill();
  // Bristles fanning onto the ice.
  ctx.strokeStyle = 'rgba(240,220,170,0.95)';
  ctx.lineWidth = 1.7;
  for (let i = -18; i <= 18; i += 4) {
    ctx.beginPath();
    ctx.moveTo(4, i);
    ctx.lineTo(13 + Math.abs(i) * 0.16, i * 1.22 + Math.sin(phase + i) * 1.6);
    ctx.stroke();
  }
  ctx.restore();
}

// Both sweepers working ahead of the running stone.
export function drawSweepers(ctx, stone, time, intensity) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const angle = Math.atan2(uy, ux);
  const phase = time * (10 + intensity * 16);
  for (const side of [-1, 1]) {
    const bx = stone.x + ux * (STONE_R + 27) - uy * side * 21;
    const by = stone.y + uy * (STONE_R + 27) + ux * side * 21;
    drawBroom(ctx, bx, by, angle, phase + (side > 0 ? Math.PI : 0), side);
  }
}

// The skip's broom planted as the aim target, with a ring.
export function drawTargetBroom(ctx, x, y, team, time) {
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.55 + 0.25 * Math.sin(time * 3)})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, 6.284); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 24, y); ctx.lineTo(x - 8, y);
  ctx.moveTo(x + 8, y); ctx.lineTo(x + 24, y);
  ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 8);
  ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 24);
  ctx.stroke();
  ctx.restore();
  drawBroom(ctx, x, y, -Math.PI / 2.6, Math.sin(time * 2) * 0.4, team === 0 ? 1 : -1);
}

// Dotted delivery preview; segments riding glaze glow cyan.
export function drawPreview(ctx, pts, team) {
  ctx.save();
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    const t = i / pts.length;
    ctx.fillStyle = p.glaze
      ? 'rgba(64,196,255,0.95)'
      : (team === 0 ? `rgba(255,110,50,${0.95 - t * 0.45})` : `rgba(40,200,220,${0.95 - t * 0.45})`);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.end ? 5.5 : 4.2 - t * 1.4, 0, 6.284);
    ctx.fill();
    if (p.glaze) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(p.x, p.y, 6.4, 0, 6.284); ctx.stroke();
    }
  }
  const end = pts[pts.length - 1];
  if (end) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R, 0, 6.284); ctx.stroke();
  }
  ctx.restore();
}
