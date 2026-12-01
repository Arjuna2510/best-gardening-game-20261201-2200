// Mouse and keyboard input for Sunpetal Acres: clicks hit the regions the renderer
// registers each frame; keys switch tools, move the plot cursor and act on a bed.
import { CROPS, CROP_BY_ID } from './crops.js';
import { COLS, ROWS, TOOLS, plantSeed, waterPlot, harvestPlot, clearPlot, buySeed, refillWell, endDay, showToast, burst } from './state.js';
import { hotspots, LAYOUT } from './render.js';
import { sfxPlant, sfxWater, sfxHarvest, sfxCoin, sfxEndDay, sfxError, setMuted } from './audio.js';

function plotCentre(index) {
  const { plot: P } = LAYOUT;
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return { x: P.x + col * (P.w + P.gx) + P.w / 2, y: P.y + row * (P.h + P.gy) + P.h / 2 };
}

/** Use the selected tool on a plot; plays the matching sound and particles. */
export function actOnPlot(state, index) {
  const centre = plotCentre(index);
  if (state.tool === 'plant') {
    if (plantSeed(state, index)) {
      burst(state, centre.x, centre.y + 30, '#7ed957', 12);
      sfxPlant(state);
    } else sfxError(state);
  } else if (state.tool === 'water') {
    if (waterPlot(state, index)) {
      for (let i = 0; i < 8; i += 1) {
        state.particles.push({
          x: centre.x + (state.rng() - 0.5) * 50, y: centre.y - 50 - state.rng() * 20,
          vx: (state.rng() - 0.5) * 20, vy: 90 + state.rng() * 60,
          life: 0.5, age: 0, color: '#3aa7e0', size: 3,
        });
      }
      sfxWater(state);
    } else sfxError(state);
  } else if (state.tool === 'harvest') {
    if (harvestPlot(state, index)) {
      burst(state, centre.x, centre.y, '#f2b705', 18);
      sfxHarvest(state);
      sfxCoin(state);
    } else sfxError(state);
  } else if (state.tool === 'clear') {
    if (clearPlot(state, index)) {
      burst(state, centre.x, centre.y + 30, '#8a6d3b', 10);
      sfxPlant(state);
    } else sfxError(state);
  }
}

/** Handle a click at canvas coordinates (x, y). Returns true when handled. */
export function handleClick(state, x, y) {
  // festival overlay buttons sit on top of everything
  if (state.festival) {
    for (const h of hotspots) {
      if (h.kind !== 'festivalKeep' && h.kind !== 'festivalAgain') continue;
      if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) {
        if (h.kind === 'festivalAgain') return 'restart';
        state.festival = null;
        return true;
      }
    }
    return true; // overlay swallows other clicks
  }
  for (const h of hotspots) {
    if (x < h.x || x >= h.x + h.w || y < h.y || y >= h.y + h.h) continue;
    if (h.kind === 'plot') {
      state.cursor = { col: h.data % COLS, row: Math.floor(h.data / COLS) };
      state.hover = { col: h.data % COLS, row: Math.floor(h.data / COLS) };
      actOnPlot(state, h.data);
      return true;
    }
    if (h.kind === 'seed') {
      state.selectedSeed = h.data;
      state.tool = 'plant';
      showToast(state, `${CROP_BY_ID[h.data].name} seeds selected.`);
      return true;
    }
    if (h.kind === 'buy') {
      if (buySeed(state, h.data)) sfxCoin(state);
      else sfxError(state);
      return true;
    }
    if (h.kind === 'tool') {
      state.tool = h.data;
      return true;
    }
    if (h.kind === 'well') {
      if (refillWell(state)) sfxWater(state);
      else sfxError(state);
      return true;
    }
    if (h.kind === 'endDay') {
      endDay(state);
      sfxEndDay(state);
      return true;
    }
    if (h.kind === 'mute') {
      state.muted = !state.muted;
      setMuted(state.muted);
      return true;
    }
  }
  return false;
}

/** Handle a key press. Returns 'restart' when the player asks for a new game. */
export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (state.festival) {
    if (k === 'enter' || k === ' ') { state.festival = null; return false; }
    if (k === 'r') return 'restart';
    return false;
  }
  if (k >= '1' && k <= '4') {
    state.tool = TOOLS[Number(k) - 1];
    return false;
  }
  if (k === 'arrowleft' || k === 'a') {
    state.cursor.col = (state.cursor.col + COLS - 1) % COLS;
    return false;
  }
  if (k === 'arrowright' || k === 'd') {
    state.cursor.col = (state.cursor.col + 1) % COLS;
    return false;
  }
  if (k === 'arrowup' || k === 'w') {
    state.cursor.row = (state.cursor.row + ROWS - 1) % ROWS;
    return false;
  }
  if (k === 'arrowdown' || k === 's') {
    state.cursor.row = (state.cursor.row + 1) % ROWS;
    return false;
  }
  if (k === 'enter' || k === ' ') {
    actOnPlot(state, state.cursor.row * COLS + state.cursor.col);
    return false;
  }
  if (k === 'n') {
    endDay(state);
    sfxEndDay(state);
    return false;
  }
  if (k === 'm') {
    state.muted = !state.muted;
    setMuted(state.muted);
    return false;
  }
  if (k === '[' || k === ']') {
    const i = CROPS.findIndex((c) => c.id === state.selectedSeed);
    const next = CROPS[(i + (k === ']' ? 1 : CROPS.length - 1)) % CROPS.length];
    state.selectedSeed = next.id;
    state.tool = 'plant';
    return false;
  }
  if (k === 'r') {
    return 'restart';
  }
  return false;
}

/** Track the plot under the mouse for the hover highlight. */
export function handleMouseMove(state, x, y) {
  state.hover = null;
  for (const h of hotspots) {
    if (h.kind === 'plot' && x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) {
      state.hover = { col: h.data % COLS, row: Math.floor(h.data / COLS) };
      return;
    }
  }
}
