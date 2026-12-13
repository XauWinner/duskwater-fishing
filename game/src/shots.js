// Deterministic screenshot scenes (?shot=cover|catch|shop|bite&seed=N). Each
// scene stages real game state — a real fight, a real catch card, the real
// shop, a real bite — and the normal renderer paints it, so the screenshots
// are honest renders of the game a player gets, repeatable frame for frame.

import { seededRandom } from './config.js';
import { speciesById } from './species-catalog.js';
import { startFight } from './fight-tension.js';
import { landCatch } from './creel-logbook.js';
import { rollDailyOrders } from './daily-orders.js';

/** A mid-game angler: some history in the logbook, fish in the creel, gear bought. */
function stageSeasonedAngler(state, rand) {
  state.coins = 912;
  state.level = 6;
  state.xp = 120;
  state.day = 4;
  state.gear = { rod: 2, line: 2, lure: 2 };
  state.orders = rollDailyOrders(rand, state.day);
  const history = [
    ['ember-perch', 0.62], ['ember-perch', 0.81], ['copper-bream', 1.4], ['moon-minnow', 0.18],
    ['sunspot-trout', 1.9], ['velvet-catfish', 3.1], ['lantern-carp', 2.6], ['glass-pike', 2.2],
    ['coral-snapper', 1.7], ['storm-bass', 3.4], ['reed-darter', 0.5],
  ];
  for (const [id, kg] of history) {
    const species = speciesById(id);
    landCatch(state, { species, kg, lengthCm: 40, coins: Math.round(kg * species.coinsPerKg) });
  }
  // Most of the history was sold on earlier days; seven fish ride in the creel now.
  state.creel = state.creel.slice(-7);
  state.caughtToday = 9;
  state.dayWorth = 1490;
  state.orders[0].have = 1;
}

export function stageShot(name, state, seed) {
  const rand = seededRandom(seed * 7919 + 13);
  state.rand = rand;
  state.shotMode = true;
  stageSeasonedAngler(state, rand);

  if (name === 'catch') {
    // Night at Willow Dock: an Aurora Koi just landed, first of its species.
    state.spotId = 'willow-dock';
    state.phaseFloat = 3.3;
    state.phase = 'night';
    state.weather = 'clear';
    const species = speciesById('aurora-koi');
    const fish = { species, kg: 3.84, lengthCm: 59, coins: 876 }; // lengthCm per rollFish: 14 + cbrt(kg)*26*len
    const facts = landCatch(state, fish);
    state.caught = { fish, facts: { ...facts, firstOfSpecies: true, isRecord: true }, t: 1 };
    state.mode = 'caught';
    state.bobber = { x: 830, y: 438, dip: 0 };
    state.cast.toX = 830;
  } else if (name === 'shop') {
    // Midday rain at Reef Rocks, shop open over the water.
    state.spotId = 'reef-rocks';
    state.phaseFloat = 1.25;
    state.phase = 'noon';
    state.weather = 'rain';
    state.panel = 'shop';
    state.mode = 'idle';
  } else if (name === 'bite') {
    // Dawn at the River Mouth: the bobber dragged under, hook window open.
    state.spotId = 'river-mouth';
    state.phaseFloat = 0.32;
    state.phase = 'dawn';
    state.weather = 'fog';
    state.mode = 'bite';
    state.bite = { t: 0.22 };
    state.bobber = { x: 872, y: 438, dip: 1 };
    state.cast.toX = 872;
    state.wait = { t: 3, biteAt: 3, nibbles: [], fish: { species: speciesById('sunspot-trout'), kg: 2.1, lengthCm: 49, coins: 164 }, nibbleDip: 0 };
  } else {
    // Cover: dusk at Deep Hollow, the Old Man leaping on a singing line.
    state.spotId = 'deep-hollow';
    state.phaseFloat = 2.38;
    state.phase = 'dusk';
    state.weather = 'clear';
    state.cast.toX = 1010;
    state.bobber = { x: 1010, y: 438, dip: 0 };
    const species = speciesById('old-man-of-the-hollow');
    const fish = { species, kg: 14.6, lengthCm: 122, coins: 4964 };
    startFight(state, fish, rand);
    state.fight.distance = 0.52;
    state.fight.tension = 112;          // deep in the red on a Steel Leader (cap 148)
    state.fight.fishState = 'run';
    state.fight.leapT = 0.32;           // rising out of the water, nose up, spray flying
    state.fight.stamina = state.fight.maxStamina * 0.44;
    state.fight.wear = 0.34;            // the steel leader is fraying, not failing
  }
  return state;
}
