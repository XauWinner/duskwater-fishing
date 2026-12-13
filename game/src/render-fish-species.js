// Drawing a fish so it reads as its species: body depth and length, tail shape
// (fork, fan, square, veil, ribbon, shark), dorsal (spiny, sail, round, back,
// ribbon), pattern (bands, spots, stripe, scales, plates, patches), snout and
// whiskers all come from the catalog. Used for the leaping catch, the catch
// card, the logbook, and the shadows that cruise under the bobber.

/**
 * Draw `species` centred at (x, y), `size` = body length in px, facing right
 * when `flip` is false. `swim` bends the tail; `silhouette` draws a dark shape
 * for logbook unknowns and underwater shadows.
 */
export function drawFish(ctx, species, x, y, size, opts = {}) {
  const { flip = false, swim = 0, silhouette = false, alpha = 1, angle = 0 } = opts;
  const b = species.body;
  const L = size * b.len;
  const D = size * b.depth;
  const c = species.colors;
  const body = silhouette ? 'rgba(8,18,28,0.85)' : null;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  const bend = Math.sin(swim) * D * 0.16;

  // --- tail fin (behind the body) ---
  ctx.fillStyle = body || c.fin;
  ctx.beginPath();
  const tx = -L / 2, tailLen = L * 0.30;
  if (b.tail === 'fork') {
    ctx.moveTo(tx + 4, 0);
    ctx.quadraticCurveTo(tx - tailLen, -D * 0.72 + bend, tx - tailLen * 0.82, -D * 0.30 + bend);
    ctx.quadraticCurveTo(tx - tailLen * 0.55, bend * 0.6, tx - tailLen * 0.82, D * 0.30 + bend);
    ctx.quadraticCurveTo(tx - tailLen, D * 0.72 + bend, tx + 4, 0);
  } else if (b.tail === 'veil' && b.plan === 'koi') {
    // koi tail: two long flowing lobes, translucent, never a solid paddle
    ctx.globalAlpha = alpha * 0.72;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(tx + 4, side * D * 0.10);
      ctx.bezierCurveTo(tx - tailLen * 0.9, side * D * 0.85 + bend,
        tx - tailLen * 1.45, side * D * 0.95 + bend, tx - tailLen * 1.5, side * D * 0.42 + bend);
      ctx.bezierCurveTo(tx - tailLen * 0.95, side * D * 0.30 + bend,
        tx - tailLen * 0.45, side * D * 0.16 + bend * 0.5, tx + 4, side * D * 0.16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(tx + 4, -D * 0.2);
    ctx.bezierCurveTo(tx - tailLen * 0.7, -D * 0.4 + bend, tx - tailLen * 0.8, D * 0.3 + bend, tx - tailLen * 0.3, D * 0.42 + bend);
    ctx.quadraticCurveTo(tx - tailLen * 0.2, D * 0.2, tx + 4, D * 0.2);
  } else if (b.tail === 'shark') {
    ctx.moveTo(tx + 4, 0);
    ctx.quadraticCurveTo(tx - tailLen * 0.5, -D * 0.95 + bend, tx - tailLen, -D * 0.85 + bend);
    ctx.quadraticCurveTo(tx - tailLen * 0.45, -D * 0.1 + bend, tx - tailLen * 0.7, D * 0.42 + bend);
    ctx.quadraticCurveTo(tx - tailLen * 0.3, D * 0.3, tx + 4, 0);
  } else if (b.tail === 'ribbon') {
    ctx.moveTo(tx + 4, -D * 0.16);
    ctx.quadraticCurveTo(tx - tailLen * 1.3, bend - D * 0.3, tx - tailLen * 1.5, bend);
    ctx.quadraticCurveTo(tx - tailLen * 1.3, bend + D * 0.3, tx + 4, D * 0.16);
  } else { // fan / square / round
    const spread = b.tail === 'square' ? 0.55 : 0.68;
    ctx.moveTo(tx + 4, 0);
    ctx.quadraticCurveTo(tx - tailLen, -D * spread + bend, tx - tailLen * 0.92, bend);
    ctx.quadraticCurveTo(tx - tailLen, D * spread + bend, tx + 4, 0);
  }
  ctx.closePath();
  ctx.fill();

  // --- body ---
  const snout = b.snout === 'long' ? L * 0.16 : 0;
  const grad = ctx.createLinearGradient(0, -D / 2, 0, D / 2);
  if (body) { grad.addColorStop(0, body); grad.addColorStop(1, body); }
  else { grad.addColorStop(0, c.back); grad.addColorStop(0.55, c.back); grad.addColorStop(1, c.belly); }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L / 2, bend * 0.4);
  if (b.plan === 'koi') {
    // blunt, rounded koi head: the forehead curves straight into the mouth
    ctx.bezierCurveTo(-L * 0.18, -D * 0.62, L * 0.18, -D * 0.60, L * 0.40, -D * 0.38);
    ctx.quadraticCurveTo(L * 0.54, -D * 0.12, L * 0.52, D * 0.06);
    ctx.quadraticCurveTo(L * 0.50, D * 0.28, L * 0.34, D * 0.42);
    ctx.bezierCurveTo(L * 0.05, D * 0.56, -L * 0.22, D * 0.48, -L * 0.42, D * 0.30);
    ctx.quadraticCurveTo(-L * 0.48, D * 0.16, -L / 2, bend * 0.4);
  } else {
    ctx.bezierCurveTo(-L * 0.18, -D * 0.62, L * 0.22, -D * 0.55, L / 2 - snout * 0.4, -D * 0.16);
    if (snout) ctx.lineTo(L / 2 + snout, D * 0.02);
    ctx.bezierCurveTo(L * 0.30, D * 0.34, L * 0.05, D * 0.55, -L * 0.22, D * 0.48);
    ctx.quadraticCurveTo(-L * 0.42, D * 0.30, -L / 2, bend * 0.4);
  }
  ctx.closePath();
  ctx.fill();

  // --- pattern, clipped to the body ---
  if (!silhouette && b.pattern !== 'plain') {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = c.mark;
    ctx.strokeStyle = c.mark;
    if (b.pattern === 'bands') {
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 5; i++) {
        const bx = -L * 0.34 + i * L * 0.17;
        ctx.beginPath();
        ctx.ellipse(bx, 0, L * 0.045, D * 0.62, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (b.pattern === 'spots') {
      ctx.globalAlpha = 0.75;
      const spots = [[-0.32, -0.1], [-0.16, 0.14], [-0.02, -0.2], [0.12, 0.05], [0.24, -0.12], [-0.24, 0.26], [0.05, 0.3]];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(sx * L, sy * D, D * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (b.pattern === 'stripe') {
      ctx.globalAlpha = 0.8;
      ctx.fillRect(-L / 2, -D * 0.10, L, D * 0.20);
    } else if (b.pattern === 'scales') {
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(1, D * 0.03);
      for (let row = -2; row <= 2; row++) {
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          ctx.arc(-L * 0.36 + i * L * 0.13 + (row % 2) * L * 0.06, row * D * 0.2, D * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    } else if (b.pattern === 'plates') {
      ctx.globalAlpha = 0.8;
      for (let i = 0; i < 6; i++) {
        const px = -L * 0.36 + i * L * 0.15;
        ctx.beginPath();
        ctx.moveTo(px, -D * 0.34);
        ctx.lineTo(px + L * 0.05, -D * 0.52);
        ctx.lineTo(px + L * 0.10, -D * 0.34);
        ctx.closePath();
        ctx.fill();
      }
    } else if (b.pattern === 'patches') {
      const patches = b.plan === 'koi'
        ? [[-0.34, -0.16, 0.13], [-0.18, 0.20, 0.15], [-0.02, -0.24, 0.17], [0.10, 0.18, 0.13],
           [0.24, -0.14, 0.15], [0.38, 0.10, 0.10], [-0.26, 0.34, 0.09], [0.30, 0.32, 0.08]]
        : [[-0.28, -0.12, 0.16], [0.02, 0.16, 0.20], [0.26, -0.18, 0.13]];
      patches.forEach(([px, py, pr], i) => {
        ctx.globalAlpha = b.plan === 'koi' ? 0.82 : 0.65;
        ctx.fillStyle = b.plan === 'koi' && i % 2 ? c.back : c.mark;
        ctx.beginPath();
        ctx.ellipse(px * L, py * D, pr * L, pr * D * 1.35, 0.4 + i * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse((px + pr * 0.55) * L, (py + pr * 0.4) * D, pr * L * 0.55, pr * D * 0.8, -0.3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  // --- dorsal fin ---
  ctx.fillStyle = body || c.fin;
  ctx.beginPath();
  if (b.dorsal === 'spiny') {
    const baseY = -D * 0.42;
    ctx.moveTo(-L * 0.28, baseY);
    for (let i = 0; i < 6; i++) {
      const px = -L * 0.28 + i * L * 0.11;
      ctx.lineTo(px + L * 0.04, baseY - D * (0.34 - i * 0.03));
      ctx.lineTo(px + L * 0.09, baseY - D * 0.05);
    }
    ctx.lineTo(L * 0.30, baseY + D * 0.06);
  } else if (b.dorsal === 'sail') {
    ctx.moveTo(-L * 0.30, -D * 0.40);
    ctx.bezierCurveTo(-L * 0.05, -D * 1.05, L * 0.22, -D * 0.95, L * 0.34, -D * 0.38);
    ctx.quadraticCurveTo(0, -D * 0.30, -L * 0.30, -D * 0.40);
  } else if (b.dorsal === 'back') {
    ctx.moveTo(-L * 0.42, -D * 0.30);
    ctx.quadraticCurveTo(-L * 0.30, -D * 0.78, -L * 0.16, -D * 0.38);
    ctx.quadraticCurveTo(-L * 0.30, -D * 0.26, -L * 0.42, -D * 0.30);
  } else if (b.dorsal === 'ribbon') {
    ctx.moveTo(-L * 0.46, -D * 0.18);
    ctx.quadraticCurveTo(0, -D * 0.55, L * 0.34, -D * 0.20);
    ctx.quadraticCurveTo(0, -D * 0.30, -L * 0.46, -D * 0.18);
  } else { // low / round
    ctx.moveTo(-L * 0.24, -D * 0.44);
    ctx.quadraticCurveTo(0, -D * 0.78, L * 0.26, -D * 0.40);
    ctx.quadraticCurveTo(0, -D * 0.34, -L * 0.24, -D * 0.44);
  }
  ctx.closePath();
  ctx.fill();

  // --- pectoral fin ---
  if (b.plan === 'koi') {
    // long flowing koi pectorals, translucent like the tail
    ctx.globalAlpha = alpha * 0.75;
    ctx.beginPath();
    ctx.moveTo(L * 0.22, D * 0.16);
    ctx.bezierCurveTo(L * 0.10, D * 0.72, -L * 0.10, D * 0.95, -L * 0.20, D * 0.88);
    ctx.bezierCurveTo(-L * 0.06, D * 0.55, L * 0.06, D * 0.30, L * 0.22, D * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = alpha;
  } else {
    ctx.beginPath();
    ctx.moveTo(L * 0.18, D * 0.14);
    ctx.quadraticCurveTo(L * 0.02, D * 0.55, -L * 0.06, D * 0.52);
    ctx.quadraticCurveTo(L * 0.04, D * 0.22, L * 0.18, D * 0.14);
    ctx.fill();
  }

  // --- whiskers, gill, eye, mouth ---
  if (b.whiskers && !silhouette) {
    ctx.strokeStyle = c.mark;
    ctx.lineWidth = Math.max(1.2, D * 0.035);
    ctx.beginPath();
    if (b.plan === 'koi') {
      // short barbels at the corners of the blunt mouth
      ctx.moveTo(L * 0.50, D * 0.08);
      ctx.quadraticCurveTo(L * 0.60, D * 0.14, L * 0.62, D * 0.26);
      ctx.moveTo(L * 0.49, D * 0.14);
      ctx.quadraticCurveTo(L * 0.57, D * 0.24, L * 0.57, D * 0.36);
    } else {
      ctx.moveTo(L * 0.44, D * 0.10);
      ctx.quadraticCurveTo(L * 0.62, D * 0.16, L * 0.70, D * 0.34);
      ctx.moveTo(L * 0.44, D * 0.16);
      ctx.quadraticCurveTo(L * 0.58, D * 0.30, L * 0.62, D * 0.48);
    }
    ctx.stroke();
  }
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(20,30,40,0.35)';
    ctx.lineWidth = Math.max(1, D * 0.03);
    ctx.beginPath();
    ctx.arc(L * 0.26, 0, D * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10151d';
    ctx.beginPath();
    ctx.arc(L * 0.36, -D * 0.12, Math.max(2, D * 0.075), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(L * 0.36 + D * 0.03, -D * 0.16, Math.max(1, D * 0.03), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.55)';
    ctx.beginPath();
    ctx.arc(L * 0.47, D * 0.10, D * 0.10, 0.4, 2.4);
    ctx.stroke();
  }
  ctx.restore();
}
