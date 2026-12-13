// The day cycle and the weather. Dawn, noon, dusk and night each paint the
// sky differently and wake different fish; rain and fog change both the mood
// and the bite. Palettes are interpolated so the light drifts, never jumps.

import { DAY, lerp } from './config.js';

export const PHASE_LABEL = { dawn: 'Dawn', noon: 'Midday', dusk: 'Dusk', night: 'Night' };
export const WEATHER_LABEL = { clear: 'Clear', rain: 'Rain', fog: 'Fog' };

const SKY = {
  dawn:  { top: '#3a4a7d', mid: '#c96f4a', low: '#f7c873', sun: '#ffd9a0', sunY: 0.78, stars: 0.15, light: 0.75 },
  noon:  { top: '#3f8fd2', mid: '#8fd0f2', low: '#dff4ff', sun: '#fff6d8', sunY: 0.16, stars: 0, light: 1 },
  dusk:  { top: '#2e2a5e', mid: '#a13d63', low: '#ff9e5e', sun: '#ffb37a', sunY: 0.82, stars: 0.35, light: 0.62 },
  night: { top: '#060b1e', mid: '#10203e', low: '#1d3557', sun: '#e8eef7', sunY: 0.22, stars: 1, light: 0.34 },
};

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixHex(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}

/** Blended sky palette for a continuous phase position (0=dawn .. 3=night, wraps). */
export function skyPalette(phaseFloat) {
  const i = Math.floor(phaseFloat) % 4;
  const j = (i + 1) % 4;
  const t = phaseFloat - Math.floor(phaseFloat);
  const a = SKY[DAY.phases[i]], b = SKY[DAY.phases[j]];
  return {
    top: mixHex(a.top, b.top, t), mid: mixHex(a.mid, b.mid, t), low: mixHex(a.low, b.low, t),
    sun: mixHex(a.sun, b.sun, t), sunY: lerp(a.sunY, b.sunY, t),
    stars: lerp(a.stars, b.stars, t), light: lerp(a.light, b.light, t),
    isNight: DAY.phases[i] === 'night' || (DAY.phases[j] === 'night' && t > 0.5),
  };
}

/** Advance the clock; returns true when a new day begins (orders refresh then). */
export function advanceClock(state, dt) {
  state.phaseFloat += dt / DAY.secondsPerPhase;
  let newDay = false;
  if (state.phaseFloat >= 4) {
    state.phaseFloat -= 4;
    state.day += 1;
    newDay = true;
  }
  state.phase = DAY.phases[Math.floor(state.phaseFloat) % 4];
  return newDay;
}

/** Roll weather for a new day: mostly clear, rain wakes the storm bass. */
export function rollWeather(rand) {
  const r = rand();
  return r < 0.58 ? 'clear' : r < 0.82 ? 'rain' : 'fog';
}

/** Bite-rate multiplier: rain and fog stir fish up; noon glare slows them. */
export function biteRateFactor(phase, weather) {
  let f = phase === 'dawn' || phase === 'dusk' ? 1.35 : phase === 'night' ? 1.1 : 0.8;
  if (weather === 'rain') f *= 1.3;
  if (weather === 'fog') f *= 1.15;
  return f;
}
