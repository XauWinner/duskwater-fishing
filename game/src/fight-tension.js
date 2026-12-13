// The fight: a reading game, not a mashing game. The fish alternates runs
// (it surges away, spray flying — reeling now spikes the tension toward a
// snap) and calm spells (it wallows, tired — reel hard and close distance).
// Letting go sheds tension but gives line back. Stamina drains as the fish
// fights; a tired fish runs shorter and rests longer. Land it at the dock.
//
// Balance, in one paragraph: effective strength is capped, so even the
// 22 kg legend fights inside the same physics as a perch, just at the top
// of it. Reel speed, run speed, stamina drain and — crucially — tension
// rise all scale with that strength. On a small fish tension barely moves
// and any line holds; on a big fish reeling through a calm spell drives
// tension up faster than letting go during the run sheds it, so the line
// tier's cap genuinely binds: cotton twine forces you to pause mid-calm
// (and give line back) while moonwire lets you reel the whole window.
// Mashing — holding through runs — spikes tension at 38 + 44*strength per
// second and snaps on anything much bigger than a perch.

import { FIGHT, WATERLINE_Y, ANGLER_X, clamp } from './config.js';
import { tensionCap } from './tackle-shop.js';

/**
 * Effective fighting strength: species strength scaled by size, hard-capped.
 * A trophy of a species fights harder than a small one, but the cap keeps
 * the biggest legend landable by a reader on good line (~15-25 s) instead
 * of mathematically impossible.
 */
export function effectiveStrength(fish) {
  const sizeFactor = 0.78
    + 0.30 * Math.min(1, fish.kg / 7)
    + 0.12 * Math.min(1, fish.kg / 22);
  return clamp(fish.species.strength * sizeFactor, 0.18, FIGHT.strengthCap);
}

export function startFight(state, fish, rand) {
  const strength = effectiveStrength(fish);
  const maxStamina = FIGHT.staminaBase + FIGHT.staminaPerStrength * strength;
  state.fight = {
    fish,
    distance: FIGHT.startDistance,
    tension: FIGHT.startTension,
    stamina: maxStamina,
    maxStamina,
    strength,
    fishState: 'run',
    stateT: 0,
    stateDur: runDuration(strength, 0, rand),
    snapT: 0,
    wear: 0,
    leapT: 0,
    rand,
  };
  state.mode = 'fight';
}

/** How spent the fish is, 0 (fresh) to 1 (done). Everything eases with this. */
const fatigueOf = (f) => clamp(1 - f.stamina / f.maxStamina, 0, 1);

function runDuration(strength, fatigue, rand) {
  return (0.62 + 0.20 * strength + rand() * 0.45) * (1 - 0.38 * fatigue);
}

function calmDuration(strength, fatigue, rand) {
  return (0.95 + 0.12 * strength + rand() * 0.6) * (1 + 0.55 * fatigue);
}

function nextFishState(f) {
  const fatigue = fatigueOf(f);
  if (f.fishState === 'run') {
    f.fishState = 'calm';
    f.stateDur = calmDuration(f.strength, fatigue, f.rand);
  } else {
    f.fishState = 'run';
    f.stateDur = runDuration(f.strength, fatigue, f.rand);
    f.leapT = f.rand() < 0.55 ? 0.0001 : 0; // runs often break the surface
  }
  f.stateT = 0;
}

/**
 * Advance the fight one step. `reeling` is the held button/key.
 * Returns 'landed', 'snapped', 'escaped', or null to keep fighting.
 */
export function stepFight(state, dt, reeling) {
  const f = state.fight;
  const cap = tensionCap(state.gear.line);
  const e = f.strength;
  const fatigue = fatigueOf(f);
  f.stateT += dt;
  if (f.stateT >= f.stateDur) nextFishState(f);
  if (f.leapT > 0) {
    f.leapT += dt / 0.85;
    if (f.leapT >= 1) f.leapT = 0;
  }
  const running = f.fishState === 'run';

  // Rates, all scaled by strength and softened as the fish tires.
  const pullFactor = Math.pow(cap / FIGHT.pullReferenceCap, FIGHT.pullExponent);
  const reelSpeed = Math.min(FIGHT.reelSpeedMax, FIGHT.reelSpeedBase / (0.35 + 0.65 * e))
    * pullFactor * (1 + 0.35 * fatigue);
  const runSpeed = (FIGHT.runSpeedBase + FIGHT.runSpeedPerStrength * e) * (1 - 0.5 * fatigue);
  const tensionRiseCalm = (FIGHT.tensionRiseCalmBase
    + FIGHT.tensionRiseCalmPerStrength * Math.pow(e, 1.65)) * (1 - 0.38 * fatigue);
  const tensionRiseRun = (FIGHT.tensionRiseRunBase
    + FIGHT.tensionRiseRunPerStrength * e) * (1 - 0.3 * fatigue);

  if (reeling) {
    if (running) {
      // Holding against a run: the fish still gains, just slower — and the
      // tension price is what snaps mashers.
      f.distance += (runSpeed * FIGHT.runHoldFactor - reelSpeed * FIGHT.reelRunFactor) * dt;
      f.tension += tensionRiseRun * dt;
    } else {
      f.distance -= reelSpeed * dt;
      f.tension += tensionRiseCalm * dt;
    }
    f.stamina -= (FIGHT.staminaDrainReeling + FIGHT.staminaDrainReelingPerStrength * e) * dt;
  } else {
    f.tension -= FIGHT.tensionFallLetGo * dt;
    if (running) {
      f.distance += runSpeed * dt;
    } else {
      // Not reeling in calm water: the fish takes line back AND recovers.
      // Weak line forces these rests on a big fish, and a rested legend
      // eventually wins the distance back and escapes — the cap binds
      // through the rests it forces, not just through snaps.
      f.distance += (FIGHT.calmDriftBase + FIGHT.calmDriftPerStrengthSq * e * e) * dt;
      f.stamina += (FIGHT.staminaRecoveryRestingBase
        + FIGHT.staminaRecoveryRestingPerStrength * e) * dt;
    }
  }
  if (running) {
    f.stamina -= (FIGHT.staminaDrainRunning + FIGHT.staminaDrainRunningPerStrength * e) * dt;
  }
  f.stamina = clamp(f.stamina, 0, f.maxStamina);
  f.tension = clamp(f.tension, 0, cap + 24);
  f.distance = clamp(f.distance, -0.05, FIGHT.escapeDistance + 0.08);

  if (f.tension >= cap) {
    f.snapT += dt;
    if (f.snapT >= FIGHT.snapGraceSeconds) return 'snapped';
  } else {
    f.snapT = Math.max(0, f.snapT - dt * 2);
  }
  // Line wear: riding a weak line near its cap for a long fight frays it
  // through, even if you never quite pin the meter. Strong line spends the
  // fight at a lower fraction of its cap and lands the fish first.
  const tensionFractionOfCap = f.tension / cap;
  if (tensionFractionOfCap > FIGHT.lineWearAboveFraction) {
    f.wear += (tensionFractionOfCap - FIGHT.lineWearAboveFraction) * FIGHT.lineWearRate * dt;
    if (f.wear >= 1) return 'snapped';
  }
  if (f.distance >= FIGHT.escapeDistance) return 'escaped';
  if (f.distance <= FIGHT.landDistance) return 'landed';
  return null;
}

/** Where the fish is drawn: distance maps bobber-x to dock-x, leaps arc out. */
export function fightFishPosition(state, t) {
  const f = state.fight;
  const farX = state.cast.toX || 900;
  const nearX = ANGLER_X + 190;
  const x = nearX + (farX - nearX) * clamp(f.distance, 0, 1);
  let y = WATERLINE_Y + 34 + Math.sin(t * 2.6) * 7;
  let angle = Math.sin(t * 3.1) * 0.14;
  if (f.leapT > 0) {
    const u = f.leapT;
    y = WATERLINE_Y + 10 - Math.sin(u * Math.PI) * 122;
    angle = -0.85 + u * 1.7; // nose up out of the water, tail down back in
  }
  return { x, y, angle, leaping: f.leapT > 0 };
}

export const tensionFraction = (state) =>
  clamp(state.fight.tension / tensionCap(state.gear.line), 0, 1.12);
export const staminaFraction = (state) =>
  clamp(state.fight.stamina / state.fight.maxStamina, 0, 1);
