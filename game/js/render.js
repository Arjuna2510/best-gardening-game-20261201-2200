// Canvas drawing for Sunpetal Acres: header HUD, seed pouch, tool belt, harvest
// basket, the 5x3 garden beds, the season calendar, the garden log and overlays.
// Every plant is drawn as original vector art; no image files are used anywhere.
import { CROPS, CROP_BY_ID, SEASONS, SEASON_DAYS, FESTIVAL_DAY, FESTIVAL_TARGET, WATER_MAX, seasonOf, dayInSeason, sellPrice } from './crops.js';
import { COLS, ROWS, stageOf, isHarvestable, festivalProgress } from './state.js';

export const W = 1280;
export const H = 800;

export const LAYOUT = {
  header: { x: 0, y: 0, w: 1280, h: 60 },
  left: { x: 10, y: 70, w: 260 },
  garden: { x: 280, y: 70, w: 720 },
  right: { x: 1010, y: 70, w: 260 },
  footer: { x: 0, y: 748, w: 1280, h: 52 },
  plot: { x: 280, y: 100, w: 136, h: 176, gx: 10, gy: 10 },
  well: { x: 280, y: 660, w: 720, h: 76 },
};

/** Clickable regions rebuilt on every frame: {x,y,w,h,kind,data}. */
export const hotspots = [];
function hot(x, y, w, h, kind, data) {
  hotspots.push({ x, y, w, h, kind, data });
}

const INK = '#3a2a1a';
const PANEL = '#fff6dd';
const PANEL_EDGE = '#d9c08a';
const GREEN = '#2f6b3a';
const GOLD = '#f2b705';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = GREEN;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 12, y + 24);
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 32);
    ctx.lineTo(x + w - 12, y + 32);
    ctx.stroke();
  }
}

function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b8860b';
  ctx.font = `bold ${Math.round(r * 1.1)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', x, y + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function dropIcon(ctx, x, y, r, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r, y + r * 0.4, x, y + r);
  ctx.quadraticCurveTo(x - r, y + r * 0.4, x, y - r);
  ctx.closePath();
  ctx.fillStyle = filled ? '#3aa7e0' : '#cfe6f2';
  ctx.fill();
  ctx.strokeStyle = '#2b7fb8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** The watering can the gardener holds: shown in the header and on the Water tool. */
export function drawCan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#3aa7e0';
  rr(ctx, -16, -10, 30, 20, 5);
  ctx.fill();
  ctx.strokeStyle = '#2277aa';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -14);
  ctx.lineTo(30, -2);
  ctx.closePath();
  ctx.fillStyle = '#3aa7e0';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-20, 0, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7cc7ee';
  ctx.fillRect(-14, -6, 8, 4);
  ctx.restore();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Draw one crop plant at (x, y) — y is the soil line, the plant grows upward.
 * stage: 0 seed, 1 sprout, 2 growing, 3 mature, 4 harvestable. t sways the leaves.
 */
export function drawPlant(ctx, crop, stage, x, y, s, t, swaySeed) {
  const sway = Math.sin(t * 1.2 + swaySeed) * 0.08 * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway * 0.3);
  if (stage === 0) {
    ctx.fillStyle = crop.fruitDark;
    for (const [dx, dy] of [[-10, -3], [2, -6], [12, -2]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 3.4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const h = [0, 16, 30, 42, 52][stage] * s;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4 * s, -h * 0.6, 0, -h);
  ctx.stroke();
  if (crop.id === 'lettuce') {
    // layered pale leaves, no stem
    for (let i = 0; i < 3 + stage; i += 1) {
      const a = -Math.PI / 2 + (i - (3 + stage) / 2 + 0.5) * 0.55;
      leaf(ctx, 0, -4 * s, (14 + stage * 5) * s, a, i % 2 ? crop.leaf : crop.fruit);
    }
  } else if (crop.id === 'carrot') {
    // feathery tops above the soil, orange root tip peeking out
    for (let i = 0; i < 3 + stage; i += 1) {
      const a = -Math.PI / 2 + (i - 1.5) * 0.5;
      leaf(ctx, 0, -h * 0.7, (18 + stage * 4) * s, a, crop.leaf);
    }
    if (stage >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, 2 * s, 7 * s, 5 * s, 0, 0, Math.PI);
      ctx.fill();
    }
  } else {
    leaf(ctx, 0, -h * 0.45, 20 * s, -0.9, crop.leaf);
    leaf(ctx, 0, -h * 0.6, 20 * s, 0.9, crop.leaf);
    leaf(ctx, 0, -h * 0.8, 16 * s, -0.4, crop.leaf);
    leaf(ctx, 0, -h * 0.8, 16 * s, 0.4, crop.leaf);
    if (stage >= 2) {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.arc(0, -h, (10 + stage * 3) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage >= 3) {
    // fruit, crop by crop
    const spots = crop.id === 'melon'
      ? [[0, -h * 0.55]]
      : crop.id === 'squash'
        ? [[-12, -h * 0.5], [12, -h * 0.62]]
        : [[-13, -h * 0.55], [0, -h * 0.85], [13, -h * 0.55]];
    for (const [fx, fy] of spots) {
      if (crop.id === 'melon') {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.arc(fx * s, fy * s, 17 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = crop.fruitDark;
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.arc(fx * s, fy * s, 10 * s, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      } else if (crop.id === 'squash') {
        star(ctx, fx * s, fy * s, 11 * s, crop.fruit);
        ctx.fillStyle = crop.fruitDark;
        ctx.beginPath();
        ctx.arc(fx * s, fy * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'pepper') {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.ellipse(fx * s, fy * s, 5 * s, 9 * s, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.arc(fx * s, fy * s, 7 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc((fx - 2) * s, (fy - 2) * s, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPlot(ctx, state, index, t) {
  const { plot: P } = LAYOUT;
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const x = P.x + col * (P.w + P.gx);
  const y = P.y + row * (P.h + P.gy);
  const plot = state.plots[index];
  const hovered = state.hover && state.hover.col === col && state.hover.row === row;
  const cursorHere = state.cursor.col === col && state.cursor.row === row;

  // soil bed
  ctx.fillStyle = plot.watered ? '#6b3d22' : '#8a5a33';
  rr(ctx, x, y, P.w, P.h, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  rr(ctx, x, y + P.h - 26, P.w, 26, 12);
  ctx.fill();
  ctx.strokeStyle = '#5d3a1e';
  ctx.lineWidth = 2;
  ctx.stroke();
  // soil rows
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + (P.h * i) / 3);
    ctx.lineTo(x + P.w - 10, y + (P.h * i) / 3);
    ctx.stroke();
  }
  if (plot.crop && plot.dryDays > 0 && !plot.withered) {
    // cracked dry soil
    ctx.strokeStyle = '#4a2c14';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 24, y + 20);
    ctx.lineTo(x + 40, y + 34);
    ctx.lineTo(x + 34, y + 48);
    ctx.moveTo(x + P.w - 30, y + 26);
    ctx.lineTo(x + P.w - 44, y + 42);
    ctx.stroke();
  }

  const cx = x + P.w / 2;
  const soilY = y + P.h - 52;
  if (!plot.crop) {
    ctx.fillStyle = 'rgba(255,246,221,0.55)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', cx, y + P.h / 2 - 6);
    ctx.fillText(`Bed ${index + 1}`, cx, y + P.h / 2 + 12);
  } else if (plot.withered) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, soilY);
    ctx.quadraticCurveTo(cx - 14, soilY - 22, cx - 22, soilY - 12);
    ctx.moveTo(cx, soilY);
    ctx.quadraticCurveTo(cx + 12, soilY - 26, cx + 20, soilY - 14);
    ctx.stroke();
    ctx.fillStyle = '#e8d9a0';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WITHERED', cx, y + 24);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('clear with shovel', cx, y + 42);
  } else {
    const crop = CROP_BY_ID[plot.crop];
    const stage = stageOf(plot);
    if (isHarvestable(plot)) {
      // golden glow ring for ripe crops
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 + index);
      ctx.strokeStyle = `rgba(242,183,5,${0.55 + 0.4 * pulse})`;
      ctx.lineWidth = 4;
      rr(ctx, x + 4, y + 4, P.w - 8, P.h - 8, 10);
      ctx.stroke();
      star(ctx, x + P.w - 20, y + 20, 7 + 2 * pulse, GOLD);
    }
    drawPlant(ctx, crop, stage, cx, soilY, 1.05, t, index * 1.7);
    ctx.fillStyle = '#fff6dd';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(crop.name, cx, y + 20);
    const stageName = ['Seed', 'Sprout', 'Growing', 'Mature', 'RIPE!'][stage];
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = stage === 4 ? GOLD : '#ffe9b0';
    ctx.fillText(stageName, cx, y + 36);
    if (plot.watered) {
      dropIcon(ctx, x + P.w - 18, y + P.h - 18, 8, true);
    } else if (plot.dryDays > 0) {
      ctx.fillStyle = '#e8b04b';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('DRY', x + P.w - 10, y + P.h - 12);
    }
    // growth pips
    const pips = crop.days;
    for (let i = 0; i < pips; i += 1) {
      ctx.fillStyle = i < plot.growth ? '#7ed957' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(x + 16 + i * 12, y + P.h - 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (hovered) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    rr(ctx, x + 2, y + 2, P.w - 4, P.h - 4, 10);
    ctx.stroke();
  }
  if (cursorHere) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 5]);
    rr(ctx, x + 1, y + 1, P.w - 2, P.h - 2, 10);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.textAlign = 'left';
  hot(x, y, P.w, P.h, 'plot', index);
}

function drawHeader(ctx, state) {
  const { header: Hd } = LAYOUT;
  ctx.fillStyle = GREEN;
  ctx.fillRect(Hd.x, Hd.y, Hd.w, Hd.h);
  ctx.fillStyle = '#274e2e';
  ctx.fillRect(Hd.x, Hd.y + Hd.h - 4, Hd.w, 4);
  // title with a little sun
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(34, 30, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(34 + Math.cos(a) * 16, 30 + Math.sin(a) * 16);
    ctx.lineTo(34 + Math.cos(a) * 21, 30 + Math.sin(a) * 21);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Sunpetal Acres', 58, 38);
  // coins
  coinIcon(ctx, 330, 30, 13);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${state.coins}`, 350, 37);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8c8';
  ctx.fillText('coins', 350 + ctx.measureText(`${state.coins}`).width + 8, 37);
  // day and season
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day} · ${seasonOf(state.day)}`, 480, 37);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8c8';
  ctx.fillText(`day ${dayInSeason(state.day)} of ${SEASON_DAYS}`, 480, 53);
  // watering can in hand + water level
  drawCan(ctx, 688, 32, 1.15);
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Water', 724, 26);
  for (let i = 0; i < WATER_MAX; i += 1) {
    dropIcon(ctx, 730 + i * 13, 42, 5, i < state.water);
  }
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8c8';
  ctx.fillText(`${state.water}/${WATER_MAX}`, 866, 47);
  // festival progress
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Harvest Festival', 920, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, 920, 32, 130, 12, 6);
  ctx.fill();
  ctx.fillStyle = GOLD;
  const fw = Math.round((130 * festivalProgress(state)) / FESTIVAL_TARGET);
  if (fw > 0) { rr(ctx, 920, 32, Math.max(12, fw), 12, 6); ctx.fill(); }
  ctx.fillStyle = '#cfe8c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`${festivalProgress(state)}/${FESTIVAL_TARGET}`, 1058, 44);
  // End Day button
  ctx.fillStyle = '#c96f3f';
  rr(ctx, 1120, 10, 92, 40, 10);
  ctx.fill();
  ctx.strokeStyle = '#a34f24';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('End Day', 1166, 36);
  ctx.textAlign = 'left';
  hot(1120, 10, 92, 40, 'endDay', null);
  // sound toggle
  ctx.fillStyle = 'rgba(255,246,221,0.2)';
  rr(ctx, 1222, 10, 46, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? 'Muted' : 'Sound', 1245, 36);
  ctx.textAlign = 'left';
  hot(1222, 10, 46, 40, 'mute', null);
}

function drawSeedPouch(ctx, state) {
  const { left: L } = LAYOUT;
  const x = L.x;
  const y = 70;
  panel(ctx, x, y, L.w, 268, 'Seed Pouch');
  ctx.fillStyle = '#7a5a34';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Click a packet to pick a seed', x + 12, y + 50);
  const pw = 122;
  const ph = 66;
  CROPS.forEach((crop, i) => {
    const px = x + 8 + (i % 2) * (pw + 4);
    const py = y + 58 + Math.floor(i / 2) * (ph + 6);
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fdf3d8';
    rr(ctx, px, py, pw, ph, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? GOLD : PANEL_EDGE;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawPlant(ctx, crop, 3, px + 20, py + 48, 0.42, 0, i);
    ctx.fillStyle = INK;
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, px + 38, py + 20);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#7a5a34';
    ctx.fillText(`${crop.days}d · ${crop.cost}c`, px + 38, py + 37);
    ctx.fillText(`own ${state.seeds[crop.id] || 0}`, px + 38, py + 53);
    // buy chip
    ctx.fillStyle = '#2f6b3a';
    rr(ctx, px + pw - 46, py + ph - 22, 40, 17, 8);
    ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUY', px + pw - 26, py + ph - 9);
    ctx.textAlign = 'left';
    // The buy chip sits on top of the packet: register it first so a click on
    // BUY buys a seed instead of only selecting the packet.
    hot(px + pw - 46, py + ph - 22, 40, 17, 'buy', crop.id);
    hot(px, py, pw, ph, 'seed', crop.id);
  });
}

function drawToolBelt(ctx, state) {
  const { left: L } = LAYOUT;
  const x = L.x;
  const y = 348;
  panel(ctx, x, y, L.w, 138, 'Tool Belt');
  const labels = { plant: 'Plant', water: 'Water', harvest: 'Harvest', clear: 'Clear' };
  const keys = { plant: '1', water: '2', harvest: '3', clear: '4' };
  const tools = ['plant', 'water', 'harvest', 'clear'];
  tools.forEach((tool, i) => {
    const bx = x + 8 + (i % 2) * 128;
    const by = y + 40 + Math.floor(i / 2) * 46;
    const selected = state.tool === tool;
    ctx.fillStyle = selected ? GREEN : '#fdf3d8';
    rr(ctx, bx, by, 120, 40, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? GOLD : PANEL_EDGE;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    if (tool === 'water') drawCan(ctx, bx + 20, by + 20, 0.7);
    else if (tool === 'plant') drawPlant(ctx, CROP_BY_ID[state.selectedSeed], 1, bx + 20, by + 32, 0.5, 0, 3);
    else if (tool === 'harvest') {
      ctx.fillStyle = '#c96f3f';
      ctx.beginPath();
      ctx.arc(bx + 20, by + 20, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6dd';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('$', bx + 20, by + 24);
      ctx.textAlign = 'left';
    } else {
      ctx.strokeStyle = '#7a4a2b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 12, by + 28);
      ctx.lineTo(bx + 28, by + 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + 12, by + 12);
      ctx.lineTo(bx + 28, by + 28);
      ctx.stroke();
    }
    ctx.fillStyle = selected ? '#fff6dd' : INK;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(labels[tool], bx + 36, by + 25);
    ctx.fillStyle = selected ? '#ffe9a8' : '#a08a5a';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`[${keys[tool]}]`, bx + 98, by + 16);
    hot(bx, by, 120, 40, 'tool', tool);
  });
}

function drawHarvestBasket(ctx, state) {
  const { left: L } = LAYOUT;
  const x = L.x;
  const y = 496;
  panel(ctx, x, y, L.w, 240, 'Harvest Basket');
  let total = 0;
  CROPS.forEach((crop, i) => {
    const ry = y + 42 + i * 28;
    drawPlant(ctx, crop, 4, x + 22, ry + 12, 0.34, 0, i + 5);
    ctx.fillStyle = INK;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(crop.name, x + 40, ry + 12);
    ctx.fillStyle = '#7a5a34';
    ctx.fillText(`x ${state.harvest[crop.id] || 0}`, x + 150, ry + 12);
    const value = (state.harvest[crop.id] || 0) * sellPrice(crop, state.day);
    total += value;
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value > 0 ? `${value}c` : '—', x + L.w - 14, ry + 12);
    ctx.textAlign = 'left';
  });
  ctx.strokeStyle = PANEL_EDGE;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 214);
  ctx.lineTo(x + L.w - 12, y + 214);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('Basket value', x + 12, y + 232);
  ctx.fillStyle = GREEN;
  ctx.textAlign = 'right';
  ctx.fillText(`${total} coins`, x + L.w - 14, y + 232);
  ctx.textAlign = 'left';
}

function drawCalendar(ctx, state) {
  const { right: R } = LAYOUT;
  const x = R.x;
  const y = 70;
  panel(ctx, x, y, R.w, 196, 'Season Calendar');
  SEASONS.forEach((season, s) => {
    const ry = y + 44 + s * 36;
    ctx.fillStyle = season === seasonOf(state.day) ? GREEN : INK;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(season, x + 12, ry + 12);
    const bonus = CROPS.find((c) => c.bonusSeason === season);
    ctx.fillStyle = '#7a5a34';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`${bonus.name} x2`, x + 12, ry + 26);
    for (let d = 1; d <= SEASON_DAYS; d += 1) {
      const dayNum = s * SEASON_DAYS + d;
      const cx = x + 92 + (d - 1) * 16.5;
      const cy = ry + 2;
      const isToday = dayNum === state.day;
      const isPast = dayNum < state.day;
      ctx.fillStyle = isToday ? GOLD : isPast ? '#9dc08a' : '#efe3c2';
      rr(ctx, cx, cy, 14, 14, 3);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#8a6d1a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = isToday ? '#3a2a1a' : '#6b5a34';
      ctx.font = '9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${d}`, cx + 7, cy + 11);
      ctx.textAlign = 'left';
    }
  });
}

function drawFestivalPanel(ctx, state) {
  const { right: R } = LAYOUT;
  const x = R.x;
  const y = 276;
  panel(ctx, x, y, R.w, 104, 'Harvest Festival');
  ctx.fillStyle = INK;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Earn ${FESTIVAL_TARGET} coins by the end of Autumn`, x + 12, y + 52);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  rr(ctx, x + 12, y + 62, R.w - 24, 14, 7);
  ctx.fill();
  ctx.fillStyle = GOLD;
  const w = Math.round(((R.w - 24) * festivalProgress(state)) / FESTIVAL_TARGET);
  if (w > 0) { rr(ctx, x + 12, y + 62, Math.max(14, w), 14, 7); ctx.fill(); }
  ctx.fillStyle = '#7a5a34';
  ctx.font = '12px system-ui, sans-serif';
  const daysLeft = Math.max(0, FESTIVAL_DAY - state.day + 1);
  ctx.fillText(`${festivalProgress(state)} / ${FESTIVAL_TARGET} coins · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`, x + 12, y + 94);
}

function drawLog(ctx, state) {
  const { right: R } = LAYOUT;
  const x = R.x;
  const y = 390;
  panel(ctx, x, y, R.w, 168, 'Garden Log');
  ctx.font = '12.5px system-ui, sans-serif';
  let lineY = y + 56;
  for (let i = 0; i < state.log.length && lineY < y + 150; i += 1) {
    ctx.fillStyle = i === 0 ? INK : '#7a5a34';
    const wrapped = wrapText(ctx, state.log[i], R.w - 24).slice(0, 2);
    for (const part of wrapped) {
      ctx.fillText(part, x + 12, lineY);
      lineY += 14;
    }
    lineY += 8;
  }
}

function drawControls(ctx) {
  const { right: R } = LAYOUT;
  const x = R.x;
  const y = 568;
  panel(ctx, x, y, R.w, 168, 'How to Play');
  const lines = [
    'Click a bed to use the tool.',
    '1-4 switch tools, click a',
    'seed packet to plant it.',
    'Arrows / WASD move the cursor,',
    'Enter or Space acts on a bed.',
    'N ends the day. Watered crops',
    'grow overnight; dry beds wither',
    'after 2 dry days. M mutes.',
  ];
  ctx.fillStyle = '#5a4a34';
  ctx.font = '12.5px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, x + 12, y + 54 + i * 15));
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else current = test;
  }
  if (current) lines.push(current);
  return lines;
}

function drawWell(ctx, state) {
  const { well: Wl } = LAYOUT;
  panel(ctx, Wl.x, Wl.y, Wl.w, Wl.h, '');
  // little stone well
  ctx.fillStyle = '#9a9a92';
  rr(ctx, Wl.x + 16, Wl.y + 30, 64, 30, 6);
  ctx.fill();
  ctx.strokeStyle = '#6e6e66';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3aa7e0';
  rr(ctx, Wl.x + 24, Wl.y + 34, 48, 10, 5);
  ctx.fill();
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(Wl.x + 20, Wl.y + 32);
  ctx.lineTo(Wl.x + 20, Wl.y + 8);
  ctx.moveTo(Wl.x + 76, Wl.y + 32);
  ctx.lineTo(Wl.x + 76, Wl.y + 8);
  ctx.stroke();
  ctx.fillStyle = '#c96f3f';
  ctx.beginPath();
  ctx.moveTo(Wl.x + 12, Wl.y + 12);
  ctx.lineTo(Wl.x + 48, Wl.y - 2);
  ctx.lineTo(Wl.x + 84, Wl.y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('The Old Well', Wl.x + 96, Wl.y + 30);
  ctx.fillStyle = '#7a5a34';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(state.water >= WATER_MAX
    ? 'Your can is full — happy watering!'
    : 'Click the well to refill your watering can.', Wl.x + 96, Wl.y + 52);
  ctx.fillStyle = '#2f6b3a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.water >= WATER_MAX ? 'FULL' : 'REFILL', Wl.x + Wl.w - 16, Wl.y + 30);
  ctx.textAlign = 'left';
  hot(Wl.x, Wl.y, Wl.w, Wl.h, 'well', null);
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawToast(ctx, state) {
  if (!state.toast) return;
  ctx.font = 'bold 15px system-ui, sans-serif';
  const w = ctx.measureText(state.toast).width + 32;
  const x = (W - w) / 2;
  const y = H - 44;
  ctx.fillStyle = 'rgba(58,42,26,0.92)';
  rr(ctx, x, y, w, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.textAlign = 'center';
  ctx.fillText(state.toast, W / 2, y + 21);
  ctx.textAlign = 'left';
}

function drawFestivalOverlay(ctx, state) {
  const f = state.festival;
  if (!f) return;
  ctx.fillStyle = 'rgba(30,20,8,0.6)';
  ctx.fillRect(0, 0, W, H);
  const x = 390;
  const y = 210;
  const w = 500;
  const h = 330;
  panel(ctx, x, y, w, h, '');
  ctx.fillStyle = GREEN;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Harvest Festival', W / 2, y + 56);
  ctx.textAlign = 'left';
  star(ctx, W / 2 - 150, y + 46, 12, GOLD);
  star(ctx, W / 2 + 150, y + 46, 12, GOLD);
  ctx.fillStyle = INK;
  ctx.font = '17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(f.won
    ? `You earned ${f.earned} coins — the festival goal is met!`
    : `You earned ${f.earned} of ${FESTIVAL_TARGET} coins — so close!`, W / 2, y + 100);
  ctx.fillText(f.won
    ? 'The village feasts on your harvest tonight.'
    : 'Plant smarter next season: bonus crops pay double.', W / 2, y + 126);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c96f3f';
  rr(ctx, x + 60, y + 170, 170, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Keep gardening', x + 145, y + 200);
  ctx.fillStyle = GREEN;
  rr(ctx, x + 270, y + 170, 170, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.fillText('Play again', x + 355, y + 200);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7a5a34';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Winter has begun — the garden keeps growing.', W / 2, y + 258);
  ctx.textAlign = 'left';
  hot(x + 60, y + 170, 170, 48, 'festivalKeep', null);
  hot(x + 270, y + 170, 170, 48, 'festivalAgain', null);
}

/** Draw the whole game frame. */
export function render(ctx, state, t) {
  hotspots.length = 0;
  // sky + grass backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#bfe3f0');
  sky.addColorStop(0.35, '#e8f3d8');
  sky.addColorStop(1, '#cfe8b0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // distant flower dots along the bottom edge
  for (let i = 0; i < 24; i += 1) {
    const fx = (i * 53 + 20) % W;
    const fy = 742 + ((i * 29) % 4);
    ctx.fillStyle = i % 3 === 0 ? '#f2b705' : i % 3 === 1 ? '#e58bb1' : '#fff6dd';
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  drawHeader(ctx, state);
  drawSeedPouch(ctx, state);
  drawToolBelt(ctx, state);
  drawHarvestBasket(ctx, state);
  // garden heading
  ctx.fillStyle = GREEN;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Garden Beds', LAYOUT.garden.x, 92);
  ctx.fillStyle = '#5a6b3a';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Watered beds grow overnight · dry beds wither after 2 days', LAYOUT.garden.x + 130, 91);
  for (let i = 0; i < COLS * ROWS; i += 1) drawPlot(ctx, state, i, t);
  drawWell(ctx, state);
  drawCalendar(ctx, state);
  drawFestivalPanel(ctx, state);
  drawLog(ctx, state);
  drawControls(ctx);
  drawParticles(ctx, state);
  // footer hints
  ctx.fillStyle = 'rgba(58,42,26,0.75)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a bed to use the selected tool  ·  1-4 tools  ·  Arrows/WASD move the cursor  ·  Enter acts  ·  N ends the day  ·  M mutes', W / 2, 772);
  ctx.textAlign = 'left';
  drawToast(ctx, state);
  drawFestivalOverlay(ctx, state);
}
