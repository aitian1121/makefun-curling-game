// Particles and impact rings: ice spray off the brooms, granite chips on
// a clack, expanding rings where stones met, floodlight dust motes.

export function createFx() {
  return { particles: [], rings: [], motes: seedMotes() };
}

function seedMotes() {
  const motes = [];
  let seed = 1234567;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 70; i++) {
    motes.push({ x: rnd() * 1280, y: rnd() * 720, r: 0.8 + rnd() * 1.8, p: rnd() * 6.28 });
  }
  return motes;
}

export function sprayIce(fx, x, y, dirAngle, count) {
  for (let i = 0; i < count; i++) {
    const a = dirAngle + (Math.random() - 0.5) * 1.5;
    const sp = 30 + Math.random() * 90;
    fx.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.35 + Math.random() * 0.4, age: 0, r: 1 + Math.random() * 2.2,
      color: 'rgba(235,248,255,',
    });
  }
}

export function chipBurst(fx, x, y, strength) {
  const count = Math.round(6 + strength * 22);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160 * (0.4 + strength);
    fx.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.3 + Math.random() * 0.45, age: 0, r: 1 + Math.random() * 2.6,
      color: Math.random() < 0.5 ? 'rgba(255,255,255,' : 'rgba(190,220,240,',
    });
  }
  fx.rings.push({ x, y, age: 0, life: 0.45, strength });
}

export function updateFx(fx, dt) {
  for (const p of fx.particles) {
    p.age += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= (1 - 2.6 * dt); p.vy *= (1 - 2.6 * dt);
  }
  fx.particles = fx.particles.filter((p) => p.age < p.life);
  for (const r of fx.rings) r.age += dt;
  fx.rings = fx.rings.filter((r) => r.age < r.life);
}

export function drawFx(ctx, fx, time) {
  ctx.save();
  for (const m of fx.motes) {
    const tw = 0.10 + 0.09 * Math.sin(time * 0.7 + m.p);
    ctx.fillStyle = `rgba(255,240,200,${tw})`;
    ctx.beginPath();
    ctx.arc(m.x + Math.sin(time * 0.11 + m.p) * 14, m.y + Math.cos(time * 0.09 + m.p) * 9, m.r, 0, 6.284);
    ctx.fill();
  }
  for (const r of fx.rings) {
    const t = r.age / r.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - t)})`;
    ctx.lineWidth = 3.5 * (1 - t) + 0.6;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 18 + t * (46 + r.strength * 60), 0, 6.284);
    ctx.stroke();
  }
  for (const p of fx.particles) {
    ctx.fillStyle = p.color + (0.9 * (1 - p.age / p.life)) + ')';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.284);
    ctx.fill();
  }
  ctx.restore();
}
