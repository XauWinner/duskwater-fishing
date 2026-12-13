// Splashes, spray and floating reward text: the small physics that makes a
// cast land, a bite erupt and a catch feel like it has weight.

export function makeParticles() {
  return { drops: [], rings: [], floaters: [] };
}

/** A burst of water drops plus an expanding ring at (x, y). */
export function splash(p, x, y, power, rand) {
  const n = Math.round(14 + power * 26);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.5;
    const v = 90 + rand() * 240 * power;
    p.drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.55 + rand() * 0.4, r: 1.6 + rand() * 2.8 });
  }
  p.rings.push({ x, y, r: 6, life: 0.9, max: 46 + power * 60 });
}

/** Rising text such as "+48 coins" where a catch landed. */
export function floatText(p, x, y, text, color = '#ffd166') {
  p.floaters.push({ x, y, text, color, life: 1.6 });
}

export function stepParticles(p, dt) {
  for (const d of p.drops) {
    d.vy += 760 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.life -= dt;
  }
  p.drops = p.drops.filter((d) => d.life > 0);
  for (const r of p.rings) {
    r.r += (r.max - r.r) * dt * 3.2;
    r.life -= dt;
  }
  p.rings = p.rings.filter((r) => r.life > 0);
  for (const f of p.floaters) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  p.floaters = p.floaters.filter((f) => f.life > 0);
}

export function drawParticles(ctx, p) {
  ctx.fillStyle = 'rgba(230,246,255,0.9)';
  for (const d of p.drops) {
    ctx.globalAlpha = Math.min(1, d.life * 2);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.4;
  for (const r of p.rings) {
    ctx.globalAlpha = Math.max(0, r.life) * 0.8;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.30, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = '800 30px system-ui, sans-serif';
  for (const f of p.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,20,32,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
