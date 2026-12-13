// Interface that stays off the water: a slim top bar (creel count, coins, spot,
// hour, weather), a day-worth ledger card in the top-right, the tension meter
// during a fight, and full panels for the catch card, tackle shop, logbook
// and help. Big type throughout — it must read at contact-sheet size.

import { STAGE, RARITY, clamp } from './config.js';
import { PHASE_LABEL, WEATHER_LABEL } from './day-cycle-weather.js';
import { SPOTS, spotById } from './fishing-spots.js';
import { GEAR, GEAR_KEYS, nextTier } from './tackle-shop.js';
import { creelCount, creelValue, dayWorthLine, heaviestLine, logbookRows, xpForNextLevel } from './creel-logbook.js';
import { SPECIES } from './species-catalog.js';
import { drawFish } from './render-fish-species.js';
import { tensionFraction, staminaFraction } from './fight-tension.js';
import { hookWindowLeft } from './bite-and-hook.js';

const INK = '#f2f7fc';
const PANEL = 'rgba(10,22,36,0.88)';
const EDGE = 'rgba(168,216,255,0.35)';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function coinDot(ctx, x, y, r = 10) {
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#8a6408';
  ctx.font = `900 ${r * 1.25}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('c', x, y + r * 0.45);
}

/** Top bar + day-worth ledger. The counted catch and the day's worth, always visible. */
export function drawHud(ctx, state) {
  panel(ctx, 14, 12, 700, 58, 14);
  text(ctx, 'DUSKWATER', 32, 50, 27, '#ffd98a', 'left', 900);
  // creel counter — the counted catch
  ctx.fillStyle = '#37505e';
  ctx.beginPath();
  ctx.moveTo(232, 28);
  ctx.lineTo(268, 28);
  ctx.lineTo(262, 58);
  ctx.lineTo(238, 58);
  ctx.closePath();
  ctx.fill();
  text(ctx, `${creelCount(state)} in creel`, 278, 50, 24);
  text(ctx, `(${creelValue(state)}c)`, 278 + ctx.measureText(`${creelCount(state)} in creel `).width, 50, 20, '#9fd8a8');
  coinDot(ctx, 512, 41, 11);
  text(ctx, `${state.coins}`, 530, 50, 25, '#ffd166');
  text(ctx, `Lv ${state.level}`, 618, 50, 22, '#a8d8ff');

  // day-worth ledger, top-right
  panel(ctx, STAGE.width - 392, 12, 378, 104, 14);
  text(ctx, dayWorthLine(state), STAGE.width - 372, 46, 23, '#ffd98a');
  const spot = spotById(state.spotId);
  text(ctx, `${spot.name} · ${PHASE_LABEL[state.phase]} · ${WEATHER_LABEL[state.weather]}`, STAGE.width - 372, 76, 21, '#cfe6f7');
  const order = state.orders.find((o) => !o.done) || state.orders[0];
  if (order) {
    const s = SPECIES.find((sp) => sp.id === order.speciesId);
    text(ctx, `Order: ${order.have}/${order.need} ${s.name} (+${order.bonus}c)`, STAGE.width - 372, 102, 18, order.done ? '#7fe0a8' : '#9fb6c9');
  }

  // spot signs, bottom-left over the dock shadow — click or keys 1-4
  SPOTS.forEach((s, i) => {
    const x = 16 + i * 196, y = STAGE.height - 52;
    const active = s.id === state.spotId;
    ctx.fillStyle = active ? 'rgba(255,209,102,0.92)' : 'rgba(10,22,36,0.78)';
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, 186, 40, 10);
    ctx.fill();
    ctx.stroke();
    text(ctx, `${s.key} ${s.name}`, x + 93, y + 27, 19, active ? '#3a2a08' : INK, 'center', 800);
    state.buttons.push({ x, y, w: 186, h: 40, action: `spot:${s.id}` });
  });

  // menu buttons, bottom-right
  const menus = [['S Shop', 'shop'], ['L Logbook', 'log'], ['H Help', 'help']];
  menus.forEach(([label, action], i) => {
    const x = STAGE.width - 16 - (3 - i) * 150, y = STAGE.height - 52;
    ctx.fillStyle = state.panel === action ? 'rgba(255,209,102,0.92)' : 'rgba(10,22,36,0.78)';
    ctx.strokeStyle = EDGE;
    ctx.beginPath();
    ctx.roundRect(x, y, 140, 40, 10);
    ctx.fill();
    ctx.stroke();
    text(ctx, label, x + 70, y + 27, 19, state.panel === action ? '#3a2a08' : INK, 'center', 800);
    state.buttons.push({ x, y, w: 140, h: 40, action: `panel:${action}` });
  });
}

/** Context hint line under the top bar: what to do right now. */
export function drawHint(ctx, state) {
  const hints = {
    idle: 'Hold SPACE or mouse to charge your cast — farther is deeper',
    charge: 'Release to cast!',
    swing: '', flight: '',
    wait: 'Watch the bobber… nibbles are not the bite',
    bite: 'NOW! Press SPACE to set the hook!',
    fight: state.fight?.fishState === 'run' ? 'It runs — LET GO or the line snaps!' : 'It tires — HOLD to reel!',
    caught: 'Press SPACE to keep fishing',
  };
  const hint = state.panel ? '' : hints[state.mode];
  if (!hint) return;
  ctx.font = '800 25px system-ui, sans-serif';
  const w = ctx.measureText(hint).width + 44;
  panel(ctx, (STAGE.width - w) / 2, 84, w, 44, 12);
  text(ctx, hint, STAGE.width / 2, 114, 25, state.mode === 'bite' ? '#ffd166' : INK, 'center', 800);
}

/** The bite badge: a big "!" with a shrinking ring showing the hook window. */
export function drawBiteBadge(ctx, state, t) {
  const x = state.bobber.x, y = state.bobber.y - 86 + Math.sin(t * 14) * 4;
  const left = hookWindowLeft(state);
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, 40, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
  ctx.stroke();
  text(ctx, '!', x, y + 22, 56, '#ffffff', 'center', 900);
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(10,20,32,0.85)';
  ctx.strokeText('BITE!', x, y - 54);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('BITE!', x, y - 54);
}

/** Tension, stamina and line-wear meters during the fight, offset right so
 *  the rod tip and the whole line to the fish's mouth stay visible. */
export function drawFightMeters(ctx, state) {
  const f = state.fight;
  const x = 504, y = 130, w = 434;
  panel(ctx, x - 18, y - 12, w + 36, 104, 14);
  text(ctx, 'LINE TENSION', x, y + 14, 18, '#9fb6c9');
  text(ctx, f.fishState === 'run' ? 'FISH RUNNING — LET GO!' : 'FISH TIRED — REEL!', x + w, y + 14, 19,
    f.fishState === 'run' ? '#ff8a7a' : '#7fe0a8', 'right', 900);
  // tension bar with green/amber/red zones; past the green the line frays
  const frac = clamp(tensionFraction(state), 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y + 24, w, 20, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57d977');
  grad.addColorStop(0.62, '#ffd166');
  grad.addColorStop(0.85, '#ff8a5c');
  grad.addColorStop(1, '#e23b3b');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y + 24, Math.max(10, w * frac), 20, 8); ctx.fill();
  if (frac > 0.85) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y + 24, w, 20, 8); ctx.stroke();
  }
  text(ctx, 'FISH STAMINA', x, y + 64, 16, '#9fb6c9');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 138, y + 52, w - 138, 13, 6); ctx.fill();
  ctx.fillStyle = '#6fc3ff';
  ctx.beginPath(); ctx.roundRect(x + 138, y + 52, Math.max(8, (w - 138) * staminaFraction(state)), 13, 6); ctx.fill();
  text(ctx, 'LINE WEAR', x, y + 86, 16, f.wear > 0.55 ? '#ff8a7a' : '#9fb6c9');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 138, y + 76, w - 138, 10, 5); ctx.fill();
  ctx.fillStyle = f.wear > 0.55 ? '#e23b3b' : '#ffb37a';
  ctx.beginPath(); ctx.roundRect(x + 138, y + 76, Math.max(6, (w - 138) * clamp(f.wear, 0, 1)), 10, 5); ctx.fill();
}

/** The catch card: species portrait, weight, length, value, rarity, and a
 *  logbook strip proving the collection grew — the trophy moment. */
export function drawCatchCard(ctx, state, t) {
  const { fish, facts } = state.caught;
  const s = fish.species;
  const w = 660, h = 448, x = (STAGE.width - w) / 2, y = 126;
  const pop = clamp(state.caught.t / 0.28, 0, 1);
  ctx.save();
  ctx.translate(STAGE.width / 2, y + h / 2);
  ctx.scale(0.86 + pop * 0.14, 0.86 + pop * 0.14);
  ctx.translate(-STAGE.width / 2, -(y + h / 2));
  panel(ctx, x, y, w, h, 22);
  ctx.strokeStyle = RARITY[s.rarity].color;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.stroke();
  text(ctx, facts.firstOfSpecies ? 'NEW SPECIES!' : 'CAUGHT!', STAGE.width / 2, y + 50, 34, '#ffd98a', 'center', 900);
  // portrait water
  const wg = ctx.createLinearGradient(0, y + 66, 0, y + 216);
  wg.addColorStop(0, '#2a7d96');
  wg.addColorStop(1, '#123c50');
  ctx.fillStyle = wg;
  ctx.beginPath(); ctx.roundRect(x + 36, y + 66, w - 72, 150, 16); ctx.fill();
  drawFish(ctx, s, STAGE.width / 2, y + 141, Math.min(300, 140 + fish.kg * 24), { swim: t * 5 });
  text(ctx, s.name, STAGE.width / 2, y + 258, 40, INK, 'center', 900);
  text(ctx, `${fish.kg.toFixed(2)} kg · ${fish.lengthCm} cm · ${fish.coins} coins`, STAGE.width / 2, y + 296, 27, '#ffd166', 'center', 800);
  const badges = [RARITY[s.rarity].label];
  if (facts.isRecord) badges.push('NEW RECORD');
  badges.push(`+${facts.xpGain} XP`);
  text(ctx, badges.join('   ·   '), STAGE.width / 2, y + 328, 22, RARITY[s.rarity].color, 'center', 800);
  // logbook strip: the counted collection, silhouettes and all
  const discovered = SPECIES.filter((sp) => state.log.caught[sp.id]).length;
  const stripY = y + 344;
  ctx.fillStyle = 'rgba(255,209,102,0.14)';
  ctx.strokeStyle = 'rgba(255,209,102,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x + 36, stripY, w - 72, 84, 14); ctx.fill(); ctx.stroke();
  text(ctx, `LOGBOOK ${discovered}/${SPECIES.length} SPECIES`, x + 58, stripY + 36, 27, '#ffd98a', 'left', 900);
  text(ctx, facts.firstOfSpecies ? '★ NEW ENTRY' : 'ENTRY LOGGED', x + w - 58, stripY + 36, 24,
    facts.firstOfSpecies ? '#7fe0a8' : '#9fb6c9', 'right', 900);
  SPECIES.forEach((sp, i) => {
    const known = Boolean(state.log.caught[sp.id]);
    drawFish(ctx, sp, x + 72 + i * 32.5, stripY + 64, 25, {
      swim: t * 3 + i, silhouette: !known, alpha: known ? 1 : 0.65,
    });
  });
  ctx.restore();
}

/** Tackle shop panel: sell the creel, buy gear that changes the cast.
 *  Kept to the right so the angler, the water and the weather stay in frame. */
export function drawShopPanel(ctx, state) {
  const w = 700, h = 452, x = 452, y = 118;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'TACKLE SHOP', x + 36, y + 52, 35, '#ffd98a', 'left', 900);
  coinDot(ctx, x + w - 196, y + 40, 13);
  text(ctx, `${state.coins} coins`, x + w - 174, y + 50, 27, '#ffd166');
  // sell row
  const sellY = y + 72;
  ctx.fillStyle = creelCount(state) ? 'rgba(87,217,119,0.20)' : 'rgba(255,255,255,0.06)';
  ctx.strokeStyle = EDGE;
  ctx.beginPath(); ctx.roundRect(x + 32, sellY, w - 64, 58, 14); ctx.fill(); ctx.stroke();
  text(ctx, `Sell creel: ${creelCount(state)} fish`, x + 54, sellY + 39, 27);
  text(ctx, `+${creelValue(state)} coins  [V]`, x + w - 54, sellY + 39, 27, '#7fe0a8', 'right', 900);
  state.buttons.push({ x: x + 32, y: sellY, w: w - 64, h: 58, action: 'sell' });
  // gear rows
  GEAR_KEYS.forEach((key, i) => {
    const rowY = sellY + 74 + i * 94;
    const gear = GEAR[key];
    const tier = state.gear[key];
    const next = nextTier(state, key);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(x + 32, rowY, w - 64, 84, 14); ctx.fill();
    text(ctx, `${gear.label}: ${gear.tiers[tier].name}`, x + 54, rowY + 36, 25);
    // tier pips
    for (let p = 0; p < 4; p++) {
      ctx.fillStyle = p <= tier ? '#ffd166' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(x + 58 + p * 26, rowY + 62, 8, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, gear.tiers[tier].effect, x + 178, rowY + 70, 19, '#9fb6c9');
    if (next) {
      const afford = state.coins >= next.price;
      ctx.fillStyle = afford ? 'rgba(255,209,102,0.92)' : 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.roundRect(x + w - 280, rowY + 10, 232, 64, 12); ctx.fill();
      text(ctx, `${next.name}`, x + w - 164, rowY + 38, 23, afford ? '#3a2a08' : '#9fb6c9', 'center', 900);
      text(ctx, `${next.price} coins  [${'RLU'[i]}]`, x + w - 164, rowY + 64, 21, afford ? '#3a2a08' : '#9fb6c9', 'center', 900);
      state.buttons.push({ x: x + w - 280, y: rowY + 10, w: 232, h: 64, action: `buy:${key}` });
    } else {
      text(ctx, 'BEST IN CLASS', x + w - 164, rowY + 52, 22, '#7fe0a8', 'center', 900);
    }
  });
  text(ctx, 'ROD farther · LINE stronger · LURE rarer', x + w / 2, y + h - 20, 22, '#ffd98a', 'center', 900);
}

/** Logbook panel: the collection, records, orders and what the day was worth. */
export function drawLogbookPanel(ctx, state, t) {
  const w = 980, h = 540, x = (STAGE.width - w) / 2, y = 84;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'LOGBOOK', x + 40, y + 54, 36, '#ffd98a', 'left', 900);
  text(ctx, dayWorthLine(state), x + w - 40, y + 54, 24, '#ffd166', 'right', 800);
  text(ctx, `${state.log.totalCaught} fish lifetime · ${heaviestLine(state)}`, x + 40, y + 88, 20, '#cfe6f7');
  const rows = logbookRows(state, SPECIES);
  const cols = 3, cellW = (w - 72) / cols, cellH = 62;
  rows.forEach((row, i) => {
    const cx = x + 36 + (i % cols) * cellW;
    const cy = y + 100 + Math.floor(i / cols) * cellH;
    ctx.fillStyle = row.discovered ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    ctx.beginPath(); ctx.roundRect(cx + 4, cy, cellW - 8, cellH - 7, 12); ctx.fill();
    drawFish(ctx, row.species, cx + 62, cy + 27, 62, {
      swim: t * 3 + i, silhouette: !row.discovered, alpha: row.discovered ? 1 : 0.75,
    });
    if (row.discovered) {
      text(ctx, row.species.name, cx + 128, cy + 27, 18, INK, 'left', 800);
      text(ctx, `×${row.count} · best ${row.bestKg.toFixed(2)} kg`, cx + 128, cy + 49, 16, RARITY[row.species.rarity].color);
    } else {
      text(ctx, '???', cx + 128, cy + 27, 18, '#7d93a8', 'left', 800);
      text(ctx, `${RARITY[row.species.rarity].label} — not yet caught`, cx + 128, cy + 49, 15, '#7d93a8');
    }
  });
  const ordersY = y + 104 + 6 * cellH + 8;
  text(ctx, 'Today\'s orders:', x + 40, ordersY, 20, '#ffd98a', 'left', 800);
  state.orders.forEach((order, i) => {
    const s = SPECIES.find((sp) => sp.id === order.speciesId);
    text(ctx, `${order.done ? '✓' : '·'} ${order.have}/${order.need} ${s.name} +${order.bonus}c`,
      x + 216 + i * 252, ordersY, 16, order.done ? '#7fe0a8' : '#cfe6f7');
  });
  // XP bar
  const xpFrac = clamp(state.xp / xpForNextLevel(state.level), 0, 1);
  text(ctx, `Angler Lv ${state.level}`, x + 40, y + h - 20, 18, '#a8d8ff');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 170, y + h - 34, 320, 13, 6); ctx.fill();
  ctx.fillStyle = '#6fc3ff';
  ctx.beginPath(); ctx.roundRect(x + 170, y + h - 34, Math.max(8, 320 * xpFrac), 13, 6); ctx.fill();
}

export function drawHelpPanel(ctx, state) {
  const w = 780, h = 520, x = (STAGE.width - w) / 2, y = 92;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'HOW TO FISH DUSKWATER', STAGE.width / 2, y + 56, 34, '#ffd98a', 'center', 900);
  const lines = [
    ['CAST', 'Hold SPACE / mouse to charge, release to throw. Farther = deeper = heavier fish.'],
    ['BITE', 'Nibbles dip the bobber. The real bite drags it under with a red ! — press SPACE fast.'],
    ['FIGHT', 'Hold to reel when it tires, LET GO when it runs. Riding the red frays weak line.'],
    ['SPOTS', 'Keys 1–4: Willow Dock, River Mouth, Reef Rocks, Deep Hollow. Different fish live in each.'],
    ['TIME', 'Dawn, midday, dusk, night — and rain or fog. Species feed at their own hours.'],
    ['SHOP', 'S opens the shop: sell the creel [V], upgrade rod [R], line [L], lure [U].'],
    ['LOG', 'L opens the logbook: collection, records, daily orders, what the day was worth.'],
    ['MORE', 'P pause · M mute · progress saves automatically between visits.'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 112 + i * 50;
    text(ctx, head, x + 44, ly, 22, '#ffd166', 'left', 900);
    text(ctx, body, x + 150, ly, 20, INK);
  });
  void state;
}

export function drawToast(ctx, state) {
  if (!state.toast || state.toast.t <= 0) return;
  ctx.font = '800 24px system-ui, sans-serif';
  const w = ctx.measureText(state.toast.text).width + 48;
  const x = (STAGE.width - w) / 2, y = STAGE.height - 118;
  ctx.globalAlpha = clamp(state.toast.t, 0, 1);
  panel(ctx, x, y, w, 48, 12);
  text(ctx, state.toast.text, STAGE.width / 2, y + 32, 24, '#ffd98a', 'center', 800);
  ctx.globalAlpha = 1;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,12,22,0.55)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  text(ctx, 'PAUSED', STAGE.width / 2, STAGE.height / 2, 64, INK, 'center', 900);
  text(ctx, 'Press P to keep fishing', STAGE.width / 2, STAGE.height / 2 + 48, 26, '#cfe6f7', 'center');
}
