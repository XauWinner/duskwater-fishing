// Waiting and the bite: a shadow cruises in, the bobber dips with nibbles
// that are not the bite, then the real take — bobber dragged under, a white
// "!" over the water, and a short honest window to set the hook. Reading
// nibble from bite is the skill; mashing early scares the fish off.

import { BITE, clamp } from './config.js';
import { rollFish } from './species-catalog.js';
import { biteRateFactor } from './day-cycle-weather.js';
import { depthAt } from './cast-and-bobber.js';

/** Arm a wait: choose the fish now (spot, hour, weather, lure, depth all speak). */
export function scheduleWait(state, rand) {
  const depth = depthAt(state.bobber.x);
  let fish = rollFish(state.spotId, state.phase, state.weather, state.gear.lure, rand);
  // Deep casts re-roll once toward weight: the far shelf holds the heavy ones.
  if (depth > 0.55 && rand() < depth) {
    const second = rollFish(state.spotId, state.phase, state.weather, state.gear.lure, rand);
    if (second.kg > fish.kg) fish = second;
  }
  const lureSpeed = 1 + state.gear.lure * 0.38;
  const wait = (BITE.minWaitSeconds + rand() * (BITE.maxWaitSeconds - BITE.minWaitSeconds))
    / (biteRateFactor(state.phase, state.weather) * lureSpeed);
  const nibbleTotal = BITE.nibbleCount[0] + Math.floor(rand() * (BITE.nibbleCount[1] - BITE.nibbleCount[0] + 1));
  const nibbles = [];
  for (let i = 0; i < nibbleTotal; i++) nibbles.push(wait * (0.3 + 0.55 * (i / Math.max(1, nibbleTotal))) + rand() * 0.3);
  state.wait = { t: 0, biteAt: wait, nibbles, fish, nibbleDip: 0 };
  state.mode = 'wait';
  state.bobber.dip = 0;
}

/**
 * Advance the wait. Returns 'nibble' on a false dip, 'bite' when the real
 * take starts. The approaching shadow is positioned by the caller from
 * waitProgress() so the fish visibly closes in.
 */
export function stepWait(state, dt) {
  const w = state.wait;
  w.t += dt;
  w.nibbleDip = Math.max(0, w.nibbleDip - dt * 3.2);
  state.bobber.dip = w.nibbleDip * 0.45;
  let event = null;
  while (w.nibbles.length && w.t >= w.nibbles[0]) {
    w.nibbles.shift();
    w.nibbleDip = 1;
    event = 'nibble';
  }
  if (w.t >= w.biteAt) {
    state.mode = 'bite';
    state.bite = { t: 0 };
    state.bobber.dip = 1;
    return 'bite';
  }
  return event;
}

export const waitProgress = (state) => clamp(state.wait.t / state.wait.biteAt, 0, 1);

/** Advance the hook window; 'missed' when it closes unanswered. */
export function stepBiteWindow(state, dt) {
  state.bite.t += dt;
  state.bobber.dip = 1;
  if (state.bite.t > BITE.hookWindowSeconds) return 'missed';
  return null;
}

/** The hook window as a shrinking ring fraction, for the "!" badge. */
export const hookWindowLeft = (state) => clamp(1 - state.bite.t / BITE.hookWindowSeconds, 0, 1);
