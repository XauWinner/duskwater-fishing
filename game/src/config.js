// Duskwater tuning constants: the stage, the waterline, and every timing the
// cast -> bite -> hook -> fight loop is built from. One place to balance feel.

export const STAGE = { width: 1280, height: 720 };
export const WATERLINE_Y = 438;          // where sky ends and the lake begins
export const DOCK_X = 118;               // left edge of the fishing dock
export const ANGLER_X = 232;             // where the angler stands on the dock
export const ROD_TIP = { x: 318, y: 252 }; // resting rod tip; the line starts here

export const CAST = {
  minPower: 0.18,
  chargeSeconds: 1.15,                   // hold this long for a full-power cast
  baseDistance: 300,                     // pixels of reach at full power, tier-0 rod
  distancePerRodTier: 130,               // each rod upgrade throws this much farther
  flightSeconds: 0.85,
  arcHeight: 210,
};

export const BITE = {
  minWaitSeconds: 1.6,
  maxWaitSeconds: 5.2,
  nibbleCount: [1, 3],                   // false dips before the real bite
  hookWindowSeconds: 0.95,               // press inside this window or it is gone
};

export const FIGHT = {
  startDistance: 1,                      // 1 = at the bobber, 0 = at the dock
  escapeDistance: 1.36,                  // line run out this far and the fish is gone
  landDistance: 0.02,
  startTension: 16,
  // Effective strength is capped (see fight-tension.js): even a 22 kg legend
  // fights at ~2.45, so reel/run/tension rates below stay in a range where
  // reading the fish — not luck — decides the fight.
  strengthCap: 2.45,
  reelSpeedBase: 0.32,                  // calm-water close rate = base / (0.35 + 0.65 * strength)
  reelSpeedMax: 0.32,                   // small fish still take a few calm windows
  pullReferenceCap: 148,                 // reel pull scales with (lineCap / this)^pullExponent:
  pullExponent: 0.75,
                                         // weak line = low drag = you cannot pull as hard
  reelRunFactor: 0.10,                  // reeling against a run barely closes anything
  runSpeedBase: 0.020,                  // distance won back per second while it runs:
  runSpeedPerStrength: 0.055,            //   (base + perStrength * strength), fading as it tires
  runHoldFactor: 0.80,                  // reeling against a run slows the gain, at a tension price
  calmDriftBase: 0.020,                 // a calm fish you are not reeling takes line back:
  calmDriftPerStrengthSq: 0.028,        //   base + perStrengthSq * strength^2 (pausing on a legend costs)
  // Tension rise scales with strength^1.65, so the line tier's cap genuinely
  // binds on big fish: cotton twine forces pauses mid-calm, moonwire does not.
  tensionRiseCalmBase: 5,                // per second reeling in calm water:
  tensionRiseCalmPerStrength: 8,         //   base + perStrength * strength^1.65
  tensionRiseRunBase: 38,                // per second reeling against a run:
  tensionRiseRunPerStrength: 44,         //   base + perStrength * strength (mashing snaps)
  tensionFallLetGo: 34,                  // tension shed per second when you let go
  snapGraceSeconds: 0.5,                 // pinned at the cap this long and the line parts
  lineWearAboveFraction: 0.62,           // tension above this fraction of the cap frays the line:
  lineWearRate: 0.42,                     //   wear += (fraction - above) * rate * dt; at 1 it parts.
                                         // Weak line ridden hard for a long fight wears through;
                                         // strong line finishes the fight before wear matters.
  staminaBase: 50,                       // max stamina = base + perStrength * strength
  staminaPerStrength: 44,
  staminaDrainRunning: 2.2,              // per second while it runs: base + perStrength * strength
  staminaDrainRunningPerStrength: 2.8,
  staminaDrainReeling: 3.6,              // per second while you reel: base + perStrength * strength
  staminaDrainReelingPerStrength: 2.2,
  staminaRecoveryRestingBase: 3,         // calm and not reeled, the fish recovers:
  staminaRecoveryRestingPerStrength: 5,  //   base + perStrength * strength per second.
                                         // Weak line forces rests; a rested legend shakes free.
  tiredBelowFraction: 0.35,              // stamina fraction under this: short runs, long calm
};

export const DAY = {
  secondsPerPhase: 75,                   // dawn -> noon -> dusk -> night, then a new day
  phases: ['dawn', 'noon', 'dusk', 'night'],
};

export const RARITY = {
  common:    { label: 'Common',    color: '#cfd8e3', weight: 100 },
  uncommon:  { label: 'Uncommon',  color: '#7fe0a8', weight: 46 },
  rare:      { label: 'Rare',      color: '#6fc3ff', weight: 17 },
  epic:      { label: 'Epic',      color: '#d39bff', weight: 5.5 },
  legendary: { label: 'Legendary', color: '#ffd166', weight: 1.6 },
};

/** Deterministic seeded random so screenshot scenes and tests repeat exactly. */
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
