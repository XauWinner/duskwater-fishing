// The creel and the logbook: every landed fish is counted, weighed, valued and
// written down. The creel holds unsold fish; the logbook keeps the lifetime
// record — species discovered, best weight per species, and what each day
// was worth. This is the "catch that is counted" the whole game feeds.

import { speciesById } from './species-catalog.js';

export function makeLogbook() {
  return { caught: {}, bestKg: {}, totalCaught: 0, totalCoinsEarned: 0, heaviest: null };
}

/** Record a landed fish into creel + logbook; returns facts for the catch card. */
export function landCatch(state, fish) {
  const id = fish.species.id;
  const firstOfSpecies = !state.log.caught[id];
  const isRecord = fish.kg > (state.log.bestKg[id] || 0);
  state.creel.push({ speciesId: id, kg: fish.kg, coins: fish.coins });
  state.log.caught[id] = (state.log.caught[id] || 0) + 1;
  if (isRecord) state.log.bestKg[id] = fish.kg;
  state.log.totalCaught += 1;
  if (!state.log.heaviest || fish.kg > state.log.heaviest.kg) {
    state.log.heaviest = { speciesId: id, kg: fish.kg };
  }
  state.caughtToday += 1;
  state.dayWorth += fish.coins;
  const xpGain = Math.round(6 + fish.kg * 4 + (fish.species.rarity === 'common' ? 0 : 10));
  state.xp += xpGain;
  const levelUps = [];
  while (state.xp >= xpForNextLevel(state.level)) {
    state.xp -= xpForNextLevel(state.level);
    state.level += 1;
    levelUps.push(state.level);
  }
  return { firstOfSpecies, isRecord, xpGain, levelUps };
}

export function xpForNextLevel(level) {
  return 60 + (level - 1) * 45;
}

export const creelCount = (state) => state.creel.length;
export const creelValue = (state) => state.creel.reduce((sum, f) => sum + f.coins, 0);

/** Sell every fish in the creel. Returns coins earned (0 when empty). */
export function sellCreel(state) {
  const earned = creelValue(state);
  if (earned === 0) return 0;
  state.coins += earned;
  state.log.totalCoinsEarned += earned;
  state.creel = [];
  return earned;
}

/** One-line summary of the day so far — shown on the HUD and the logbook. */
export function dayWorthLine(state) {
  return `Day ${state.day} · ${state.caughtToday} caught · worth ${state.dayWorth}c`;
}

/** Logbook rows in catalog order, unknowns as silhouettes with a hint. */
export function logbookRows(state, catalog) {
  return catalog.map((species) => ({
    species,
    count: state.log.caught[species.id] || 0,
    bestKg: state.log.bestKg[species.id] || 0,
    discovered: Boolean(state.log.caught[species.id]),
  }));
}

export function heaviestLine(state) {
  if (!state.log.heaviest) return 'No fish yet — the lake is waiting.';
  const s = speciesById(state.log.heaviest.speciesId);
  return `Heaviest ever: ${s.name}, ${state.log.heaviest.kg.toFixed(2)} kg`;
}
