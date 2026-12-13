// Duskwater — a fishing day. Cast into painted water at four spots, read the
// bobber, set the hook on the real bite, then fight by tension: reel while
// the fish tires, let go while it runs. Sell the creel, upgrade the tackle,
// fill the logbook, chase the daily orders, and watch dawn turn to night.
//
// This module owns the state and the loop; every system lives in its own file:
// species-catalog, fishing-spots, day-cycle-weather, cast-and-bobber,
// bite-and-hook, fight-tension, creel-logbook, tackle-shop, daily-orders,
// render-water-sky, render-angler-rod, render-fish-species,
// render-hud-panels, particles-splash, sound-synth, input-controls,
// save-progress, and shots (deterministic screenshot scenes).

import { STAGE, WATERLINE_Y, ANGLER_X, clamp } from './config.js';
import { SPECIES, speciesAvailableAt } from './species-catalog.js';
import { SPOTS } from './fishing-spots.js';
import { advanceClock, rollWeather } from './day-cycle-weather.js';
import { beginCharge, stepCharge, releaseCast, stepCastFlight, drawCastPreview } from './cast-and-bobber.js';
import { scheduleWait, stepWait, stepBiteWindow, waitProgress } from './bite-and-hook.js';
import { startFight, stepFight, fightFishPosition, tensionFraction } from './fight-tension.js';
import { makeLogbook, landCatch, sellCreel } from './creel-logbook.js';
import { buyGear } from './tackle-shop.js';
import { rollDailyOrders, creditOrders, orderLabel } from './daily-orders.js';
import { drawBackdrop } from './render-water-sky.js';
import { drawDock, drawAngler, drawLine, drawBobber } from './render-angler-rod.js';
import { drawFish } from './render-fish-species.js';
import {
  drawHud, drawHint, drawBiteBadge, drawFightMeters, drawCatchCard,
  drawShopPanel, drawLogbookPanel, drawHelpPanel, drawToast, drawPaused,
} from './render-hud-panels.js';
import { makeParticles, splash, floatText, stepParticles, drawParticles } from './particles-splash.js';
import {
  unlockAudio, setMuted, playCastWhoosh, playSplash, playNibble, playBitePlip,
  playHookSet, playReelClick, playLineStrain, playLineSnap, playCatchChime,
  playCoinClink, playBuyThunk, playOrderDone, playUiTap,
} from './sound-synth.js';
import { makeInput } from './input-controls.js';
import { saveProgress, loadProgress } from './save-progress.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function freshState() {
  return {
    mode: 'idle', panel: null, paused: false, muted: false, shotMode: false,
    coins: 40, gear: { rod: 0, line: 0, lure: 0 }, level: 1, xp: 0,
    day: 1, phaseFloat: 0.25, phase: 'dawn', weather: 'clear', spotId: 'willow-dock',
    creel: [], log: makeLogbook(), orders: [], caughtToday: 0, dayWorth: 0,
    cast: { charge: 0, power: 0, swingT: 0, flightT: 0, toX: 760, overcharge: 0 },
    bobber: { x: 760, y: WATERLINE_Y, dip: 0 },
    wait: null, bite: null, fight: null, caught: null,
    shadows: [], particles: makeParticles(), buttons: [],
    toast: null, time: 0, rand: Math.random, reelClickT: 0, strainT: 0,
  };
}

const state = freshState();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  stageShot(shotName, state, Number(params.get('seed') || 1));
} else {
  loadProgress(state);
  setMuted(state.muted);
  if (!state.orders.length) state.orders = rollDailyOrders(state.rand, state.day);
  state.weather = rollWeather(state.rand);
}

function toast(text) {
  state.toast = { text, t: 3.2 };
  statusEl.textContent = text;
}

function announce(text) {
  statusEl.textContent = text;
}

/** Ambient fish shadows cruising the shallows — the lake is alive before you cast. */
function stepShadows(dt) {
  const pool = speciesAvailableAt(state.spotId, state.phase, state.weather);
  if (state.shadows.length < 4 && state.rand() < dt * 0.5 && pool.length) {
    const species = pool[Math.floor(state.rand() * pool.length)];
    const fromLeft = state.rand() < 0.5;
    state.shadows.push({
      species, x: fromLeft ? 330 : 1260, y: WATERLINE_Y + 46 + state.rand() * 150,
      vx: (fromLeft ? 1 : -1) * (22 + state.rand() * 30), size: 56 + state.rand() * 60,
    });
  }
  for (const s of state.shadows) s.x += s.vx * dt;
  state.shadows = state.shadows.filter((s) => s.x > 260 && s.x < 1340);
}

function onPress() {
  unlockAudio();
  if (state.paused || state.panel) return;
  if (state.mode === 'idle') beginCharge(state);
  else if (state.mode === 'bite') setHook();
  else if (state.mode === 'caught') dismissCatch();
  else if (state.mode === 'wait') scareFish('Too eager — you yanked at a nibble and scared it off.');
}

function onRelease() {
  if (state.mode === 'charge') {
    releaseCast(state);
    playCastWhoosh();
  }
}

function setHook() {
  const fish = state.wait.fish;
  playHookSet();
  splash(state.particles, state.bobber.x, WATERLINE_Y + 4, 0.9, state.rand);
  startFight(state, fish, state.rand);
  announce(`Hooked a ${fish.species.name}! Reel when it tires, let go when it runs.`);
}

function scareFish(message) {
  state.mode = 'idle';
  state.wait = null;
  toast(message);
}

function dismissCatch() {
  state.mode = 'idle';
  state.caught = null;
  saveProgress(state);
}

function finishFight(result) {
  const fish = state.fight.fish;
  if (result === 'landed') {
    const facts = landCatch(state, fish);
    const completed = creditOrders(state, fish.species.id);
    state.caught = { fish, facts, t: 0 };
    state.mode = 'caught';
    splash(state.particles, ANGLER_X + 196, WATERLINE_Y + 4, 1.15, state.rand);
    floatText(state.particles, ANGLER_X + 230, WATERLINE_Y - 96, `+${fish.coins} coins`);
    playSplash(true);
    playCatchChime(fish.species.rarity !== 'common');
    if (completed.length) {
      playOrderDone();
      toast(`Order complete: ${orderLabel(completed[0])}`);
    }
    if (facts.levelUps.length) toast(`Angler level ${facts.levelUps[facts.levelUps.length - 1]}! The lake respects you now.`);
    announce(`Caught a ${fish.species.name}, ${fish.kg.toFixed(2)} kilograms, worth ${fish.coins} coins.`);
    saveProgress(state);
  } else if (result === 'snapped') {
    playLineSnap();
    toast(`The line snapped! A ${fish.species.name} keeps your lure. Let go during runs — or buy stronger line.`);
    state.mode = 'idle';
  } else {
    toast(`It shook free at the last moment — a ${fish.species.name} escapes.`);
    state.mode = 'idle';
  }
  state.fight = null;
}

function travelToSpot(spotId) {
  if (state.mode !== 'idle' && state.mode !== 'caught') {
    toast('Finish this cast before moving spots.');
    return;
  }
  if (spotId === state.spotId) return;
  state.spotId = spotId;
  state.mode = 'idle';
  state.caught = null;
  state.shadows = [];
  const spot = SPOTS.find((s) => s.id === spotId);
  toast(`${spot.name} — ${spot.blurb}`);
  playUiTap();
  saveProgress(state);
}

function togglePanel(panel) {
  state.panel = state.panel === panel ? null : panel;
  if (state.panel && state.mode === 'charge') {
    state.mode = 'idle'; // a half-drawn cast is put away, not frozen
    state.cast.charge = 0;
  }
  playUiTap();
}

function doSell() {
  if (state.mode !== 'idle' && state.mode !== 'caught') {
    toast('Finish this cast before trading.');
    return;
  }
  const earned = sellCreel(state);
  if (earned > 0) {
    playCoinClink();
    toast(`Sold the creel for ${earned} coins.`);
    saveProgress(state);
  } else {
    toast('The creel is empty — catch something first.');
  }
}

function doBuy(key) {
  if (state.mode !== 'idle' && state.mode !== 'caught') {
    toast('Finish this cast before trading.');
    return;
  }
  const before = state.gear[key];
  const message = buyGear(state, key);
  if (state.gear[key] !== before) {
    playBuyThunk();
    saveProgress(state);
  }
  toast(message);
}

function onKey(key) {
  unlockAudio();
  if (key === 'p') { state.paused = !state.paused; return; }
  if (key === 'm') {
    state.muted = !state.muted;
    setMuted(state.muted);
    toast(state.muted ? 'Sound off.' : 'Sound on.');
    saveProgress(state);
    return;
  }
  if (key === 'escape') { state.panel = null; state.paused = false; return; }
  const spot = SPOTS.find((s) => s.key === key);
  if (spot && !state.panel) { travelToSpot(spot.id); return; }
  if (key === 's') togglePanel('shop');
  else if (key === 'l' && state.panel === 'shop') doBuy('line');
  else if (key === 'l') togglePanel('log');
  else if (key === 'h') togglePanel('help');
  else if (state.panel === 'shop' && key === 'v') doSell();
  else if (state.panel === 'shop' && key === 'r') doBuy('rod');
  else if (state.panel === 'shop' && key === 'u') doBuy('lure');
  else if (key === 'enter' && state.mode === 'caught') dismissCatch();
}

function onPointerDown(x, y) {
  unlockAudio();
  for (const b of state.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.action.startsWith('spot:')) travelToSpot(b.action.slice(5));
      else if (b.action.startsWith('panel:')) togglePanel(b.action.slice(6));
      else if (b.action === 'sell') doSell();
      else if (b.action.startsWith('buy:')) doBuy(b.action.slice(4));
      return true;
    }
  }
  if (state.panel) { state.panel = null; return true; }
  return false;
}

const input = makeInput(canvas, { onPress, onRelease, onKey, onPointerDown });

function update(dt) {
  if (state.paused) return;
  if (state.shotMode) { state.time = 12.34; return; } // screenshot scenes hold their staged frame
  if (state.panel) {
    // A panel freezes the lake like pause does: the fight, the bite window,
    // the bobber and the clock all hold still while you shop or read.
    if (state.toast) state.toast.t -= dt;
    return;
  }
  state.time += dt;
  if (state.toast) state.toast.t -= dt;
  stepParticles(state.particles, dt);
  stepShadows(dt);

  {
    const newDay = advanceClock(state, dt);
    if (newDay) {
      state.weather = rollWeather(state.rand);
      state.orders = rollDailyOrders(state.rand, state.day);
      state.caughtToday = 0;
      state.dayWorth = 0;
      toast(`Day ${state.day} dawns over Duskwater. New orders at the market.`);
      saveProgress(state);
    }
  }

  switch (state.mode) {
    case 'charge':
      stepCharge(state, dt);
      break;
    case 'swing':
    case 'flight': {
      const landed = stepCastFlight(state, dt);
      if (landed === 'landed') {
        playSplash(false);
        splash(state.particles, state.bobber.x, WATERLINE_Y + 4, 0.55, state.rand);
        scheduleWait(state, state.rand);
      }
      break;
    }
    case 'wait': {
      const event = stepWait(state, dt);
      if (event === 'nibble') {
        playNibble();
        splash(state.particles, state.bobber.x, WATERLINE_Y + 4, 0.25, state.rand);
      } else if (event === 'bite') {
        playBitePlip();
        splash(state.particles, state.bobber.x, WATERLINE_Y + 4, 0.8, state.rand);
        announce('Bite! Press space to set the hook!');
      }
      break;
    }
    case 'bite':
      if (stepBiteWindow(state, dt) === 'missed') {
        scareFish('Too slow — it felt the hook and vanished.');
      }
      break;
    case 'fight': {
      const result = stepFight(state, dt, input.held);
      if (input.held) {
        state.reelClickT -= dt;
        if (state.reelClickT <= 0) { playReelClick(); state.reelClickT = 0.11; }
      }
      if (state.fight && tensionFraction(state) > 0.82) {
        state.strainT -= dt;
        if (state.strainT <= 0) { playLineStrain(); state.strainT = 0.4; }
      }
      if (state.fight?.leapT > 0 && state.fight.leapT < dt / 0.85 + 0.02) {
        const pos = fightFishPosition(state, state.time);
        splash(state.particles, pos.x, WATERLINE_Y + 4, 1, state.rand);
        playSplash(true);
      }
      if (result) finishFight(result);
      break;
    }
    case 'caught':
      state.caught.t += dt;
      break;
    default:
      break;
  }
}

function poseForState() {
  switch (state.mode) {
    case 'charge': return { mode: 'charge', charge: state.cast.charge };
    case 'swing': return { mode: 'swing', swing: clamp(state.cast.swingT, 0, 1) };
    case 'flight': return { mode: 'swing', swing: 1 };
    case 'wait':
    case 'bite': return { mode: 'wait' };
    case 'fight': return { mode: 'fight', tension: tensionFraction(state) * 100 };
    default: return { mode: 'idle' };
  }
}

function draw() {
  const t = state.time;
  state.buttons = [];
  drawBackdrop(ctx, state, t);

  // underwater shadows (ambient + the one closing on your bobber)
  for (const s of state.shadows) {
    drawFish(ctx, s.species, s.x, s.y, s.size, { flip: s.vx < 0, swim: t * 4 + s.x * 0.02, silhouette: true, alpha: 0.5 });
  }
  if ((state.mode === 'wait' || state.mode === 'bite') && state.wait) {
    const p = waitProgress(state);
    const sx = state.bobber.x + (1 - p) * 190;
    const sy = WATERLINE_Y + 52 - p * 22;
    drawFish(ctx, state.wait.fish.species, sx, sy + 16, 88 + state.wait.fish.kg * 7, {
      flip: true, swim: t * 6, silhouette: true, alpha: 0.34 + p * 0.26,
    });
  }

  drawDock(ctx, null, t);
  const rod = drawAngler(ctx, poseForState(), t);

  // line + bobber / fish, by mode
  if (state.mode === 'flight') {
    drawLine(ctx, rod, state.bobber.x, state.bobber.y, 0.25);
    drawBobber(ctx, state.bobber.x, state.bobber.y, 0, t);
  } else if (state.mode === 'wait' || state.mode === 'bite') {
    drawLine(ctx, rod, state.bobber.x, state.bobber.y - state.bobber.dip * 14, 0.35);
    drawBobber(ctx, state.bobber.x, WATERLINE_Y + Math.sin(t * 2.2) * 2.5, state.bobber.dip, t);
  } else if (state.mode === 'fight' && state.fight) {
    const pos = fightFishPosition(state, t);
    const fish = state.fight.fish;
    const size = clamp(96 + fish.kg * 4.2, 96, 150);
    if (!pos.leaping) {
      // churned water where the fish fights under the surface
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 3; i++) {
        const r = 20 + ((t * 46 + i * 22) % 58);
        ctx.globalAlpha = Math.max(0, 0.7 - r * 0.01);
        ctx.beginPath();
        ctx.ellipse(pos.x, WATERLINE_Y + 6, r, r * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    drawFish(ctx, fish.species, pos.x, pos.y, size, {
      flip: true, swim: t * 11, angle: pos.angle, alpha: pos.leaping ? 1 : 0.92,
    });
    const mouthX = pos.x - Math.cos(pos.angle) * size * fish.species.body.len * 0.52;
    const mouthY = pos.y - Math.sin(pos.angle) * size * fish.species.body.len * 0.52;
    drawLine(ctx, rod, mouthX, mouthY, 0.55 + tensionFraction(state) * 0.45);
    if (pos.leaping) {
      // splash crown: arcs of water thrown up from the surface toward the
      // fish's belly, droplets riding the arcs, foam where it broke out —
      // the fish and the lake stay visibly connected mid-leap.
      ctx.strokeStyle = 'rgba(235,248,255,0.8)';
      ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        const baseX = pos.x + i * size * 0.17;
        const apexX = pos.x + i * size * 0.36;
        const apexY = Math.max(pos.y + size * 0.26, WATERLINE_Y - 34 - (3 - Math.abs(i)) * 17);
        ctx.lineWidth = 5.2 - Math.abs(i) * 0.8;
        ctx.beginPath();
        ctx.moveTo(baseX, WATERLINE_Y + 5);
        ctx.quadraticCurveTo(baseX + (apexX - baseX) * 0.3, apexY - 14, apexX, apexY);
        ctx.stroke();
        ctx.fillStyle = 'rgba(235,248,255,0.9)';
        for (let d = 1; d <= 3; d++) {
          const u = d / 4;
          const dx = (1 - u) * (1 - u) * baseX + 2 * (1 - u) * u * (baseX + (apexX - baseX) * 0.3) + u * u * apexX;
          const dy = (1 - u) * (1 - u) * (WATERLINE_Y + 5) + 2 * (1 - u) * u * (apexY - 14) + u * u * apexY;
          ctx.beginPath();
          ctx.arc(dx, dy, 4.2 - d * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(235,248,255,0.16)';
      ctx.beginPath();
      ctx.ellipse(pos.x, WATERLINE_Y + 6, size * 0.58, size * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.ellipse(pos.x, WATERLINE_Y + 6, size * 0.62, size * 0.15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(pos.x, WATERLINE_Y + 7, size * 0.85, size * 0.20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (state.mode === 'charge') {
    drawCastPreview(ctx, state, t);
    drawLine(ctx, rod, rod.tipX + 6, rod.tipY + 26, 0.1);
    drawBobber(ctx, rod.tipX + 6, rod.tipY + 34, 0, t);
  } else {
    // idle: bobber dangling from the rod tip
    const sway = Math.sin(t * 1.6) * 5;
    drawLine(ctx, rod, rod.tipX + sway, rod.tipY + 44, 0.05);
    drawBobber(ctx, rod.tipX + sway, rod.tipY + 52, 0, t);
  }

  drawParticles(ctx, state.particles);
  if (state.mode === 'bite') drawBiteBadge(ctx, state, t);
  drawHud(ctx, state);
  drawHint(ctx, state);
  if (state.mode === 'fight' && state.fight) drawFightMeters(ctx, state);
  if (state.mode === 'caught' && state.caught) drawCatchCard(ctx, state, t);
  if (state.panel === 'shop') drawShopPanel(ctx, state);
  else if (state.panel === 'log') drawLogbookPanel(ctx, state, t);
  else if (state.panel === 'help') drawHelpPanel(ctx, state);
  drawToast(ctx, state);
  if (state.paused) drawPaused(ctx);
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
  canvas.width = Math.round(STAGE.width * scale * dpr);
  canvas.height = Math.round(STAGE.height * scale * dpr);
  canvas.style.width = `${STAGE.width * scale}px`;
  canvas.style.height = `${STAGE.height * scale}px`;
  canvas.style.left = `${(window.innerWidth - STAGE.width * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - STAGE.height * scale) / 2}px`;
  canvas.style.position = 'fixed';
  ctx.setTransform(canvas.width / STAGE.width, 0, 0, canvas.height / STAGE.height, 0, 0);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for automated playtests (and curious anglers in the console).
window.__duskwater = { state, SPECIES };
