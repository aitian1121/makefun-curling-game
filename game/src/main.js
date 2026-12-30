// Ironlock Curling — the conductor. Owns the match state machine
// (title, aim, charge, slide, AI turn, end banner, game over), runs
// physics, lays glaze under the brooms, and draws sheet, stones, HUD.

import { ENDS, SHEET, STONE_R, TEAMS, VIEW, WEIGHT } from './config.js';
import { anyMoving, makeStone, previewPath, stepStones } from './physics.js';
import { beginStroke, drawGlaze, layGlaze, onGlaze } from './glaze.js';
import { createMatch, countingStones, finishEnd, matchOver, scoreEnd, stonesLeft, teamToThrow } from './match.js';
import { chooseAiShot } from './ai.js';
import { createAudio } from './audio.js';
import { chipBurst, createFx, drawFx, sprayIce, updateFx } from './fx.js';
import { renderSheetBackdrop } from './sheet.js';
import { drawPreview, drawStone, drawSweepers, drawTargetBroom } from './stones.js';
import {
  drawBanner, drawEndOverlay, drawHelpOverlay, drawPauseOverlay,
  drawScorePanel, drawTitleOverlay, drawTopBar, drawWeightMeter,
} from './hud.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const backdrop = renderSheetBackdrop();
const audio = createAudio();

const params = new URLSearchParams(location.search);
let rngState = (parseInt(params.get('seed') || '20261228', 10) >>> 0) || 1;
function rng() {
  rngState ^= rngState << 13; rngState ^= rngState >>> 17; rngState ^= rngState << 5;
  return ((rngState >>> 0) % 100000) / 100000;
}

const g = {
  match: createMatch(),
  mode: 'title', // title | aim | charge | slide | aiWait | endBanner | gameOver
  time: 0,
  timeScale: params.get('fast') ? 7 : 1,
  frozen: false,
  paused: false,
  help: false,
  difficulty: 1,
  muted: false,
  aimAngle: 0,
  aimPoint: { x: SHEET.teeX, y: SHEET.centerY },
  spin: 1,
  charge: 0,
  chargeDir: 1,
  activeStone: null,
  sweeping: false,
  sweepIntensity: 0,
  scrubEnergy: 0,
  mouse: { x: 700, y: 370, down: false },
  keys: { space: false },
  statusLine: 'Welcome to Lock No. 4.',
  banner: null,
  aiShot: null,
  aiTimer: 0,
  endTimer: 0,
  pendingResult: null,
  fx: createFx(),
  lastClackAt: 0,
};

function setStatus(text) {
  g.statusLine = text;
  statusEl.textContent = text;
}

function showBanner(text, sub, seconds = 2.4) {
  g.banner = { text, sub, until: g.time + seconds };
}

function newMatch() {
  g.match = createMatch();
  g.activeStone = null;
  g.charge = 0;
  g.banner = null;
  beginTurn();
}

function beginTurn() {
  const team = teamToThrow(g.match);
  if (team === -1) {
    const result = scoreEnd(g.match.stones);
    g.pendingResult = result;
    g.mode = 'endBanner';
    g.endTimer = 2.8;
    if (result.team === -1) {
      showBanner(`END ${g.match.end} — BLANK`, 'no score · hammer stays put', 2.8);
      setStatus('Blank end. The hammer stays where it is.');
    } else {
      showBanner(`END ${g.match.end} — ${TEAMS[result.team].name} +${result.points}`,
        'hammer passes to the team that did not score', 2.8);
      setStatus(`${TEAMS[result.team].name} score ${result.points}.`);
    }
    audio.bell(result.points);
    return;
  }
  if (team === 0) {
    g.mode = 'aim';
    g.charge = 0;
    const hammerNote = g.match.hammer === 0 && stonesLeft(g.match, 0) === 1 ? ' Hammer stone — make it count!' : '';
    setStatus(`Your stone (${stonesLeft(g.match, 0)} left). Aim, hold for weight, release.${hammerNote}`);
  } else {
    g.mode = 'aiWait';
    g.aiTimer = 1.15;
    g.aiShot = chooseAiShot(g.match, g.difficulty, rng);
    setStatus(`Lockmaster skip calls: ${g.aiShot.call}.`);
  }
}

function deliver(team, angle, speed, spin) {
  const stone = makeStone(team, SHEET.hackX, SHEET.centerY);
  stone.delivered = true;
  stone.moving = true;
  stone.spin = spin;
  stone.angle = spin > 0 ? 0.5 : -0.5;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  g.match.stones.push(stone);
  g.match.thrown[team] += 1;
  g.activeStone = stone;
  g.mode = 'slide';
  g.sweeping = false;
  g.sweepIntensity = 0;
  beginStroke(g.match.glaze);
  audio.release();
  return stone;
}

function settleAfterSlide() {
  const s = g.activeStone;
  if (s && !s.out && !s.touched && s.x - STONE_R < SHEET.hogX) {
    s.out = true;
    showBanner('HOGGED!', 'short of the hog line — stone removed', 1.8);
    setStatus('Hogged: the stone never crossed the hog line.');
  }
  g.match.stones = g.match.stones.filter((st) => !st.out);
  g.activeStone = null;
  g.sweeping = false;
  audio.setRumble(0, false);
  audio.setSweep(0);
  beginTurn();
}

function update(dt) {
  g.time += dt;
  updateFx(g.fx, dt);
  if (g.paused || g.help || g.frozen) return;
  const step = dt * g.timeScale;

  if (g.mode === 'charge') {
    g.charge += g.chargeDir * step / 1.25;
    if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
    if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
  }

  if (g.mode === 'aiWait') {
    g.aiTimer -= step;
    if (g.aiTimer <= 0 && g.aiShot) {
      const shot = g.aiShot;
      g.aiShot = null;
      deliver(1, shot.angle, shot.speed, shot.spin);
    }
  }

  if (g.mode === 'endBanner') {
    g.endTimer -= step;
    if (g.endTimer <= 0) {
      finishEnd(g.match);
      if (matchOver(g.match)) {
        g.mode = 'gameOver';
        setStatus('Match over.');
      } else {
        showBanner(`END ${g.match.end} OF ${ENDS}`, `${TEAMS[g.match.hammer].name} hold the hammer`, 1.8);
        beginTurn();
      }
    }
  }

  if (g.mode === 'slide') {
    updateSweeping(step);
    stepStones(g.match.stones, g.match.glaze, step, {
      sweeping: g.sweeping,
      active: g.activeStone,
      onClack: (impact, x, y) => {
        const strength = Math.min(1, impact / 300);
        chipBurst(g.fx, x, y, strength);
        if (g.time - g.lastClackAt > 0.05) {
          audio.clack(strength);
          g.lastClackAt = g.time;
        }
        if (impact > 190) setStatus('Granite on granite — that one moved!');
      },
    });
    if (g.sweeping && g.activeStone && g.activeStone.moving) {
      const s = g.activeStone;
      const speed = Math.hypot(s.vx, s.vy) || 1;
      const bx = s.x + (s.vx / speed) * (STONE_R + 24);
      const by = s.y + (s.vy / speed) * (STONE_R + 24);
      layGlaze(g.match.glaze, bx, by);
      if (Math.random() < 0.75) sprayIce(g.fx, bx, by, Math.atan2(s.vy, s.vx) + Math.PI, 2);
    }
    const fastest = Math.max(0, ...g.match.stones.filter((s) => s.moving).map((s) => Math.hypot(s.vx, s.vy)));
    const activeGlazed = g.activeStone ? onGlaze(g.match.glaze, g.activeStone.x, g.activeStone.y) : false;
    audio.setRumble(fastest / 480, activeGlazed);
    audio.setSweep(g.sweeping ? g.sweepIntensity : 0);
    if (!anyMoving(g.match.stones)) settleAfterSlide();
  }
}

function updateSweeping(dt) {
  const s = g.activeStone;
  g.scrubEnergy = Math.max(0, g.scrubEnergy - dt * 2.2);
  if (!s || !s.moving) { g.sweeping = false; g.sweepIntensity = 0; return; }
  if (s.team === 0) {
    const held = g.mouse.down || g.keys.space;
    const target = held ? Math.max(0.55, Math.min(1, g.scrubEnergy)) : Math.min(1, g.scrubEnergy);
    g.sweepIntensity += (target - g.sweepIntensity) * Math.min(1, dt * 10);
  } else {
    // The Lockmaster sweepers work when their stone is dying short.
    const speed = Math.hypot(s.vx, s.vy);
    const want = speed > 40 && speed < 210 && s.x < SHEET.teeX - 30 ? 0.85 : 0;
    g.sweepIntensity += (want - g.sweepIntensity) * Math.min(1, dt * 6);
  }
  g.sweeping = g.sweepIntensity > 0.3;
  if (g.sweeping && s.team === 0) setStatusThrottled('Sweeping! Glaze going down…');
}

let lastSweepStatus = 0;
function setStatusThrottled(text) {
  if (g.time - lastSweepStatus > 2.5) {
    lastSweepStatus = g.time;
    setStatus(text);
  }
}

function draw() {
  ctx.drawImage(backdrop, 0, 0);
  drawGlaze(ctx, g.match.glaze, g.time);

  const counting = countingStones(g.match.stones);
  const countingSet = new Set(counting.stones);

  if ((g.mode === 'aim' || g.mode === 'charge') && !g.help) {
    const speed = WEIGHT.min + (g.mode === 'charge' ? g.charge : 0.5) * (WEIGHT.max - WEIGHT.min);
    const pts = previewPath(g.match.stones, g.match.glaze, g.aimAngle, speed, g.spin);
    drawPreview(ctx, pts, 0);
    drawTargetBroom(ctx, g.aimPoint.x, g.aimPoint.y, 0, g.time);
    // The stone in the hack, handle set.
    const hackStone = makeStone(0, SHEET.hackX, SHEET.centerY);
    hackStone.angle = g.spin > 0 ? 0.5 : -0.5;
    drawStone(ctx, hackStone, { active: true });
  }
  if (g.mode === 'aiWait' && g.aiShot) {
    const pts = previewPath(g.match.stones, g.match.glaze, g.aiShot.angle, g.aiShot.speed, g.aiShot.spin);
    drawPreview(ctx, pts, 1);
    const hackStone = makeStone(1, SHEET.hackX, SHEET.centerY);
    hackStone.angle = g.aiShot.spin > 0 ? 0.5 : -0.5;
    drawStone(ctx, hackStone, { active: true });
  }

  const sorted = [...g.match.stones].filter((s) => !s.out).sort((a, b) => a.y - b.y);
  for (const s of sorted) {
    drawStone(ctx, s, {
      counting: countingSet.has(s),
      active: s === g.activeStone && s.moving,
      time: g.time,
    });
  }
  if (g.sweeping && g.activeStone && g.activeStone.moving) {
    drawSweepers(ctx, g.activeStone, g.time, g.sweepIntensity);
  }
  drawFx(ctx, g.fx, g.time);

  drawTopBar(ctx, g);
  drawScorePanel(ctx, g);
  drawWeightMeter(ctx, g);

  if (g.banner && g.time < g.banner.until) {
    const fade = Math.min(1, (g.banner.until - g.time) / 0.45);
    drawBanner(ctx, g.banner.text, g.banner.sub, fade);
  }
  if (g.mode === 'title') drawTitleOverlay(ctx, g);
  if (g.mode === 'gameOver') drawEndOverlay(ctx, g);
  if (g.paused) drawPauseOverlay(ctx);
  if (g.help) drawHelpOverlay(ctx);
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

const actions = {
  onAim(x, y) {
    if (g.mode !== 'aim' && g.mode !== 'charge') return;
    g.aimPoint.x = Math.max(SHEET.hackX + 60, Math.min(SHEET.right - 10, x));
    g.aimPoint.y = Math.max(SHEET.sideTop, Math.min(SHEET.sideBottom, y));
    const raw = Math.atan2(g.aimPoint.y - SHEET.centerY, g.aimPoint.x - SHEET.hackX);
    g.aimAngle = Math.max(-0.34, Math.min(0.34, raw));
  },
  onPress() {
    audio.unlock();
    if (g.mode === 'title' || g.mode === 'gameOver') { newMatch(); return; }
    if (g.mode === 'aim') {
      g.mode = 'charge';
      g.charge = 0;
      g.chargeDir = 1;
    }
  },
  onRelease() {
    if (g.mode === 'charge') {
      const speed = WEIGHT.min + g.charge * (WEIGHT.max - WEIGHT.min);
      g.charge = 0;
      deliver(0, g.aimAngle, speed, g.spin);
    }
  },
  onConfirm() {
    audio.unlock();
    if (g.mode === 'title' || g.mode === 'gameOver') newMatch();
  },
  onHandle(spin) {
    g.spin = spin;
    audio.click();
  },
  onTrim(delta) {
    g.aimAngle = Math.max(-0.34, Math.min(0.34, g.aimAngle + delta));
    g.aimPoint.x = SHEET.teeX;
    g.aimPoint.y = SHEET.centerY + Math.tan(g.aimAngle) * (SHEET.teeX - SHEET.hackX);
  },
  onPause() { if (g.mode !== 'title') g.paused = !g.paused; },
  onHelp() { g.help = !g.help; },
  onMute() { g.muted = audio.toggleMute(); },
  onRestart() { if (g.mode !== 'title') newMatch(); },
  onDifficulty(i) {
    g.difficulty = i;
    audio.click();
    setStatus(`CPU skip: ${['DECKHAND', 'FOREMAN', 'LOCKMASTER'][i]}.`);
  },
};
bindInput(canvas, g, actions);

// Screenshot staging and a small test surface for the headless playtest.
const shot = params.get('shot');
if (shot) stageShot(g, shot);
window.__ironlock = {
  g,
  state() {
    return {
      mode: g.mode, end: g.match.end, hammer: g.match.hammer,
      totals: [...g.match.totals], thrown: [...g.match.thrown],
      stones: g.match.stones.filter((s) => !s.out).length,
      glazeStrokes: g.match.glaze.strokes.filter((s) => s.length > 1).length,
      sweeping: g.sweeping,
    };
  },
  deliverPlayer(speed = 318, angle = 0, spin = 1) {
    if (g.mode === 'title' || g.mode === 'gameOver') newMatch();
    if (g.mode === 'aim') deliver(0, angle, speed, spin);
    return this.state();
  },
  setTimeScale(v) { g.timeScale = v; },
};

requestAnimationFrame(frame);
