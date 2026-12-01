// Screenshot scenes for Sunpetal Acres: each ?shot= name builds one exact garden
// state from a seeded generator, so the same URL always shows the same frame.
// The scenes are real game states — planting, watering and harvesting in them works
// exactly like play, because they only set the state and let the game run.
import { makeRng, emptyPlot, newGame } from './state.js';

function setPlot(state, index, id, growth, watered, dryDays = 0) {
  state.plots[index] = { crop: id, growth, watered, dryDays, withered: false };
}

function setWithered(state, index, id) {
  state.plots[index] = { crop: id, growth: 1, watered: false, dryDays: 2, withered: true };
}

/** The cover: a thriving late-Spring garden, every growth stage on show. */
function stageCover(state) {
  state.day = 6;
  state.coins = 87;
  state.earned = 87;
  state.water = 7;
  state.tool = 'water';
  state.selectedSeed = 'sunberry';
  state.seeds = { sunberry: 3, lettuce: 2, carrot: 2, pepper: 1, squash: 1, melon: 0 };
  state.harvest = { sunberry: 3, lettuce: 2, carrot: 1, pepper: 0, squash: 0, melon: 0 };
  setPlot(state, 0, 'sunberry', 0, false);
  setPlot(state, 1, 'lettuce', 1, true);
  setPlot(state, 2, 'carrot', 2, true);
  setPlot(state, 3, 'pepper', 3, true);
  setPlot(state, 4, 'melon', 4, false);
  setPlot(state, 5, 'squash', 1, true);
  setPlot(state, 6, 'sunberry', 2, true);
  setPlot(state, 7, 'lettuce', 2, false);
  setPlot(state, 8, 'carrot', 3, true);
  setPlot(state, 9, 'pepper', 0, false);
  setPlot(state, 10, 'melon', 3, true);
  setPlot(state, 11, 'squash', 4, true);
  setPlot(state, 12, 'sunberry', 1, false);
  setPlot(state, 13, 'lettuce', 0, true);
  setPlot(state, 14, 'carrot', 1, true);
  state.log = [
    'Day 6 — Spring. The beds are filling in nicely.',
    'Sold Sunberry for 8 coins.',
    'Watered the Star Squash.',
    'Planted Ember Pepper in bed 4.',
  ];
  state.cursor = { col: 2, row: 1 };
  return state;
}

/** Planting: early Spring, fresh seeds in the soil, Sunberry packet in hand. */
function stagePlanting(state) {
  state.day = 2;
  state.coins = 24;
  state.earned = 0;
  state.water = 10;
  state.tool = 'plant';
  state.selectedSeed = 'sunberry';
  state.seeds = { sunberry: 4, lettuce: 2, carrot: 1, pepper: 0, squash: 0, melon: 0 };
  state.harvest = { sunberry: 0, lettuce: 0, carrot: 0, pepper: 0, squash: 0, melon: 0 };
  setPlot(state, 0, 'sunberry', 0, false);
  setPlot(state, 1, 'sunberry', 0, false);
  setPlot(state, 2, 'lettuce', 1, true);
  setPlot(state, 5, 'lettuce', 0, false);
  setPlot(state, 6, 'carrot', 1, true);
  setPlot(state, 10, 'sunberry', 1, false);
  state.log = [
    'Day 2 — Spring. Planting day!',
    'Planted Sunberry in bed 1.',
    'Planted Dew Lettuce in bed 3.',
    'Welcome to Sunpetal Acres! Plant seeds, water them, harvest at the festival.',
  ];
  state.cursor = { col: 2, row: 0 };
  return state;
}

/** Watering: high Summer, thirsty beds, the can half full, drops in the air. */
function stageWatering(state) {
  state.day = 12;
  state.coins = 61;
  state.earned = 61;
  state.water = 6;
  state.tool = 'water';
  state.selectedSeed = 'pepper';
  state.seeds = { sunberry: 1, lettuce: 1, carrot: 2, pepper: 2, squash: 0, melon: 1 };
  state.harvest = { sunberry: 2, lettuce: 3, carrot: 0, pepper: 0, squash: 0, melon: 0 };
  setPlot(state, 0, 'pepper', 2, false, 1);
  setPlot(state, 1, 'carrot', 2, true);
  setPlot(state, 2, 'sunberry', 1, false, 1);
  setPlot(state, 3, 'pepper', 3, false, 1);
  setPlot(state, 4, 'squash', 2, true);
  setPlot(state, 5, 'lettuce', 1, false, 1);
  setPlot(state, 6, 'carrot', 3, true);
  setPlot(state, 7, 'pepper', 1, false, 1);
  setPlot(state, 8, 'melon', 2, true);
  setPlot(state, 9, 'squash', 3, false, 1);
  setPlot(state, 11, 'sunberry', 2, true);
  setPlot(state, 13, 'carrot', 1, false, 1);
  setWithered(state, 14, 'lettuce');
  state.log = [
    'Day 12 — Summer. Ember Pepper pays double this season!',
    'Watered the Cloud Carrot.',
    'A Dew Lettuce withered without water.',
    'Sold Dew Lettuce for 6 coins (season bonus!).',
  ];
  state.cursor = { col: 0, row: 0 };
  // frozen water drops above the cursor bed, as if mid-pour; fixed so they
  // stay there however long the screenshot takes to happen
  const rng = makeRng(99);
  for (let i = 0; i < 9; i += 1) {
    state.particles.push({
      x: 330 + rng() * 60, y: 150 + rng() * 60,
      vx: 0, vy: 0, life: 60, age: 0, color: '#3aa7e0', size: 3, fixed: true,
    });
  }
  return state;
}

/** Harvest: late Autumn, ripe crops glowing, the basket full, festival near. */
function stageHarvest(state) {
  state.day = 24;
  state.coins = 164;
  state.earned = 164;
  state.water = 8;
  state.tool = 'harvest';
  state.selectedSeed = 'squash';
  state.seeds = { sunberry: 2, lettuce: 1, carrot: 1, pepper: 1, squash: 2, melon: 1 };
  state.harvest = { sunberry: 6, lettuce: 4, carrot: 3, pepper: 2, squash: 1, melon: 0 };
  setPlot(state, 0, 'squash', 4, true);
  setPlot(state, 1, 'sunberry', 2, true);
  setPlot(state, 2, 'melon', 5, true);
  setPlot(state, 3, 'pepper', 3, true);
  setPlot(state, 4, 'carrot', 3, true);
  setPlot(state, 5, 'squash', 4, false);
  setPlot(state, 6, 'sunberry', 2, true);
  setPlot(state, 7, 'lettuce', 2, true);
  setPlot(state, 8, 'carrot', 3, true);
  setPlot(state, 9, 'melon', 4, true);
  setPlot(state, 10, 'pepper', 3, true);
  setPlot(state, 11, 'squash', 4, true);
  setPlot(state, 12, 'sunberry', 2, true);
  setPlot(state, 13, 'lettuce', 2, false);
  setPlot(state, 14, 'carrot', 3, true);
  state.log = [
    'Day 24 — Autumn. Star Squash pays double this season!',
    'Sold Star Squash for 40 coins (season bonus!).',
    'Sold Moonmelon for 30 coins.',
    'The Harvest Festival is 7 days away.',
  ];
  state.cursor = { col: 0, row: 0 };
  return state;
}

const STAGES = { cover: stageCover, planting: stagePlanting, watering: stageWatering, harvest: stageHarvest };

/**
 * Build the state for a ?shot= name and seed. Unknown names fall back to the
 * cover; without a shot the game starts as a fresh, lively garden.
 */
export function stageShot(name, seed) {
  const state = newGame();
  state.shot = name || null;
  state.rng = makeRng(seed || 1);
  // reset the fresh garden's pre-planted beds, then lay out the scene
  state.plots = Array.from({ length: 15 }, () => emptyPlot());
  const stage = STAGES[name] || stageCover;
  return stage(state);
}
