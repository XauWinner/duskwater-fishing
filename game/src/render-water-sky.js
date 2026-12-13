// The painted backdrop: gradient sky with sun or moon, layered hills, the
// skyline that tells you which spot you are standing at (willows, reeds, reef
// rocks, cliffs), and animated water with a light path, drifting wave lines
// and weather. The water owns most of the frame; the interface stays off it.

import { STAGE, WATERLINE_Y, seededRandom } from './config.js';
import { skyPalette } from './day-cycle-weather.js';
import { spotById } from './fishing-spots.js';

const stars = (() => {
  const rand = seededRandom(4242);
  return Array.from({ length: 130 }, () => ({ x: rand() * STAGE.width, y: rand() * WATERLINE_Y * 0.72, r: 0.7 + rand() * 1.6, tw: rand() * 6.28 }));
})();
const rainDrops = (() => {
  const rand = seededRandom(777);
  return Array.from({ length: 150 }, () => ({ x: rand() * (STAGE.width + 200), y: rand() * STAGE.height, v: 620 + rand() * 320 }));
})();

function drawSky(ctx, pal, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATERLINE_Y);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.55, pal.mid);
  g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STAGE.width, WATERLINE_Y + 2);

  if (pal.stars > 0.02) {
    for (const s of stars) {
      ctx.globalAlpha = pal.stars * (0.55 + 0.45 * Math.sin(t * 1.7 + s.tw));
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun by day, moon by night — same disc, different face.
  const sunX = STAGE.width * 0.72;
  const sunY = 40 + pal.sunY * (WATERLINE_Y - 90);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.35, pal.sun);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, pal.isNight ? 30 : 38, 0, Math.PI * 2);
  ctx.fill();
  if (pal.isNight) {
    ctx.fillStyle = 'rgba(160,175,200,0.5)';
    for (const [cx, cy, cr] of [[-10, -6, 6], [9, 8, 4.5], [12, -12, 3.5]]) {
      ctx.beginPath();
      ctx.arc(sunX + cx, sunY + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return { sunX, sunY };
}

function hillLayer(ctx, baseY, amp, color, seed, t) {
  const rand = seededRandom(seed);
  const peaks = Array.from({ length: 9 }, (_, i) => ({
    x: (i / 8) * STAGE.width,
    y: baseY - rand() * amp,
  }));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE_Y + 2);
  ctx.lineTo(0, peaks[0].y);
  for (let i = 1; i < peaks.length; i++) {
    const p = peaks[i], prev = peaks[i - 1];
    ctx.quadraticCurveTo((prev.x + p.x) / 2, Math.min(prev.y, p.y) - amp * 0.35, p.x, p.y);
  }
  ctx.lineTo(STAGE.width, WATERLINE_Y + 2);
  ctx.closePath();
  ctx.fill();
  void t;
}

function drawSkyline(ctx, spot, pal, t) {
  const dark = `rgba(16,28,38,${0.55 + (1 - pal.light) * 0.4})`;
  ctx.fillStyle = dark;
  if (spot.skyline === 'willows') {
    for (const [x, s] of [[70, 1.15], [1120, 1.3], [1230, 0.95]]) {
      ctx.fillRect(x - 5 * s, WATERLINE_Y - 92 * s, 10 * s, 92 * s);
      ctx.beginPath();
      ctx.ellipse(x, WATERLINE_Y - 118 * s, 64 * s, 46 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 13 * s, WATERLINE_Y - 96 * s);
        ctx.quadraticCurveTo(x + i * 15 * s + Math.sin(t * 0.9 + i) * 4, WATERLINE_Y - 48 * s, x + i * 16 * s, WATERLINE_Y - 6);
        ctx.stroke();
      }
    }
  } else if (spot.skyline === 'reeds') {
    for (let i = 0; i < 52; i++) {
      const x = 856 + i * 8.4 + Math.sin(i * 7.3) * 6;
      const h = 52 + ((i * 37) % 74);
      const sway = Math.sin(t * 1.1 + i * 0.7) * 7;
      ctx.strokeStyle = i % 3 ? 'rgba(38,66,44,0.85)' : 'rgba(64,92,52,0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, WATERLINE_Y + 6);
      ctx.quadraticCurveTo(x + sway * 0.5, WATERLINE_Y - h * 0.6, x + sway, WATERLINE_Y - h);
      ctx.stroke();
      if (i % 4 === 0) { // cattail heads on a few
        ctx.fillStyle = 'rgba(92,58,32,0.9)';
        ctx.beginPath();
        ctx.ellipse(x + sway, WATERLINE_Y - h - 8, 3.6, 11, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (spot.skyline === 'rocks') {
    for (const [x, w, h] of [[900, 190, 96], [1060, 150, 130], [1180, 170, 78], [40, 130, 60]]) {
      ctx.beginPath();
      ctx.moveTo(x, WATERLINE_Y + 4);
      ctx.lineTo(x + w * 0.3, WATERLINE_Y - h);
      ctx.lineTo(x + w * 0.62, WATERLINE_Y - h * 0.72);
      ctx.lineTo(x + w, WATERLINE_Y + 4);
      ctx.closePath();
      ctx.fill();
    }
  } else { // cliffs
    ctx.beginPath();
    ctx.moveTo(820, WATERLINE_Y + 4);
    ctx.lineTo(900, WATERLINE_Y - 190);
    ctx.lineTo(1010, WATERLINE_Y - 150);
    ctx.lineTo(1120, WATERLINE_Y - 230);
    ctx.lineTo(1280, WATERLINE_Y - 170);
    ctx.lineTo(1280, WATERLINE_Y + 4);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, spot, pal, t, sunX) {
  const g = ctx.createLinearGradient(0, WATERLINE_Y, 0, STAGE.height);
  g.addColorStop(0, spot.waterTint);
  g.addColorStop(1, spot.deepTint);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATERLINE_Y, STAGE.width, STAGE.height - WATERLINE_Y);

  // Sky sheen on the surface.
  const sheen = ctx.createLinearGradient(0, WATERLINE_Y, 0, WATERLINE_Y + 90);
  sheen.addColorStop(0, pal.low);
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.34 * pal.light + 0.1;
  ctx.fillStyle = sheen;
  ctx.fillRect(0, WATERLINE_Y, STAGE.width, 90);
  ctx.globalAlpha = 1;

  // Light path under the sun/moon: broken shimmering dashes.
  ctx.fillStyle = pal.sun;
  for (let row = 0; row < 15; row++) {
    const y = WATERLINE_Y + 12 + row * 17;
    const spread = 26 + row * 13;
    for (let i = 0; i < 4; i++) {
      const wob = Math.sin(t * 2.1 + row * 1.7 + i * 2.4) * spread * 0.5;
      const w = 16 + ((row * 31 + i * 17) % 34);
      ctx.globalAlpha = Math.max(0, 0.34 - row * 0.018) * (0.5 + pal.light * 0.6);
      ctx.beginPath();
      ctx.ellipse(sunX + wob + (i - 1.5) * spread * 0.55, y, w, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Drifting wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = WATERLINE_Y + 26 + row * 30;
    ctx.beginPath();
    for (let x = 0; x <= STAGE.width; x += 32) {
      const yy = y + Math.sin(x * 0.016 + t * (1.1 + row * 0.13) + row * 2.2) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.globalAlpha = 0.62 - row * 0.04;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Sparkle flecks scattered over the whole surface.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 197 + Math.sin(t * 0.7 + i * 2.9) * 14 + STAGE.width) % STAGE.width;
    const sy = WATERLINE_Y + 14 + ((i * 83) % 248);
    ctx.globalAlpha = 0.10 + 0.16 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.7));
    ctx.beginPath();
    ctx.ellipse(sx, sy, 7 + (i % 5) * 2.4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Weed silhouettes swaying in the depths along the bottom.
  ctx.strokeStyle = 'rgba(6,26,30,0.5)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const wx = 30 + i * 50 + ((i * 41) % 23);
    const wh = 44 + ((i * 67) % 70);
    ctx.beginPath();
    ctx.moveTo(wx, STAGE.height);
    ctx.quadraticCurveTo(wx + Math.sin(t * 0.8 + i * 1.3) * 12, STAGE.height - wh * 0.6,
      wx + Math.sin(t * 0.8 + i * 1.3 + 0.7) * 18, STAGE.height - wh);
    ctx.stroke();
  }

  // Darkening with the light so night water feels deep.
  if (pal.light < 0.95) {
    ctx.fillStyle = `rgba(4,10,24,${(0.95 - pal.light) * 0.55})`;
    ctx.fillRect(0, WATERLINE_Y, STAGE.width, STAGE.height - WATERLINE_Y);
  }
}

function drawWeather(ctx, state, t) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,255,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const d of rainDrops) {
      const y = (d.y + t * d.v) % STAGE.height;
      const x = d.x - y * 0.12;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 15);
    }
    ctx.stroke();
    // Rain rings on the water.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 26; i++) {
      const rx = (i * 173 + Math.floor(t * 2.4) * 61) % STAGE.width;
      const ry = WATERLINE_Y + 18 + ((i * 89) % 230);
      const rr = 3 + ((t * 14 + i * 3) % 9);
      ctx.globalAlpha = 0.5 - rr * 0.045;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rr, rr * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (state.weather === 'fog') {
    for (let i = 0; i < 6; i++) {
      const y = WATERLINE_Y - 66 + i * 34;
      const drift = Math.sin(t * 0.16 + i * 1.9) * 70;
      const g = ctx.createLinearGradient(0, y - 26, 0, y + 26);
      g.addColorStop(0, 'rgba(226,236,244,0)');
      g.addColorStop(0.5, 'rgba(226,236,244,0.30)');
      g.addColorStop(1, 'rgba(226,236,244,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-80 + drift, y - 26, STAGE.width + 160, 52);
    }
  }
}

/** Paint sky, hills, skyline, water and weather for the current state. */
export function drawBackdrop(ctx, state, t) {
  const pal = skyPalette(state.phaseFloat);
  const { sunX } = drawSky(ctx, pal, t);
  hillLayer(ctx, WATERLINE_Y - 60, 120, `rgba(38,58,84,${0.35 + (1 - pal.light) * 0.3})`, 11, t);
  hillLayer(ctx, WATERLINE_Y - 18, 74, `rgba(22,40,52,${0.5 + (1 - pal.light) * 0.35})`, 23, t);
  drawSkyline(ctx, spotById(state.spotId), pal, t);
  drawWater(ctx, spotById(state.spotId), pal, t, sunX);
  drawWeather(ctx, state, t);
  return pal;
}
