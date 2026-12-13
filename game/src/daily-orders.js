// Daily orders from the village market: three standing requests that refresh
// each dawn. They point you at spots and hours you might otherwise ignore,
// and the bonus coins make a good day worth noticeably more.

import { SPECIES, speciesById } from './species-catalog.js';

/** Three fresh orders for the day, weighted toward fish you can actually reach. */
export function rollDailyOrders(rand, day) {
  const commons = SPECIES.filter((s) => s.rarity === 'common' || s.rarity === 'uncommon');
  const rares = SPECIES.filter((s) => s.rarity === 'rare' || s.rarity === 'epic');
  const pick = (pool) => pool[Math.floor(rand() * pool.length)];
  const a = pick(commons), b = pick(commons), c = pick(rares);
  return [
    { speciesId: a.id, need: 2, have: 0, bonus: 45 + day * 4, done: false },
    { speciesId: b.id, need: 3, have: 0, bonus: 70 + day * 5, done: false },
    { speciesId: c.id, need: 1, have: 0, bonus: 130 + day * 8, done: false },
  ];
}

export function orderLabel(order) {
  const s = speciesById(order.speciesId);
  return `${order.have}/${order.need} ${s.name} — bonus ${order.bonus} coins`;
}

/** Credit a landed fish against the orders; returns completed orders (for fanfare). */
export function creditOrders(state, speciesId) {
  const completed = [];
  for (const order of state.orders) {
    if (order.done || order.speciesId !== speciesId) continue;
    order.have += 1;
    if (order.have >= order.need) {
      order.done = true;
      state.coins += order.bonus;
      state.dayWorth += order.bonus;
      completed.push(order);
    }
  }
  return completed;
}
