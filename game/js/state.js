// Game state for Sunpetal Acres: the garden, the wallet, the calendar and the rules
// that move a day forward. State lives in memory only; nothing is stored in the
// browser, so the game plays the same on any static host.
import { CROPS, CROP_BY_ID, SEASONS, SEASON_DAYS, FESTIVAL_DAY, FESTIVAL_TARGET, WATER_MAX, START_COINS, seasonOf, sellPrice } from './crops.js';

export const COLS = 5;
export const ROWS = 3;
export const PLOT_COUNT = COLS * ROWS;
export const TOOLS = ['plant', 'water', 'harvest', 'clear'];
export const TOOL_LABEL = { plant: 'Plant', water: 'Water', harvest: 'Harvest', clear: 'Clear' };

/** Tiny seeded generator so screenshot scenes are the same every run. */
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function emptyPlot() {
  return { crop: null, growth: 0, watered: false, dryDays: 0, withered: false };
}

/** A fresh garden: a few beds already growing at different stages so the first
 *  screen shows the whole game at once. */
export function newGame() {
  const state = {
    coins: START_COINS,
    earned: 0,
    water: WATER_MAX,
    day: 1,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    seeds: { sunberry: 2, lettuce: 2, carrot: 1, pepper: 0, squash: 0, melon: 0 },
    harvest: { sunberry: 0, lettuce: 0, carrot: 0, pepper: 0, squash: 0, melon: 0 },
    tool: 'water',
    selectedSeed: 'sunberry',
    cursor: { col: 1, row: 1 },
    log: ['Welcome to Sunpetal Acres! Plant seeds, water them, harvest at the festival.'],
    particles: [],
    toast: '',
    toastUntil: 0,
    festival: null, // { won, earned } once day 30 ends
    festivalShown: false,
    muted: false,
    rng: makeRng(7),
    shot: null,
  };
  const plant = (index, id, growth, watered) => {
    state.plots[index] = { crop: id, growth, watered, dryDays: 0, withered: false };
  };
  plant(0, 'sunberry', 1, true);
  plant(1, 'lettuce', 2, true);
  plant(2, 'carrot', 1, false);
  plant(5, 'pepper', 0, true);
  plant(6, 'squash', 2, false);
  plant(7, 'melon', 3, true);
  plant(8, 'sunberry', 2, true);
  plant(11, 'lettuce', 1, true);
  plant(12, 'carrot', 3, true);
  return state;
}

/** Growth stage 0..4 of a plot: seed, sprout, growing, mature, harvestable. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.withered) return -2;
  const crop = CROP_BY_ID[plot.crop];
  if (plot.growth >= crop.days) return 4;
  if (plot.growth <= 0) return 0;
  return 1 + Math.floor(((plot.growth - 1) * 3) / Math.max(1, crop.days - 1));
}

export function isHarvestable(plot) {
  return plot.crop !== null && !plot.withered && plot.growth >= CROP_BY_ID[plot.crop].days;
}

export function seasonName(state) {
  return seasonOf(state.day);
}

export function festivalProgress(state) {
  return Math.min(FESTIVAL_TARGET, state.earned);
}

export function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 5) state.log.length = 5;
}

export function showToast(state, text) {
  state.toast = text;
  state.toastUntil = performance.now() + 2200;
}

/** Small burst of coloured dots at a garden position (x, y in canvas pixels). */
export function burst(state, x, y, color, count = 14) {
  for (let i = 0; i < count; i += 1) {
    const a = state.rng() * Math.PI * 2;
    const speed = 30 + state.rng() * 90;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 40,
      life: 0.5 + state.rng() * 0.4, age: 0, color, size: 2 + state.rng() * 3,
    });
  }
}

/** Plant the selected seed on a plot. Returns true when something changed. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (plot.crop) { showToast(state, 'That bed is already planted.'); return false; }
  const crop = CROP_BY_ID[state.selectedSeed];
  if ((state.seeds[state.selectedSeed] || 0) <= 0) {
    showToast(state, `No ${crop.name} seeds left — buy more below.`);
    return false;
  }
  state.seeds[state.selectedSeed] -= 1;
  state.plots[index] = { crop: crop.id, growth: 0, watered: false, dryDays: 0, withered: false };
  addLog(state, `Planted ${crop.name} in bed ${index + 1}.`);
  return true;
}

/** Water a plot: one unit of water, marks it watered for tonight's growth. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) { showToast(state, 'Nothing planted here to water.'); return false; }
  if (plot.withered) { showToast(state, 'Withered — clear it with the shovel first.'); return false; }
  if (plot.watered) { showToast(state, 'Already watered for today.'); return false; }
  if (state.water <= 0) { showToast(state, 'The can is empty — refill at the well.'); return false; }
  state.water -= 1;
  plot.watered = true;
  plot.dryDays = 0;
  addLog(state, `Watered the ${CROP_BY_ID[plot.crop].name}.`);
  return true;
}

/** Harvest a ripe crop: it sells at once, coins and festival earnings rise. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) { showToast(state, 'Nothing to harvest here.'); return false; }
  if (plot.withered) { showToast(state, 'Withered — clear it with the shovel first.'); return false; }
  if (!isHarvestable(plot)) {
    showToast(state, `${CROP_BY_ID[plot.crop].name} is not ripe yet.`);
    return false;
  }
  const crop = CROP_BY_ID[plot.crop];
  const price = sellPrice(crop, state.day);
  state.coins += price;
  state.earned += price;
  state.harvest[crop.id] += 1;
  state.plots[index] = emptyPlot();
  addLog(state, `Sold ${crop.name} for ${price} coins${price > crop.sell ? ' (season bonus!)' : ''}.`);
  return true;
}

/** Clear a plot with the shovel (withered plants or a crop you no longer want). */
export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) { showToast(state, 'That bed is already empty.'); return false; }
  addLog(state, `Cleared the ${plot.withered ? 'withered ' : ''}${CROP_BY_ID[plot.crop].name}.`);
  state.plots[index] = emptyPlot();
  return true;
}

/** Buy one seed packet of a crop, if the coins cover it. */
export function buySeed(state, id) {
  const crop = CROP_BY_ID[id];
  if (state.coins < crop.cost) {
    showToast(state, `Need ${crop.cost} coins for ${crop.name} seeds.`);
    return false;
  }
  state.coins -= crop.cost;
  state.seeds[id] = (state.seeds[id] || 0) + 1;
  addLog(state, `Bought a ${crop.name} seed packet (${crop.cost} coins).`);
  return true;
}

/** Refill the watering can at the well. */
export function refillWell(state) {
  if (state.water >= WATER_MAX) { showToast(state, 'The can is already full.'); return false; }
  state.water = WATER_MAX;
  addLog(state, 'Refilled the watering can at the well.');
  return true;
}

/**
 * End the day: watered crops grow one step, dry crops count a dry day and wither
 * after two, the calendar moves on, and day 30 ends in the Harvest Festival.
 */
export function endDay(state) {
  let grew = 0;
  let withered = 0;
  for (const plot of state.plots) {
    if (!plot.crop || plot.withered) continue;
    if (plot.watered) {
      plot.growth += 1;
      plot.watered = false;
      grew += 1;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.withered = true;
        withered += 1;
      }
    }
  }
  state.day += 1;
  const summary = [`Day ${state.day} — ${seasonName(state)}`];
  if (grew > 0) summary.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
  if (withered > 0) summary.push(`${withered} withered without water`);
  addLog(state, summary.join(' · ') + '.');
  if (state.day > FESTIVAL_DAY && !state.festivalShown) {
    state.festival = { won: state.earned >= FESTIVAL_TARGET, earned: state.earned };
    state.festivalShown = true;
    addLog(state, state.festival.won ? 'Harvest Festival: goal reached!' : 'Harvest Festival: the goal slipped away.');
  }
  return { grew, withered };
}

/** Advance particles and fade the toast; called every animation frame. */
export function tick(state, dt) {
  for (const p of state.particles) {
    p.age += dt;
    if (p.fixed) continue; // staged drops stay where the scene put them
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  if (state.toast && performance.now() > state.toastUntil) state.toast = '';
}

export { CROPS, CROP_BY_ID, SEASONS, SEASON_DAYS, FESTIVAL_DAY, FESTIVAL_TARGET, WATER_MAX, START_COINS };
