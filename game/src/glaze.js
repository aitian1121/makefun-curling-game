// Glaze tracks — Ironlock's signature mechanic.
// Sweeping does not just help the running stone: the brooms polish the
// pebbled ice into a glossy lane that stays for the whole end. Any later
// stone (either team's) riding a glaze track keeps its speed (-35% drag)
// and bends half as much (-50% curl), so sweepers build highways their
// skip can reuse — and the other skip can steal.

const TRACK_HALF_WIDTH = 27; // px; a stone centre inside this rides the glaze
const MAX_POINTS = 900;

export function createGlaze() {
  return { strokes: [] }; // each stroke: [{x, y}, ...] centre-line points
}

export function clearGlaze(glaze) {
  glaze.strokes.length = 0;
}

// Lay glaze under the brooms. Points are appended to the current stroke;
// call beginStroke when a new delivery starts sweeping.
export function beginStroke(glaze) {
  glaze.strokes.push([]);
  if (glaze.strokes.length > 40) glaze.strokes.shift();
}

export function layGlaze(glaze, x, y) {
  let stroke = glaze.strokes[glaze.strokes.length - 1];
  if (!stroke) { beginStroke(glaze); stroke = glaze.strokes[0]; }
  const last = stroke[stroke.length - 1];
  if (last && Math.hypot(x - last.x, y - last.y) < 11) return;
  stroke.push({ x, y });
  let total = 0;
  for (const s of glaze.strokes) total += s.length;
  while (total > MAX_POINTS && glaze.strokes.length > 1) {
    total -= glaze.strokes.shift().length;
  }
}

function distToSegment(px, py, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y;
  const len2 = abx * abx + aby * aby;
  let t = len2 === 0 ? 0 : ((px - a.x) * abx + (py - a.y) * aby) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = a.x + abx * t, cy = a.y + aby * t;
  return Math.hypot(px - cx, py - cy);
}

// Is this point riding polished ice?
export function onGlaze(glaze, x, y) {
  for (const stroke of glaze.strokes) {
    for (let i = 1; i < stroke.length; i++) {
      const a = stroke[i - 1], b = stroke[i];
      if (x < Math.min(a.x, b.x) - TRACK_HALF_WIDTH || x > Math.max(a.x, b.x) + TRACK_HALF_WIDTH) continue;
      if (y < Math.min(a.y, b.y) - TRACK_HALF_WIDTH || y > Math.max(a.y, b.y) + TRACK_HALF_WIDTH) continue;
      if (distToSegment(x, y, a, b) <= TRACK_HALF_WIDTH) return true;
    }
    if (stroke.length === 1) {
      const p = stroke[0];
      if (Math.hypot(x - p.x, y - p.y) <= TRACK_HALF_WIDTH) return true;
    }
  }
  return false;
}

// Draw every polished lane: a dark cobalt gloss with a bright core and
// chevron ticks pointing down-sheet, unmistakable even at thumbnail size.
export function drawGlaze(ctx, glaze, time) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const stroke of glaze.strokes) {
    if (stroke.length < 2) continue;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
    };
    path();
    ctx.strokeStyle = 'rgba(70,118,168,0.42)';
    ctx.lineWidth = 40;
    ctx.stroke();
    path();
    ctx.strokeStyle = 'rgba(125,172,216,0.62)';
    ctx.lineWidth = 25;
    ctx.stroke();
    path();
    ctx.strokeStyle = 'rgba(196,228,250,0.85)';
    ctx.lineWidth = 9;
    ctx.stroke();
    // Chevron ticks along the lane, gently pulsing.
    ctx.strokeStyle = `rgba(240,250,255,${0.5 + 0.25 * Math.sin(time * 2.4)})`;
    ctx.lineWidth = 3;
    for (let i = 3; i < stroke.length; i += 4) {
      const a = stroke[i - 1], b = stroke[i];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
      const fx = Math.cos(ang), fy = Math.sin(ang);
      ctx.beginPath();
      ctx.moveTo(b.x - nx * 15 - fx * 7, b.y - ny * 15 - fy * 7);
      ctx.lineTo(b.x + fx * 8, b.y + fy * 8);
      ctx.lineTo(b.x + nx * 15 - fx * 7, b.y + ny * 15 - fy * 7);
      ctx.stroke();
    }
  }
  ctx.restore();
}
