// The tackle shop: three gear lines, four tiers each. Gear is not decoration —
// the rod throws farther (deeper water, bigger fish), the line raises the
// tension you can hold before it parts, and the lure tempts rarer species
// and shortens the wait for a bite. Sell the creel here to fund it all.

export const GEAR = {
  rod: {
    label: 'Rod', verb: 'cast reach',
    tiers: [
      { name: 'Willow Switch', price: 0, effect: 'Reach 300' },
      { name: 'Bamboo Caster', price: 120, effect: 'Reach 430 — deeper' },
      { name: 'Carbon Longcast', price: 340, effect: 'Reach 560 — far shelf' },
      { name: 'Duskwater Master', price: 820, effect: 'Reach 690 — anywhere' },
    ],
  },
  line: {
    label: 'Line', verb: 'tension cap',
    tiers: [
      { name: 'Cotton Twine', price: 0, effect: 'Cap 100 — frays on big fish' },
      { name: 'Braided Silk', price: 100, effect: 'Cap 122 — steadier pull' },
      { name: 'Steel Leader', price: 300, effect: 'Cap 148 — strong pull' },
      { name: 'Moonwire', price: 720, effect: 'Cap 180 — legends fear it' },
    ],
  },
  lure: {
    label: 'Lure', verb: 'bite & rarity',
    tiers: [
      { name: 'Bread Crust', price: 0, effect: 'Honest, ordinary bait' },
      { name: 'Copper Spinner', price: 90, effect: 'Faster bites, rarer fish' },
      { name: 'Glass Minnow', price: 260, effect: 'Much faster, much rarer' },
      { name: 'Aurora Fly', price: 640, effect: 'Legends come to look' },
    ],
  },
};

export const GEAR_KEYS = ['rod', 'line', 'lure'];

/** Tension the line can hold at this tier before the snap grace starts. */
export function tensionCap(lineTier) {
  return [100, 122, 148, 180][lineTier];
}

/** Cast reach in pixels at full power for this rod tier. */
export function castReach(rodTier) {
  return 300 + rodTier * 130;
}

/** Next tier for sale, or null when maxed. */
export function nextTier(state, key) {
  const tier = state.gear[key];
  return tier >= 3 ? null : { tier: tier + 1, ...GEAR[key].tiers[tier + 1] };
}

/** Buy the next tier if affordable. Returns a message for the toast line. */
export function buyGear(state, key) {
  const next = nextTier(state, key);
  if (!next) return `${GEAR[key].label} is already the best on the lake.`;
  if (state.coins < next.price) return `Need ${next.price} coins for the ${next.name} — sell your creel first.`;
  state.coins -= next.price;
  state.gear[key] = next.tier;
  return `${next.name} equipped: ${next.effect}.`;
}
