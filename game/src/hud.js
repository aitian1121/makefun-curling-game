// Scoreboard and overlays in the sport's own spirit: a cast-iron line
// score with end columns and a brass hammer badge, stone pips, the live
// shot indicator, weight meter with named zones, and the glaze legend.

import { COLORS, DIFFICULTY, ENDS, STONES_PER_END, TEAMS, VIEW, WEIGHT_ZONES } from './config.js';
import { roundRect } from './sheet.js';
import { countingStones, stonesLeft } from './match.js';

const PANEL_X = 968, PANEL_W = 296;

export function drawTopBar(ctx, g) {
  const m = g.match;
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#1b2a3c'); grad.addColorStop(1, '#101a28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, 64);
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(0, 62, VIEW.w, 2.5);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 27px Georgia, serif';
  ctx.fillText('IRONLOCK CURLING', 22, 27);
  ctx.font = '600 13px Georgia, serif';
  ctx.fillStyle = '#9db8cc';
  ctx.fillText('LOCK No. 4 · FLOODLIT SHEET · GLAZE-TRACK RULES', 23, 50);
  // End / hammer / score, always on screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 24px Georgia, serif';
  const endShown = Math.min(m.end, ENDS);
  ctx.fillText(`END ${endShown} / ${ENDS}`, 520, 32);
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = TEAMS[m.hammer].ink;
  ctx.fillText(`HAMMER: ${TEAMS[m.hammer].name}`, 712, 32);
  drawHammerIcon(ctx, 602, 32, 1);
  ctx.font = '800 26px Georgia, serif';
  ctx.fillStyle = TEAMS[0].ink;
  ctx.fillText(`${m.totals[0]}`, 838, 32);
  ctx.fillStyle = '#8fa9bd';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('—', 862, 32);
  ctx.fillStyle = TEAMS[1].ink;
  ctx.font = '800 26px Georgia, serif';
  ctx.fillText(`${m.totals[1]}`, 886, 32);
  ctx.font = '600 12px Georgia, serif';
  ctx.fillStyle = '#9db8cc';
  ctx.fillText(g.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)', 1180, 32);
  ctx.restore();
}

export function drawHammerIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-2.2, -2, 4.4, 17);
  const g = ctx.createLinearGradient(-9, -11, 9, -2);
  g.addColorStop(0, '#ffe9a3'); g.addColorStop(1, COLORS.brassDark);
  ctx.fillStyle = g;
  roundRect(ctx, -10, -12, 20, 9, 2.5); ctx.fill();
  ctx.restore();
}

export function drawScorePanel(ctx, g) {
  const m = g.match;
  ctx.save();
  const grad = ctx.createLinearGradient(PANEL_X, 84, PANEL_X, 656);
  grad.addColorStop(0, '#182635'); grad.addColorStop(1, '#101a28');
  ctx.fillStyle = grad;
  roundRect(ctx, PANEL_X, 84, PANEL_W, 572, 12); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL_X, 84, PANEL_W, 572, 12); ctx.stroke();
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText('LINE SCORE', PANEL_X + PANEL_W / 2, 112);

  // End columns.
  const colX = (i) => PANEL_X + 160 + i * 26;
  ctx.font = '700 14px Georgia, serif';
  ctx.fillStyle = '#9db8cc';
  for (let i = 0; i < ENDS; i++) ctx.fillText(String(i + 1), colX(i), 140);
  ctx.fillText('TOT', colX(ENDS) + 6, 140);
  for (let team = 0; team < 2; team++) {
    const y = 172 + team * 46;
    ctx.fillStyle = TEAMS[team].granite;
    ctx.beginPath(); ctx.arc(PANEL_X + 26, y, 11, 0, 6.284); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(PANEL_X + 26, y, 11, 0, 6.284); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.paper;
    ctx.font = '800 13.5px Georgia, serif';
    ctx.fillText(TEAMS[team].name, PANEL_X + 44, y - 8);
    ctx.font = '600 10.5px Georgia, serif';
    ctx.fillStyle = '#9db8cc';
    ctx.fillText(team === 0 ? 'YOU · blaze orange' : `CPU · ${DIFFICULTY[g.difficulty].name}`, PANEL_X + 44, y + 10);
    ctx.textAlign = 'center';
    ctx.font = '800 19px Georgia, serif';
    for (let i = 0; i < ENDS; i++) {
      const v = m.lineScore[team][i];
      ctx.fillStyle = v === undefined ? '#43586c' : (v > 0 ? COLORS.brass : '#c7d6e2');
      ctx.fillText(v === undefined ? '·' : String(v), colX(i), y);
    }
    ctx.fillStyle = COLORS.paper;
    ctx.font = '800 23px Georgia, serif';
    ctx.fillText(String(m.totals[team]), colX(ENDS) + 6, y);
  }

  divider(ctx, 262);
  // Stones remaining as pips.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9db8cc';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('STONES LEFT THIS END', PANEL_X + 20, 284);
  for (let team = 0; team < 2; team++) {
    const y = 308 + team * 30;
    ctx.fillStyle = TEAMS[team].ink;
    ctx.font = '700 13px Georgia, serif';
    ctx.fillText(TEAMS[team].short, PANEL_X + 20, y);
    for (let i = 0; i < STONES_PER_END; i++) {
      const x = PANEL_X + 76 + i * 34;
      const left = i < stonesLeft(m, team);
      ctx.fillStyle = left ? TEAMS[team].granite : 'rgba(120,140,160,0.25)';
      ctx.beginPath(); ctx.arc(x, y, 11, 0, 6.284); ctx.fill();
      if (left) {
        ctx.fillStyle = TEAMS[team].handle;
        roundRect(ctx, x - 6.5, y - 2.2, 13, 4.4, 2.2); ctx.fill();
      }
    }
  }

  divider(ctx, 378);
  // Live shot indicator.
  const counting = countingStones(m.stones);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9db8cc';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('COUNTING NOW', PANEL_X + 20, 400);
  ctx.font = '800 21px Georgia, serif';
  if (counting.team === -1) {
    ctx.fillStyle = '#c7d6e2';
    ctx.fillText('House is empty', PANEL_X + 20, 428);
  } else {
    ctx.fillStyle = TEAMS[counting.team].ink;
    ctx.fillText(`${TEAMS[counting.team].name} +${counting.count}`, PANEL_X + 20, 428);
  }
  ctx.font = '600 13.5px Georgia, serif';
  ctx.fillStyle = '#c7d6e2';
  wrapText(ctx, g.statusLine, PANEL_X + 20, 456, PANEL_W - 40, 19, 2);

  divider(ctx, 502);
  // Glaze legend — the signature rule, always readable.
  ctx.fillStyle = COLORS.brass;
  ctx.font = '800 14px Georgia, serif';
  ctx.fillText('GLAZE TRACK RULE', PANEL_X + 20, 524);
  // Sample lane.
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(93,143,192,0.9)';
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(PANEL_X + 24, 548); ctx.lineTo(PANEL_X + 104, 548); ctx.stroke();
  ctx.strokeStyle = 'rgba(196,228,250,0.95)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(PANEL_X + 24, 548); ctx.lineTo(PANEL_X + 104, 548); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#c7d6e2';
  ctx.font = '600 13px Georgia, serif';
  ctx.fillText('Swept ice stays polished', PANEL_X + 116, 541);
  ctx.fillText('all end: -35% drag,', PANEL_X + 116, 558);
  ctx.fillText('-50% curl for any stone.', PANEL_X + 116, 575);
  ctx.fillStyle = '#9db8cc';
  ctx.font = '600 12.5px Georgia, serif';
  ctx.fillText('Mouse aim · hold = weight · Q/E handle', PANEL_X + 20, 606);
  ctx.fillText('Hold + scrub = sweep · H help · P pause', PANEL_X + 20, 626);
  ctx.restore();
}

function divider(ctx, y) {
  ctx.strokeStyle = 'rgba(120,150,180,0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(PANEL_X + 16, y); ctx.lineTo(PANEL_X + PANEL_W - 16, y); ctx.stroke();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

// Weight meter along the bottom of the sheet, named zones and all.
export function drawWeightMeter(ctx, g) {
  const x = 150, y = 676, w = 640, h = 22;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText('WEIGHT', 66, y + h / 2);
  let from = 0;
  for (const zone of WEIGHT_ZONES) {
    const zw = (zone.to - from) * w;
    ctx.fillStyle = zone.color;
    ctx.globalAlpha = 0.32;
    ctx.fillRect(x + from * w, y, zw, h);
    ctx.globalAlpha = 1;
    from = zone.to;
  }
  // Fill up to current charge, then zone names on top so they stay legible.
  const charge = g.charge;
  if (charge > 0) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fb069'); grad.addColorStop(0.6, '#e9c46a'); grad.addColorStop(1, '#d63b2f');
    ctx.fillStyle = grad;
    ctx.fillRect(x + 1, y + 3, Math.max(0, charge * w - 2), h - 6);
  }
  from = 0;
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  for (const zone of WEIGHT_ZONES) {
    const zw = (zone.to - from) * w;
    ctx.fillStyle = '#10202f';
    ctx.fillText(zone.name, x + from * w + zw / 2 + 1, y + h / 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(zone.name, x + from * w + zw / 2, y + h / 2);
    from = zone.to;
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, h);
  // Marker for the weight that reaches the button on fresh ice.
  const drawMark = x + 0.50 * w;
  ctx.fillStyle = COLORS.paper;
  ctx.beginPath();
  ctx.moveTo(drawMark, y - 7); ctx.lineTo(drawMark - 6, y - 16); ctx.lineTo(drawMark + 6, y - 16);
  ctx.closePath(); ctx.fill();
  ctx.font = '600 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('button', drawMark, y - 24);
  // Handle / curl indicator.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 15px Georgia, serif';
  const curlWord = g.spin > 0 ? 'HANDLE: bends DOWN ▼' : 'HANDLE: bends UP ▲';
  ctx.fillText(curlWord, 812, y + h / 2);
  ctx.restore();
}

export function drawBanner(ctx, text, sub, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Dark iron plate behind the call so it reads over bright ice.
  ctx.font = '800 44px Georgia, serif';
  const plateW = Math.max(ctx.measureText(text).width, sub ? sub.length * 11 : 0) + 56;
  ctx.fillStyle = 'rgba(13,22,34,0.78)';
  roundRect(ctx, 494 - plateW / 2, 116, plateW, sub ? 92 : 62, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,196,48,0.55)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, 494 - plateW / 2, 116, plateW, sub ? 92 : 62, 12);
  ctx.stroke();
  ctx.font = '800 44px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.paper;
  ctx.fillText(text, 494, 150);
  if (sub) {
    ctx.font = '700 19px Georgia, serif';
    ctx.fillStyle = COLORS.brass;
    ctx.fillText(sub, 494, 188);
  }
  ctx.restore();
}

export function drawTitleOverlay(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,24,0.62)';
  ctx.fillRect(36, 84, 916, 572);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 58px Georgia, serif';
  ctx.fillText('IRONLOCK CURLING', 494, 196);
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = COLORS.brass;
  ctx.fillText('FOUR ENDS ON THE FROZEN LOCK · WIN THE HAMMER, KEEP THE GLAZE', 494, 238);
  ctx.font = '600 17.5px Georgia, serif';
  ctx.fillStyle = '#dfeaf4';
  const lines = [
    'Mouse aims the skip\u2019s broom. Hold mouse or Space to charge weight, release to deliver.',
    'Q / E sets the handle — the stone curls as it slows. Sweep (hold + scrub, or mash A/D)',
    'to bend the line straighter and lay a GLAZE TRACK: polished ice that lasts all end,',
    'giving every later stone -35% drag and -50% curl. Build highways. Steal theirs.',
    'Closest stone scores; hammer (last stone) goes to the team that did not score.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 494, 292 + i * 27));
  ctx.font = '800 21px Georgia, serif';
  ctx.fillStyle = COLORS.paper;
  ctx.fillText('CPU SKIP:  1 DECKHAND    2 FOREMAN    3 LOCKMASTER', 494, 468);
  ctx.fillStyle = COLORS.brass;
  ctx.font = '800 17px Georgia, serif';
  ctx.fillText(`selected: ${DIFFICULTY[g.difficulty].name}`, 494, 496);
  const pulse = 0.72 + 0.28 * Math.sin(g.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 27px Georgia, serif';
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', 494, 556);
  ctx.restore();
}

export function drawHelpOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,24,0.78)';
  ctx.fillRect(36, 84, 916, 572);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 32px Georgia, serif';
  ctx.fillText('HOW TO PLAY IRONLOCK', 110, 140);
  ctx.font = '600 18px Georgia, serif';
  ctx.fillStyle = '#dfeaf4';
  const lines = [
    'AIM — move the mouse; the skip\u2019s broom is your target. Arrow keys fine-trim.',
    'HANDLE — Q bends the stone up-sheet, E bends it down. Curl bites as it slows.',
    'WEIGHT — hold mouse / Space, release to deliver. Guard, Draw, Hack, Peel zones.',
    'SWEEP — while your stone runs, hold mouse / Space and scrub, or mash A/D.',
    '        Sweeping cuts drag and curl — and polishes a glaze track into the ice.',
    'GLAZE — tracks last the whole end: -35% drag, -50% curl for ANY stone on them.',
    'SCORE — closest to the brass button counts, one per stone inside the rival\u2019s best.',
    'HAMMER — last stone of the end; it passes to the team that did not score.',
    'Stones short of the hog line, past the back line, or out the side are removed.',
    'P pause · M mute · R restart match · H close help',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 110, 196 + i * 34));
  ctx.restore();
}

export function drawEndOverlay(ctx, g) {
  const m = g.match;
  const win = m.totals[0] > m.totals[1] ? 0 : (m.totals[1] > m.totals[0] ? 1 : -1);
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,24,0.66)';
  ctx.fillRect(36, 84, 916, 572);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 52px Georgia, serif';
  ctx.fillText(win === 0 ? 'STOKERS TAKE THE LOCK!' : win === 1 ? 'LOCKMASTERS HOLD THE LOCK' : 'DEAD LEVEL ON THE ICE', 494, 220);
  ctx.font = '800 34px Georgia, serif';
  ctx.fillStyle = TEAMS[0].ink;
  ctx.fillText(`STOKERS ${m.totals[0]}`, 380, 292);
  ctx.fillStyle = TEAMS[1].ink;
  ctx.fillText(`${m.totals[1]} LOCKMASTERS`, 620, 292);
  ctx.font = '600 18px Georgia, serif';
  ctx.fillStyle = '#dfeaf4';
  ctx.fillText(win === 0 ? 'The glaze highways were yours. The lock-keeper owes you a round.'
    : win === 1 ? 'The old skip read every track. Run it back?'
    : 'Honours even under the floodlights.', 494, 348);
  const pulse = 0.72 + 0.28 * Math.sin(g.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 26px Georgia, serif';
  ctx.fillText('CLICK OR PRESS ENTER FOR A REMATCH', 494, 440);
  ctx.restore();
}

export function drawPauseOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,24,0.55)';
  ctx.fillRect(36, 84, 916, 572);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.paper;
  ctx.font = '800 44px Georgia, serif';
  ctx.fillText('PAUSED', 494, 350);
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('P to resume · R restart · H help', 494, 396);
  ctx.restore();
}
