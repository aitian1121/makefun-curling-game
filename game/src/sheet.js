// The sheet itself: a frozen canal lock at night. Brick lock walls with
// cast-iron bollards flank pebbled ice; stencil markings, hog and tee
// lines, and the painted house. Pre-rendered once to an offscreen canvas
// so every frame is one blit plus the living parts.

import { COLORS, SHEET, VIEW } from './config.js';

function seededRandom(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

export function renderSheetBackdrop() {
  const c = document.createElement('canvas');
  c.width = VIEW.w; c.height = VIEW.h;
  const ctx = c.getContext('2d');
  const rnd = seededRandom(20261228);

  // Night water / yard around the lock.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#0a1220'); bg.addColorStop(0.5, '#101c2c'); bg.addColorStop(1, '#0a1220');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  drawBrickWall(ctx, rnd, 0, 64, VIEW.w, 20);
  drawBrickWall(ctx, rnd, 0, VIEW.h - 64, VIEW.w, 20);
  for (const x of [70, 300, 530, 760, 930]) {
    drawBollard(ctx, x, 74);
    drawBollard(ctx, x, VIEW.h - 74);
  }

  // Ice slab with a bevelled edge and floodlight pools.
  const { left, right, top, bottom } = SHEET;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
  const iceGrad = ctx.createLinearGradient(left, top, right, bottom);
  iceGrad.addColorStop(0, '#e8f1f8');
  iceGrad.addColorStop(0.45, COLORS.ice);
  iceGrad.addColorStop(1, '#cfe0ee');
  ctx.fillStyle = iceGrad;
  roundRect(ctx, left, top, right - left, bottom - top, 14);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, left, top, right - left, bottom - top, 14);
  ctx.clip();
  // Pebble texture: thousands of frozen droplets catching the light.
  for (let i = 0; i < 5200; i++) {
    const x = left + rnd() * (right - left);
    const y = top + rnd() * (bottom - top);
    const r = 0.7 + rnd() * 1.7;
    ctx.fillStyle = rnd() < 0.55 ? 'rgba(255,255,255,0.5)' : 'rgba(150,180,205,0.35)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.fill();
  }
  // Faint skate scratches and old sweep ghosts.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  for (let i = 0; i < 90; i++) {
    const x = left + rnd() * (right - left), y = top + rnd() * (bottom - top);
    const len = 20 + rnd() * 90, a = (rnd() - 0.5) * 0.5;
    ctx.lineWidth = 0.8 + rnd();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  // Floodlight pools.
  for (const [fx, fy] of [[260, 200], [560, 540], [820, 210]]) {
    const g = ctx.createRadialGradient(fx, fy, 20, fx, fy, 330);
    g.addColorStop(0, 'rgba(255,238,196,0.20)');
    g.addColorStop(1, 'rgba(255,238,196,0)');
    ctx.fillStyle = g;
    ctx.fillRect(left, top, right - left, bottom - top);
  }
  drawMarkings(ctx);
  drawHouse(ctx);
  ctx.restore();

  // Slab edge highlight.
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, left + 1, top + 1, right - left - 2, bottom - top - 2, 13);
  ctx.stroke();
  return c;
}

function drawMarkings(ctx) {
  const { left, right, top, bottom, centerY, hackX, hogX, teeX, backX, sideTop, sideBottom } = SHEET;
  ctx.save();
  // Side lines.
  ctx.strokeStyle = 'rgba(26,46,68,0.55)';
  ctx.lineWidth = 3;
  line(ctx, left + 8, sideTop, right - 8, sideTop);
  line(ctx, left + 8, sideBottom, right - 8, sideBottom);
  // Centre line, dashed.
  ctx.strokeStyle = 'rgba(26,46,68,0.30)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 12]);
  line(ctx, left + 10, centerY, right - 10, centerY);
  ctx.setLineDash([]);
  // Hog line: heavy signal-red band.
  ctx.fillStyle = 'rgba(214,59,47,0.85)';
  ctx.fillRect(hogX - 5, sideTop, 10, sideBottom - sideTop);
  // Tee and back lines.
  ctx.strokeStyle = 'rgba(26,46,68,0.6)';
  ctx.lineWidth = 3;
  line(ctx, teeX, sideTop, teeX, sideBottom);
  line(ctx, backX, sideTop, backX, sideBottom);
  // Hack: two footholds at the delivery end.
  ctx.fillStyle = '#33465c';
  for (const dy of [-26, 26]) {
    roundRect(ctx, hackX - 34, centerY + dy - 8, 44, 16, 5);
    ctx.fill();
    ctx.fillStyle = '#5a7189';
    roundRect(ctx, hackX - 30, centerY + dy - 5, 36, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#33465c';
  }
  // Stencil labels in the ice, maritime style.
  ctx.fillStyle = 'rgba(26,46,68,0.62)';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', hogX, sideTop - 12);
  ctx.fillText('BACK LINE', backX - 34, sideBottom + 26);
  ctx.save();
  ctx.translate(left + 34, centerY);
  ctx.rotate(-Math.PI / 2);
  ctx.font = '700 21px Georgia, serif';
  ctx.fillStyle = 'rgba(26,46,68,0.5)';
  ctx.fillText('LOCK No. 4 — EST. 1927', 0, 0);
  ctx.restore();
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = 'rgba(26,46,68,0.45)';
  ctx.fillText('FREE GUARD ZONE', (hogX + teeX - SHEET.houseR) / 2 + 30, sideBottom + 26);
  ctx.restore();
}

function drawHouse(ctx) {
  const { teeX, centerY, houseR, ring8, ring4, buttonR } = SHEET;
  const rings = [
    [houseR, COLORS.navy], [ring8, '#f5f2eb'], [ring4, COLORS.signalRed], [buttonR + 12, '#f5f2eb'],
  ];
  ctx.save();
  ctx.shadowColor = 'rgba(20,40,60,0.35)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  for (const [r, color] of rings) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(teeX, centerY, r, 0, 6.284); ctx.fill();
  }
  ctx.restore();
  // Paint wear: speckle the rings so they sit in the ice, not on it.
  const rnd = seededRandom(777);
  for (let i = 0; i < 700; i++) {
    const a = rnd() * 6.284, r = Math.sqrt(rnd()) * houseR;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(teeX + Math.cos(a) * r, centerY + Math.sin(a) * r, 0.8 + rnd() * 1.6, 0, 6.284);
    ctx.fill();
  }
  // Brass button: a riveted lock-gate pin at the very centre.
  const g = ctx.createRadialGradient(teeX - 4, centerY - 4, 2, teeX, centerY, buttonR + 3);
  g.addColorStop(0, '#ffe9a3'); g.addColorStop(0.6, COLORS.brass); g.addColorStop(1, COLORS.brassDark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(teeX, centerY, buttonR, 0, 6.284); ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,8,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(teeX, centerY, buttonR, 0, 6.284); ctx.stroke();
  ctx.fillStyle = 'rgba(90,64,8,0.9)';
  ctx.beginPath(); ctx.arc(teeX, centerY, 3, 0, 6.284); ctx.fill();
  // Ring size labels.
  ctx.fillStyle = 'rgba(245,242,235,0.92)';
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('12 FT', teeX, centerY - houseR + 22);
  ctx.fillStyle = 'rgba(26,46,68,0.75)';
  ctx.fillText('8 FT', teeX, centerY - ring8 + 20);
  ctx.fillStyle = 'rgba(245,242,235,0.95)';
  ctx.fillText('4 FT', teeX, centerY - ring4 + 18);
}

function drawBrickWall(ctx, rnd, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = '#4a2c26';
  ctx.fillRect(x, y, w, h);
  const bw = 46, bh = h / 2;
  for (let row = 0; row < 2; row++) {
    const offset = row % 2 ? -bw / 2 : 0;
    for (let bx = x + offset; bx < x + w; bx += bw) {
      const shade = 0.82 + rnd() * 0.36;
      ctx.fillStyle = `rgb(${Math.round(122 * shade)},${Math.round(62 * shade)},${Math.round(50 * shade)})`;
      ctx.fillRect(bx + 2, y + row * bh + 2, bw - 4, bh - 4);
      ctx.fillStyle = 'rgba(255,220,190,0.10)';
      ctx.fillRect(bx + 2, y + row * bh + 2, bw - 4, 3);
    }
  }
  ctx.restore();
}

function drawBollard(ctx, x, y) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  const g = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, 15);
  g.addColorStop(0, '#6b7684'); g.addColorStop(0.6, '#333c47'); g.addColorStop(1, '#161c24');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 14, 0, 6.284); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(244,196,48,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, 10.5, 0, 6.284); ctx.stroke();
  ctx.fillStyle = '#0d1117';
  ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.284); ctx.fill();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
