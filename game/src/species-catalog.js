// The Duskwater species catalog: seventeen original fish, each with its own body
// plan (length, depth, tail, fins, pattern), its own water (spots + hours it
// feeds), and its own worth. The renderer draws every one from these numbers,
// so no two species ever look like a recolour of another.

export const SPECIES = [
  { id: 'moon-minnow', name: 'Moon Minnow', rarity: 'common', spots: ['willow-dock', 'river-mouth'], hours: ['dawn', 'dusk', 'night'],
    kg: [0.04, 0.22], coinsPerKg: 42, strength: 0.25, body: { len: 0.55, depth: 0.30, tail: 'fork', dorsal: 'low', pattern: 'plain' },
    colors: { back: '#8fb7d9', belly: '#eef6ff', fin: '#cfe6f7', mark: '#ffffff' }, note: 'Silver sliver that flashes at first and last light.' },
  { id: 'ember-perch', name: 'Ember Perch', rarity: 'common', spots: ['willow-dock', 'reef-rocks'], hours: ['dawn', 'noon', 'dusk'],
    kg: [0.2, 0.9], coinsPerKg: 55, strength: 0.4, body: { len: 0.8, depth: 0.52, tail: 'fan', dorsal: 'spiny', pattern: 'bands' },
    colors: { back: '#c75b2a', belly: '#f7c873', fin: '#e07b39', mark: '#5e2b12' }, note: 'Copper bands, always first to inspect a new lure.' },
  { id: 'reed-darter', name: 'Reed Darter', rarity: 'common', spots: ['river-mouth', 'willow-dock'], hours: ['noon', 'dusk'],
    kg: [0.15, 0.7], coinsPerKg: 48, strength: 0.45, body: { len: 1.0, depth: 0.30, tail: 'fork', dorsal: 'low', pattern: 'stripe' },
    colors: { back: '#4d7c4f', belly: '#e8efc8', fin: '#7ba05b', mark: '#243d24' }, note: 'A green arrow that lives inside the reed beds.' },
  { id: 'copper-bream', name: 'Copper Bream', rarity: 'common', spots: ['willow-dock', 'deep-hollow'], hours: ['noon', 'dusk'],
    kg: [0.4, 1.8], coinsPerKg: 46, strength: 0.5, body: { len: 0.85, depth: 0.66, tail: 'fan', dorsal: 'round', pattern: 'plain' },
    colors: { back: '#9a6a3b', belly: '#ecd9ae', fin: '#c08d4e', mark: '#6e4a22' }, note: 'Deep-bodied and patient; pulls like a slow cart.' },
  { id: 'sunspot-trout', name: 'Sunspot Trout', rarity: 'uncommon', spots: ['river-mouth', 'reef-rocks'], hours: ['dawn', 'noon'],
    kg: [0.5, 2.4], coinsPerKg: 78, strength: 0.7, body: { len: 1.05, depth: 0.38, tail: 'square', dorsal: 'low', pattern: 'spots' },
    colors: { back: '#5d7d5a', belly: '#f3e5c3', fin: '#d98e4a', mark: '#b3542e' }, note: 'Rust-red spots; jumps twice before it believes the hook.' },
  { id: 'velvet-catfish', name: 'Velvet Catfish', rarity: 'uncommon', spots: ['deep-hollow', 'river-mouth'], hours: ['dusk', 'night'],
    kg: [0.8, 4.2], coinsPerKg: 64, strength: 0.85, body: { len: 1.15, depth: 0.42, tail: 'round', dorsal: 'low', pattern: 'plain', whiskers: true },
    colors: { back: '#4a4458', belly: '#a79fc0', fin: '#655e7d', mark: '#2c2838' }, note: 'Whiskered night feeder; never hurries, never lets go.' },
  { id: 'glass-pike', name: 'Glass Pike', rarity: 'uncommon', spots: ['reef-rocks', 'deep-hollow'], hours: ['dawn', 'dusk'],
    kg: [0.7, 3.4], coinsPerKg: 86, strength: 0.95, body: { len: 1.45, depth: 0.30, tail: 'fork', dorsal: 'back', pattern: 'spots', snout: 'long' },
    colors: { back: '#7fa8a0', belly: '#e6f2ec', fin: '#a8c8bc', mark: '#3d5c54' }, note: 'Half see-through, all teeth and bad temper.' },
  { id: 'lantern-carp', name: 'Lantern Carp', rarity: 'uncommon', spots: ['willow-dock', 'deep-hollow'], hours: ['night', 'dawn'],
    kg: [0.9, 3.8], coinsPerKg: 72, strength: 0.75, body: { len: 1.0, depth: 0.52, tail: 'fan', dorsal: 'round', pattern: 'scales' },
    colors: { back: '#d9a441', belly: '#ffe9b0', fin: '#f0bc55', mark: '#9a6d1e' }, note: 'Glows faintly after dark, like a dropped lamp.' },
  { id: 'storm-bass', name: 'Storm Bass', rarity: 'rare', spots: ['reef-rocks', 'river-mouth'], hours: ['dawn', 'noon', 'dusk', 'night'], weather: 'rain',
    kg: [1.2, 5.5], coinsPerKg: 118, strength: 1.25, body: { len: 1.1, depth: 0.48, tail: 'square', dorsal: 'spiny', pattern: 'stripe' },
    colors: { back: '#33506b', belly: '#d7e6f2', fin: '#4d7191', mark: '#16283a' }, note: 'Only feeds when rain stipples the surface. Fights angry.' },
  { id: 'pearl-eel', name: 'Pearl Eel', rarity: 'rare', spots: ['deep-hollow', 'reef-rocks'], hours: ['night'],
    kg: [0.6, 2.8], coinsPerKg: 132, strength: 1.1, body: { len: 1.9, depth: 0.20, tail: 'ribbon', dorsal: 'ribbon', pattern: 'plain' },
    colors: { back: '#b9c4d6', belly: '#ffffff', fin: '#dbe4f2', mark: '#8fa0b8' }, note: 'A ribbon of moonlight that ties itself in knots.' },
  { id: 'mossback-sturgeon', name: 'Mossback Sturgeon', rarity: 'rare', spots: ['deep-hollow'], hours: ['dusk', 'night'],
    kg: [3, 11], coinsPerKg: 104, strength: 1.5, body: { len: 1.5, depth: 0.36, tail: 'shark', dorsal: 'back', pattern: 'plates', snout: 'long' },
    colors: { back: '#55604e', belly: '#cfd4bd', fin: '#75816a', mark: '#39412f' }, note: 'Armoured old giant of the hollow. Bring strong line.' },
  { id: 'coral-snapper', name: 'Coral Snapper', rarity: 'rare', spots: ['reef-rocks'], hours: ['noon', 'dusk'],
    kg: [0.8, 3.6], coinsPerKg: 126, strength: 1.15, body: { len: 0.95, depth: 0.58, tail: 'fork', dorsal: 'spiny', pattern: 'bands' },
    colors: { back: '#d94f5c', belly: '#ffd9c9', fin: '#f0786a', mark: '#7e2430' }, note: 'Reef royalty in red; snaps lures clean in half.' },
  { id: 'violet-ram', name: 'Violet Ram', rarity: 'epic', spots: ['river-mouth', 'willow-dock'], hours: ['dawn', 'dusk'],
    kg: [0.5, 2.0], coinsPerKg: 210, strength: 1.3, body: { len: 0.8, depth: 0.62, tail: 'fan', dorsal: 'sail', pattern: 'bands' },
    colors: { back: '#6b4fa1', belly: '#e3d4ff', fin: '#9a76d6', mark: '#3a2760' }, note: 'Raises a violet sail when it charges the lure.' },
  { id: 'gilded-ayum', name: 'Gilded Ayum', rarity: 'epic', spots: ['reef-rocks', 'deep-hollow'], hours: ['noon'],
    kg: [1.0, 4.4], coinsPerKg: 196, strength: 1.45, body: { len: 1.2, depth: 0.40, tail: 'fork', dorsal: 'sail', pattern: 'scales' },
    colors: { back: '#c9971c', belly: '#fff3c4', fin: '#e8b93e', mark: '#7a5a08' }, note: 'Solid noon gold. The market pays before you land it.' },
  { id: 'aurora-koi', name: 'Aurora Koi', rarity: 'epic', spots: ['willow-dock', 'river-mouth'], hours: ['night'],
    kg: [1.4, 5.0], coinsPerKg: 228, strength: 1.35, body: { len: 1.1, depth: 0.46, tail: 'veil', dorsal: 'round', pattern: 'patches', whiskers: true, plan: 'koi' },
    colors: { back: '#3f8f7a', belly: '#f6f0ff', fin: '#7fd6c0', mark: '#c95f8e' }, note: 'Painted in aurora colours; only the night dock sees it.' },
  { id: 'old-man-of-the-hollow', name: 'Old Man of the Hollow', rarity: 'legendary', spots: ['deep-hollow'], hours: ['dusk', 'night'],
    kg: [9, 22], coinsPerKg: 340, strength: 2.1, body: { len: 1.7, depth: 0.44, tail: 'shark', dorsal: 'spiny', pattern: 'plates', snout: 'long', whiskers: true },
    colors: { back: '#2e4038', belly: '#b8c9a8', fin: '#4a6a58', mark: '#d9b45b' }, note: 'The legend under the hollow. One bite a season, they say.' },
  { id: 'dawn-herald', name: 'The Dawn Herald', rarity: 'legendary', spots: ['river-mouth', 'reef-rocks'], hours: ['dawn'],
    kg: [4, 12], coinsPerKg: 390, strength: 1.9, body: { len: 1.35, depth: 0.42, tail: 'veil', dorsal: 'sail', pattern: 'patches' },
    colors: { back: '#e07840', belly: '#fff6e0', fin: '#ffb37a', mark: '#8e3b12' }, note: 'Leaps once at first light, burning orange. Then gone.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

/** Which species can bite here, at this hour, in this weather — spots and times matter. */
export function speciesAvailableAt(spotId, phase, weather) {
  return SPECIES.filter((s) =>
    s.spots.includes(spotId) &&
    s.hours.includes(phase) &&
    (!s.weather || s.weather === weather));
}

/** Roll one fish: rarity-weighted pick, then a weight skewed toward the small end. */
export function rollFish(spotId, phase, weather, lureTier, rand) {
  const pool = speciesAvailableAt(spotId, phase, weather);
  const rarityWeight = { common: 100, uncommon: 46, rare: 17, epic: 5.5, legendary: 1.6 };
  const lureBoost = 1 + lureTier * 0.55; // better lures tempt rarer fish
  let total = 0;
  const weights = pool.map((s) => {
    const w = rarityWeight[s.rarity] * (s.rarity === 'common' ? 1 : lureBoost);
    total += w;
    return w;
  });
  let pick = rand() * total;
  let species = pool[0];
  for (let i = 0; i < pool.length; i++) {
    pick -= weights[i];
    if (pick <= 0) { species = pool[i]; break; }
  }
  const t = Math.pow(rand(), 1.6); // most fish modest, a few are trophies
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const lengthCm = Math.round(14 + Math.cbrt(kg) * 26 * species.body.len);
  const coins = Math.max(2, Math.round(kg * species.coinsPerKg * (0.9 + rand() * 0.25)));
  return { species, kg, lengthCm, coins };
}
