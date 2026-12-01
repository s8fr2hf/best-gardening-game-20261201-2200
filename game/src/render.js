// Everything the eye sees: the garden, the crops, the calendar, the shop,
// the basket, the toolbar and the watering can that follows the mouse.
// All drawing is plain canvas shapes — no image files, no network.
import {
  BED, BEDS, PLOTS_PER_BED, PLOT, CAN_CAPACITY, CROPS, CROP_KEYS,
  DAY_SECONDS, FIELD, GOAL_COINS, PALETTE, SEASONS, WELL,
} from './config.js';
import { harvestCount, ripeCount, seasonOf, stageOf, totalDays } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SIDEBAR = { x: 896, w: 360 };
const TOOLBAR = { y: 656, h: 136 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  const x = BED.x + 12 + col * (PLOT.w + PLOT.gap);
  const y = BED.y + bed * (BED.h + BED.gap) + 14;
  return { x, y, w: PLOT.w, h: PLOT.h };
}

export function plotAt(x, y) {
  for (let i = 0; i < BEDS * PLOTS_PER_BED; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function wellAt(x, y) {
  const dx = x - WELL.x;
  const dy = y - WELL.y;
  return dx * dx + dy * dy <= WELL.r * WELL.r;
}

/** Toolbar buttons, laid out left to right; each has an id and a rect. */
export function toolbarButtons(garden) {
  const buttons = [];
  let x = 24;
  for (const key of CROP_KEYS) {
    buttons.push({ id: `seed:${key}`, x, y: TOOLBAR.y + 8, w: 104, h: 120, crop: key });
    x += 112;
  }
  buttons.push({ id: 'can', x, y: TOOLBAR.y + 8, w: 104, h: 120 });
  x += 112;
  buttons.push({ id: 'trowel', x, y: TOOLBAR.y + 8, w: 104, h: 120 });
  x += 124;
  buttons.push({ id: 'next-day', x, y: TOOLBAR.y + 8, w: 150, h: 120 });
  x += 162;
  buttons.push({ id: 'sell', x, y: TOOLBAR.y + 8, w: 120, h: 120 });
  return buttons;
}

/** Sidebar shop rows, for click handling. */
export function shopRows() {
  const rows = [];
  CROP_KEYS.forEach((key, i) => {
    rows.push({ key, x: SIDEBAR.x + 12, y: 292 + i * 32, w: 336, h: 28 });
  });
  return rows;
}

export function sellButtonRect() {
  return { x: SIDEBAR.x + 12, y: 556, w: 336, h: 32 };
}

function drawCrop(ctx, key, stage, x, y, s) {
  const crop = CROPS[key];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3f6b2f';
  if (stage === 0) {
    // Sprout: two small leaves.
    ctx.fillStyle = '#7dc383';
    ctx.beginPath(); ctx.ellipse(-8, -4, 9, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -4, 9, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4e8a4a';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.stroke();
  } else if (stage === 1) {
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.ellipse(-12, -8, 12, 6, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -8, 12, 6, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.stroke();
    ctx.fillStyle = '#7dc383';
    ctx.beginPath(); ctx.ellipse(0, -28, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    ctx.fillStyle = '#4e8a4a';
    ctx.beginPath(); ctx.ellipse(-16, -12, 15, 7, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(16, -12, 15, 7, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke();
    ctx.fillStyle = '#a8d88a';
    ctx.beginPath(); ctx.ellipse(0, -42, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Buds: small pale dots of the fruit colour.
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.arc(-10, -30, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -34, 4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    drawRipeCrop(ctx, key, crop);
  }
  ctx.restore();
}

function drawRipeCrop(ctx, key, crop) {
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3f6b2f';
  if (key === 'sunflower') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.stroke();
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.ellipse(-12, -24, 12, 6, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -30, 12, 6, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7c948';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 20, -56 + Math.sin(a) * 20, 9, 5, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(0, -56, 13, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'lettuce') {
    ctx.fillStyle = '#8fd694';
    ctx.beginPath(); ctx.arc(-12, -10, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -10, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -20, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.arc(0, -22, 7, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'carrot') {
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-8, -30); ctx.lineTo(-2, -28); ctx.lineTo(0, -36); ctx.lineTo(3, -27); ctx.lineTo(9, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8823a';
    ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(10, -6); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
  } else if (key === 'tomato') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44); ctx.stroke();
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.ellipse(-13, -18, 13, 6, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, -26, 13, 6, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(-9, -34, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, -40, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1, -22, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(-11, -37, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -43, 2.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Pumpkin: a big round fruit on a vine.
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-20, -14, -34, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -14, 34, -6); ctx.stroke();
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.ellipse(-18, -10, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18, -10, 10, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(0, -16, 24, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c96f1e';
    ctx.beginPath(); ctx.moveTo(-8, -32); ctx.quadraticCurveTo(-10, -16, -8, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -32); ctx.quadraticCurveTo(10, -16, 8, 0); ctx.stroke();
  }
}

function drawCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4aa8dd';
  rr(ctx, -26, -16, 44, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#3a8ab8';
  ctx.fillRect(-26, 8, 44, 6);
  // Spout.
  ctx.strokeStyle = '#3a8ab8';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(16, -8); ctx.lineTo(38, -22); ctx.stroke();
  ctx.fillStyle = '#4aa8dd';
  ctx.beginPath(); ctx.arc(40, -24, 6, 0, Math.PI * 2); ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2f6f96';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-28, -2, 12, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#7cc7ee';
  ctx.fillRect(-20, -12, 26, 5);
  ctx.restore();
}

function drawDrops(ctx, x, y) {
  ctx.fillStyle = '#4aa8dd';
  for (let i = 0; i < 5; i += 1) {
    const dx = (i - 2) * 12;
    const dy = (i % 2) * 14;
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy, 3.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth || window.innerWidth;
    const ch = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    const s = Math.min(canvas.width / W, canvas.height / H);
    ctx.setTransform(s, 0, 0, s, (canvas.width - W * s) / 2, (canvas.height - H * s) / 2);
  }

  function panel(x, y, w, h, title) {
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (title) {
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(title, x + 14, y + 24);
    }
  }

  function drawHeader(garden) {
    ctx.fillStyle = PALETTE.header;
    ctx.fillRect(0, 0, W, 60);
    const s = seasonOf(garden.day);
    ctx.fillStyle = PALETTE.headerText;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('☀ Sunny Patch', 24, 38);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Day ${garden.day} of ${totalDays()}  ·  ${s.season.name} (day ${s.dayInSeason} of ${s.season.days})`, 280, 37);
    // Day progress sun.
    const frac = garden.dayTime / DAY_SECONDS;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(ctx, 640, 22, 130, 10, 5); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(640 + 130 * frac, 27, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.headerText;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('daylight', 640, 52);
    // Coins and goal.
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(830, 28, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6d00';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('¢', 830, 32);
    ctx.fillStyle = PALETTE.headerText;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`${garden.coins} coins`, 952, 36);
    // Goal bar.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(ctx, 970, 20, 150, 14, 7); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    rr(ctx, 970, 20, 150 * Math.min(1, garden.coins / GOAL_COINS), 14, 7); ctx.fill();
    ctx.fillStyle = PALETTE.headerText;
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`goal ${GOAL_COINS}`, 1130, 33);
    ctx.textAlign = 'left';
  }

  function drawCalendar(garden) {
    const x = SIDEBAR.x;
    const y = 72;
    panel(x, y, SIDEBAR.w, 174, 'Season calendar');
    const s = seasonOf(garden.day);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`${s.season.name}  ·  growth ×${s.season.growth}`, x + 14, y + 48);
    // Ten day cells, two rows of five.
    for (let d = 1; d <= s.season.days; d += 1) {
      const col = (d - 1) % 5;
      const row = Math.floor((d - 1) / 5);
      const cx = x + 16 + col * 66;
      const cy = y + 62 + row * 48;
      const isToday = d === s.dayInSeason;
      const passed = d < s.dayInSeason;
      ctx.fillStyle = isToday ? '#ffd94d' : passed ? '#d8e8c8' : '#ffffff';
      rr(ctx, cx, cy, 58, 40, 8);
      ctx.fill();
      ctx.strokeStyle = isToday ? '#c98a00' : PALETTE.panelEdge;
      ctx.lineWidth = isToday ? 3 : 1.5;
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(d), cx + 29, cy + 26);
      if (passed) {
        ctx.fillStyle = '#5da24a';
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText('✓', cx + 46, cy + 14);
      }
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px system-ui, sans-serif';
    const next = SEASONS[(s.index + 1) % SEASONS.length];
    ctx.fillText(`Next: ${next.name} — ${next.growth > 1 ? 'crops grow faster' : next.growth < 1 ? 'crops grow slower' : 'steady growth'}`, x + 14, y + 164);
  }

  function drawShop(garden) {
    const x = SIDEBAR.x;
    const y = 258;
    panel(x, y, SIDEBAR.w, 194, 'Seed shop  ·  click to buy');
    CROP_KEYS.forEach((key, i) => {
      const crop = CROPS[key];
      const ry = y + 34 + i * 32;
      ctx.fillStyle = crop.colour;
      ctx.beginPath(); ctx.arc(x + 26, ry + 11, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`${crop.name}  ×${garden.seeds[key]}`, x + 42, ry + 16);
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`${crop.days}d · sells ${crop.sell}¢`, x + 178, ry + 16);
      const afford = garden.coins >= crop.seedCost;
      ctx.fillStyle = afford ? PALETTE.button : '#b9c4ae';
      rr(ctx, x + 282, ry, 62, 26, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${crop.seedCost}¢ buy`, x + 313, ry + 18);
      ctx.textAlign = 'left';
    });
  }

  function drawBasket(garden) {
    const x = SIDEBAR.x;
    const y = 464;
    panel(x, y, SIDEBAR.w, 136, 'Harvest basket');
    const total = harvestCount(garden);
    if (total === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText('Empty — pick a ripe crop to fill it.', x + 14, y + 62);
    } else {
      let bx = x + 16;
      for (const key of CROP_KEYS) {
        const n = garden.harvest[key] ?? 0;
        if (n === 0) continue;
        ctx.fillStyle = CROPS[key].colour;
        ctx.beginPath(); ctx.arc(bx + 10, y + 56, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.ink;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.fillText(`×${n}`, bx + 24, y + 61);
        bx += 64;
      }
      const value = CROP_KEYS.reduce((sum, k) => sum + (garden.harvest[k] ?? 0) * CROPS[k].sell, 0);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`Worth ${value}¢ when sold`, x + 14, y + 88);
    }
    const r = sellButtonRect();
    ctx.fillStyle = total > 0 ? PALETTE.button : '#b9c4ae';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(total > 0 ? `Sell harvest  (${total} crops)` : 'Sell harvest', r.x + r.w / 2, r.y + 22);
    ctx.textAlign = 'left';
  }

  function drawGoal(garden) {
    const x = SIDEBAR.x;
    panel(x, 612, SIDEBAR.w, 36, null);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Festival goal: ${garden.coins} / ${GOAL_COINS} coins  ·  ${ripeCount(garden)} ripe`, x + 14, 635);
  }

  function drawPlot(garden, index, hover) {
    const r = plotRect(index);
    const plot = garden.plots[index];
    // Wooden bed frame.
    ctx.fillStyle = PALETTE.bedWood;
    rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
    ctx.fill();
    ctx.fillStyle = plot.watered ? PALETTE.soilWet : PALETTE.soilDry;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    // Soil furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    for (let f = 1; f < 4; f += 1) {
      ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + (r.h / 4) * f); ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * f); ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h - 22;
    if (plot.crop) {
      const stage = stageOf(plot);
      drawCrop(ctx, plot.crop, stage, cx, cy, 1.15);
      // Growth bar.
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      rr(ctx, r.x + 14, r.y + r.h - 12, r.w - 28, 6, 3); ctx.fill();
      ctx.fillStyle = stage === 3 ? '#ffd94d' : '#8fd694';
      rr(ctx, r.x + 14, r.y + r.h - 12, (r.w - 28) * plot.growth, 6, 3); ctx.fill();
      if (stage === 3) {
        ctx.fillStyle = '#7a4a21';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ READY ★', cx, r.y + 18);
        ctx.textAlign = 'left';
      } else if (!plot.watered && !plot.pest) {
        ctx.fillStyle = '#fff8e6';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('thirsty — water me', cx, r.y + 18);
        ctx.textAlign = 'left';
      }
      if (plot.pest) {
        ctx.fillStyle = '#c0392b';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('🐛 aphids!', r.x + r.w - 8, r.y + 20);
        ctx.textAlign = 'left';
      }
    } else if (plot.weed) {
      ctx.fillStyle = '#3f6b2f';
      ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx - 8, cy - 34); ctx.lineTo(cx, cy - 8); ctx.lineTo(cx + 8, cy - 36); ctx.lineTo(cx + 16, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff8e6';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('weed — pull it!', cx, r.y + 18);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = 'rgba(255,248,230,0.55)';
      ctx.font = '15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', cx, cy - 8);
      ctx.textAlign = 'left';
    }
    if (hover === index) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
      ctx.stroke();
    }
  }

  function drawWell(garden) {
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.arc(WELL.x, WELL.y, WELL.r + 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4aa8dd';
    ctx.beginPath(); ctx.arc(WELL.x, WELL.y, WELL.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7cc7ee';
    ctx.beginPath(); ctx.ellipse(WELL.x - 12, WELL.y - 10, 16, 8, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WELL', WELL.x, WELL.y + WELL.r + 20);
    ctx.fillText('click to refill', WELL.x, WELL.y + WELL.r + 37);
    ctx.textAlign = 'left';
  }

  function drawToolbar(garden) {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(0, TOOLBAR.y, W, TOOLBAR.h);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, TOOLBAR.y, W, 2);
    const buttons = toolbarButtons(garden);
    for (const b of buttons) {
      let selected = false;
      let label = '';
      let sub = '';
      if (b.id.startsWith('seed:')) {
        const key = b.crop;
        selected = garden.tool === 'seed' && garden.seedChoice === key;
        label = CROPS[key].name;
        sub = `×${garden.seeds[key]}  ·  key ${CROP_KEYS.indexOf(key) + 1}`;
        ctx.fillStyle = selected ? '#fff3c4' : PALETTE.panel;
        rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
        ctx.strokeStyle = selected ? '#c98a00' : PALETTE.panelEdge;
        ctx.lineWidth = selected ? 3 : 2; ctx.stroke();
        ctx.fillStyle = CROPS[key].colour;
        ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + 34, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.ink;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, b.x + b.w / 2, b.y + 72);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText(sub, b.x + b.w / 2, b.y + 92);
        ctx.fillText(`seed ${CROPS[key].seedCost}¢`, b.x + b.w / 2, b.y + 110);
        ctx.textAlign = 'left';
      } else if (b.id === 'can') {
        selected = garden.tool === 'can';
        ctx.fillStyle = selected ? '#d6ecff' : PALETTE.panel;
        rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
        ctx.strokeStyle = selected ? '#2f6f96' : PALETTE.panelEdge;
        ctx.lineWidth = selected ? 3 : 2; ctx.stroke();
        drawCan(ctx, b.x + b.w / 2, b.y + 40, 1.1, -0.15);
        ctx.fillStyle = PALETTE.ink;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Watering can', b.x + b.w / 2, b.y + 78);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText(`${garden.canWater}/${CAN_CAPACITY} water  ·  W`, b.x + b.w / 2, b.y + 98);
        // Water level bar.
        ctx.fillStyle = '#cfe8f7';
        rr(ctx, b.x + 18, b.y + 106, b.w - 36, 8, 4); ctx.fill();
        ctx.fillStyle = '#4aa8dd';
        rr(ctx, b.x + 18, b.y + 106, (b.w - 36) * (garden.canWater / CAN_CAPACITY), 8, 4); ctx.fill();
        ctx.textAlign = 'left';
      } else if (b.id === 'trowel') {
        selected = garden.tool === 'trowel';
        ctx.fillStyle = selected ? '#ffe9d6' : PALETTE.panel;
        rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
        ctx.strokeStyle = selected ? '#c96f1e' : PALETTE.panelEdge;
        ctx.lineWidth = selected ? 3 : 2; ctx.stroke();
        ctx.fillStyle = '#8a5a33';
        ctx.beginPath(); ctx.moveTo(b.x + 52, b.y + 18); ctx.lineTo(b.x + 66, b.y + 52); ctx.lineTo(b.x + 58, b.y + 56); ctx.lineTo(b.x + 44, b.y + 22); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c9a86a';
        ctx.fillRect(b.x + 48, b.y + 50, 8, 22);
        ctx.fillStyle = PALETTE.ink;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Trowel', b.x + b.w / 2, b.y + 88);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText('weeds · X', b.x + b.w / 2, b.y + 108);
        ctx.textAlign = 'left';
      } else if (b.id === 'next-day') {
        ctx.fillStyle = PALETTE.button;
        rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('☀ End Day', b.x + b.w / 2, b.y + 52);
        ctx.font = '14px system-ui, sans-serif';
        ctx.fillText('sleep till tomorrow', b.x + b.w / 2, b.y + 78);
        ctx.fillText('(key N)', b.x + b.w / 2, b.y + 100);
        ctx.textAlign = 'left';
      } else if (b.id === 'sell') {
        ctx.fillStyle = '#8a6d3b';
        rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Sell', b.x + b.w / 2, b.y + 52);
        ctx.font = '14px system-ui, sans-serif';
        ctx.fillText('basket → coins', b.x + b.w / 2, b.y + 78);
        ctx.fillText('(key S)', b.x + b.w / 2, b.y + 100);
        ctx.textAlign = 'left';
      }
    }
  }

  function drawMessage(garden) {
    ctx.fillStyle = '#fff8e6';
    rr(ctx, 24, 616, 848, 32, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(garden.message, 36, 637);
  }

  function drawCanCursor(garden, view) {
    if (garden.tool !== 'can' || view.mouse.x < 0) return;
    drawCan(ctx, view.mouse.x, view.mouse.y - 8, 0.9, -0.35);
    if (view.drops) drawDrops(ctx, view.mouse.x + 30, view.mouse.y + 26);
  }

  function drawSummary(garden) {
    const s = garden.summary;
    if (!s) return;
    ctx.fillStyle = 'rgba(30,40,20,0.55)';
    ctx.fillRect(0, 0, W, H);
    panel(390, 220, 500, 330, `Day ${s.day} — sundown report`);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`🌻 Harvested today: ${s.harvested} crops`, 420, 300);
    ctx.fillText(`💰 Earned today: ${s.earned} coins`, 420, 336);
    ctx.fillText(`🌿 Weeds & pests cleared: ${s.weeds}`, 420, 372);
    ctx.fillText(`🪙 Coins in pocket: ${s.coins}`, 420, 408);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Click anywhere to start the next day.', 420, 452);
    ctx.fillStyle = PALETTE.button;
    rr(ctx, 540, 478, 200, 44, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Next day →', 640, 506);
    ctx.textAlign = 'left';
  }

  function drawOver(garden, best) {
    ctx.fillStyle = 'rgba(30,40,20,0.6)';
    ctx.fillRect(0, 0, W, H);
    panel(340, 200, 600, 360, garden.won ? '🎉 Harvest Festival!' : 'The year is over');
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(garden.won
      ? `You grew ${garden.coins} coins — the village feasts!`
      : `You grew ${garden.coins} coins. The goal was ${GOAL_COINS}.`, 380, 300);
    ctx.fillText(`Best garden so far: ${Math.max(best, garden.coins)} coins`, 380, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press Enter or click to plant a new year.', 380, 390);
    ctx.fillStyle = PALETTE.button;
    rr(ctx, 520, 440, 240, 48, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Play again', 640, 470);
    ctx.textAlign = 'left';
  }

  function drawTitle(garden) {
    ctx.fillStyle = PALETTE.sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 520, W, 280);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(1120, 120, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f6b2f';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☀ Sunny Patch', 640, 210);
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText('Grow a garden, fill the basket, feed the village.', 640, 260);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = '#4a5a3a';
    ctx.fillText('Plant seeds  ·  Water with the can  ·  Pull weeds, shoo aphids  ·  Harvest & sell', 640, 310);
    ctx.fillText('Reach 200 coins in 30 days, across Spring, Summer and Autumn.', 640, 340);
    ctx.fillStyle = PALETTE.button;
    rr(ctx, 490, 390, 300, 64, 14); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Click to start digging', 640, 430);
    ctx.fillStyle = '#4a5a3a';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Mouse to plant, water and pick  ·  Keys 1–5 seeds, W can, X trowel, N next day, S sell', 640, 500);
    ctx.textAlign = 'left';
    // A few decorative crops along the bottom.
    drawCrop(ctx, 'sunflower', 3, 180, 700, 1.6);
    drawCrop(ctx, 'tomato', 3, 420, 700, 1.6);
    drawCrop(ctx, 'pumpkin', 3, 860, 700, 1.6);
    drawCrop(ctx, 'carrot', 3, 1100, 700, 1.6);
  }

  function draw(garden, view) {
    fit();
    if (view.screen === SCREEN_TITLE) {
      drawTitle(garden);
      return;
    }
    // Sky and grass.
    ctx.fillStyle = PALETTE.sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 64, W, H - 64);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 173) % W;
      const gy = 90 + ((i * 97) % 520);
      ctx.beginPath(); ctx.ellipse(gx, gy, 14, 5, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    drawHeader(garden);
    for (let i = 0; i < garden.plots.length; i += 1) drawPlot(garden, i, view.hoverPlot);
    drawWell(garden);
    drawCalendar(garden);
    drawShop(garden);
    drawBasket(garden);
    drawGoal(garden);
    drawMessage(garden);
    drawToolbar(garden);
    drawCanCursor(garden, view);
    if (view.screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(30,40,20,0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused — press P to keep digging', 640, 400);
      ctx.textAlign = 'left';
    }
    if (view.showSummary) drawSummary(garden);
    if (view.screen === SCREEN_OVER) drawOver(garden, view.best ?? 0);
  }

  return { draw, fit };
}
