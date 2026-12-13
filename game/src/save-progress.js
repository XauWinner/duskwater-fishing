// Carry-over between sessions: coins, gear, level, logbook, creel, the
// day's tally and orders, day count and the spot you left from, in
// localStorage. Guarded everywhere — a browser that refuses storage still
// gets a full game, just a forgetful one. Everything read back is
// validated and clamped: a corrupted or hand-edited save (gear tier 99,
// a spot that does not exist, a heaviest fish of a ghost species) falls
// back to safe values instead of breaking the lake.

import { speciesById } from './species-catalog.js';
import { spotById } from './fishing-spots.js';
import { GEAR_KEYS } from './tackle-shop.js';
import { makeLogbook } from './creel-logbook.js';

const SAVE_KEY = 'duskwater-save-v1';

/** A finite number clamped into range, or the fallback when it is not one. */
function num(value, fallback, lo, hi) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(lo, Math.min(hi, value))
    : fallback;
}
const int = (value, fallback, lo, hi) => Math.floor(num(value, fallback, lo, hi));

export function saveProgress(state) {
  try {
    const data = {
      coins: state.coins, gear: state.gear, level: state.level, xp: state.xp,
      day: state.day, spotId: state.spotId, log: state.log, muted: state.muted,
      creel: state.creel, caughtToday: state.caughtToday,
      dayWorth: state.dayWorth, orders: state.orders,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch { /* storage unavailable: play on */ }
}

/** A logbook rebuilt from untrusted data: known species only, sane numbers. */
function cleanLogbook(raw) {
  const log = makeLogbook();
  if (!raw || typeof raw !== 'object') return log;
  if (raw.caught && typeof raw.caught === 'object') {
    for (const [id, count] of Object.entries(raw.caught)) {
      if (speciesById(id)) log.caught[id] = int(count, 0, 0, 99999);
    }
  }
  if (raw.bestKg && typeof raw.bestKg === 'object') {
    for (const [id, kg] of Object.entries(raw.bestKg)) {
      if (speciesById(id)) log.bestKg[id] = num(kg, 0, 0, 50);
    }
  }
  log.totalCaught = int(raw.totalCaught, 0, 0, 999999);
  log.totalCoinsEarned = int(raw.totalCoinsEarned, 0, 0, 99999999);
  const heaviest = raw.heaviest;
  if (heaviest && speciesById(heaviest.speciesId)
      && typeof heaviest.kg === 'number' && Number.isFinite(heaviest.kg)) {
    log.heaviest = { speciesId: heaviest.speciesId, kg: num(heaviest.kg, 0, 0, 50) };
    if (!log.caught[heaviest.speciesId]) log.caught[heaviest.speciesId] = 1;
  }
  return log;
}

/** Creel entries rebuilt from untrusted data: known species, sane weights. */
function cleanCreel(raw) {
  if (!Array.isArray(raw)) return [];
  const creel = [];
  for (const entry of raw.slice(0, 200)) {
    if (!entry || !speciesById(entry.speciesId)) continue;
    creel.push({
      speciesId: entry.speciesId,
      kg: num(entry.kg, 0.1, 0.01, 50),
      coins: int(entry.coins, 0, 0, 100000),
    });
  }
  return creel;
}

/** Daily orders rebuilt from untrusted data; empty means "roll fresh ones". */
function cleanOrders(raw) {
  if (!Array.isArray(raw)) return [];
  const orders = [];
  for (const order of raw.slice(0, 3)) {
    if (!order || !speciesById(order.speciesId)) continue;
    const need = int(order.need, 1, 1, 9);
    const have = int(order.have, 0, 0, need);
    orders.push({
      speciesId: order.speciesId,
      need,
      have,
      bonus: int(order.bonus, 0, 0, 10000),
      done: Boolean(order.done) || have >= need,
    });
  }
  return orders;
}

export function loadProgress(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return false;
    state.coins = int(data.coins, state.coins, 0, 999999);
    if (data.gear && typeof data.gear === 'object') {
      for (const key of GEAR_KEYS) {
        state.gear[key] = int(data.gear[key], 0, 0, 3);
      }
    }
    state.level = int(data.level, state.level, 1, 99);
    state.xp = int(data.xp, state.xp, 0, 100000);
    state.day = int(data.day, state.day, 1, 9999);
    state.spotId = spotById(data.spotId) ? data.spotId : 'willow-dock';
    state.log = cleanLogbook(data.log);
    state.creel = cleanCreel(data.creel);
    state.caughtToday = int(data.caughtToday, 0, 0, 999);
    state.dayWorth = int(data.dayWorth, 0, 0, 9999999);
    state.orders = cleanOrders(data.orders);
    if (typeof data.muted === 'boolean') state.muted = data.muted;
    return true;
  } catch {
    return false;
  }
}

export function clearProgress() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing to clear */ }
}
