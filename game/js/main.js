// Boot and game loop for Sunpetal Acres: reads ?shot= and ?seed=, builds the state,
// draws every frame, and wires mouse and keyboard to the input module.
import { newGame, tick } from './state.js';
import { stageShot } from './shots.js';
import { render, W, H } from './render.js';
import { handleClick, handleKey, handleMouseMove, actOnPlot } from './input.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

let state = shotName ? stageShot(shotName, seed) : newGame();
state.hover = null;

// Exposed for play-testing in the browser console: window.__game.state,
// window.__game.act('plant', 3), window.__game.endDay().
window.__game = {
  get state() { return state; },
  act(tool, index) {
    state.tool = tool;
    actOnPlot(state, index);
    return state;
  },
};

function restart() {
  state = shotName ? stageShot(shotName, seed) : newGame();
  state.hover = null;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('click', (event) => {
  const p = canvasPoint(event);
  const result = handleClick(state, p.x, p.y);
  if (result === 'restart') restart();
});

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  handleMouseMove(state, p.x, p.y);
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') event.preventDefault();
  const result = handleKey(state, event.key);
  if (result === 'restart') restart();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  tick(state, dt);
  render(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
