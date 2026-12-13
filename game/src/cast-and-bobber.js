// Casting: hold to charge (the rod winds back, a power arc previews the
// landing spot), release to swing, and the bobber flies a painted parabola
// to the water. Where it lands matters — farther casts reach deeper water
// where heavier fish hold, which is exactly what rod upgrades buy.

import { CAST, WATERLINE_Y, ANGLER_X, clamp } from './config.js';
import { castReach } from './tackle-shop.js';

export const CAST_ORIGIN = { x: ANGLER_X + 150, y: WATERLINE_Y - 190 };

/** Landing x for a given charge power at the current rod tier. */
export function landingX(state, power) {
  const reach = castReach(state.gear.rod);
  return CAST_ORIGIN.x + 60 + power * reach;
}

/** How deep the water is at x, 0 (dock shallows) .. 1 (far shelf). */
export function depthAt(x) {
  return clamp((x - 430) / 640, 0, 1);
}

export function beginCharge(state) {
  state.mode = 'charge';
  state.cast.charge = 0;
}

export function stepCharge(state, dt) {
  state.cast.charge = clamp(state.cast.charge + dt / CAST.chargeSeconds, 0, 1);
  // A full charge holds briefly, then the angler's arm tires and it sags.
  if (state.cast.charge >= 1) state.cast.overcharge = (state.cast.overcharge || 0) + dt;
  if (state.cast.overcharge > 0.9) state.cast.charge = Math.max(CAST.minPower, 1 - (state.cast.overcharge - 0.9) * 0.8);
}

export function releaseCast(state) {
  state.mode = 'swing';
  state.cast.swingT = 0;
  state.cast.power = Math.max(CAST.minPower, state.cast.charge);
  state.cast.toX = landingX(state, state.cast.power);
  state.cast.overcharge = 0;
}

/** Advance swing then flight; returns 'landed' on the frame the bobber splashes. */
export function stepCastFlight(state, dt) {
  if (state.mode === 'swing') {
    state.cast.swingT += dt / 0.34;
    if (state.cast.swingT >= 1) {
      state.mode = 'flight';
      state.cast.flightT = 0;
    }
    return null;
  }
  if (state.mode === 'flight') {
    state.cast.flightT += dt / CAST.flightSeconds;
    const t = clamp(state.cast.flightT, 0, 1);
    state.bobber.x = CAST_ORIGIN.x + (state.cast.toX - CAST_ORIGIN.x) * t;
    state.bobber.y = CAST_ORIGIN.y + (WATERLINE_Y - CAST_ORIGIN.y) * t - Math.sin(t * Math.PI) * CAST.arcHeight * (0.45 + state.cast.power * 0.55);
    if (state.cast.flightT >= 1) {
      state.bobber.y = WATERLINE_Y;
      return 'landed';
    }
  }
  return null;
}

/** Dotted preview arc while charging, so power reads before you commit. */
export function drawCastPreview(ctx, state, t) {
  const power = Math.max(CAST.minPower, state.cast.charge);
  const toX = landingX(state, power);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 1; i <= 16; i++) {
    const u = i / 16;
    const x = CAST_ORIGIN.x + (toX - CAST_ORIGIN.x) * u;
    const y = CAST_ORIGIN.y + (WATERLINE_Y - CAST_ORIGIN.y) * u - Math.sin(u * Math.PI) * CAST.arcHeight * (0.45 + power * 0.55);
    ctx.globalAlpha = 0.25 + 0.6 * (i / 16);
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Landing ring, pulsing; deeper water shows a darker, richer ring.
  const depth = depthAt(toX);
  ctx.strokeStyle = depth > 0.66 ? '#ffd166' : depth > 0.33 ? '#a8e6ff' : 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(toX, WATERLINE_Y + 5, 26 + Math.sin(t * 5) * 4, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
}
