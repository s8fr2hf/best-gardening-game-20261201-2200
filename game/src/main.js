// Boot and the one loop: input is read every frame, the garden advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the weeds, pests and weather. ?shot=cover|planting|watering|
// harvest (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import {
  buySeeds, createGarden, endDay, harvestPlot, harvestCount, plantSeed,
  refillCan, sellHarvest, stepGarden, tendPlot, waterPlot,
  TOOL_CAN, TOOL_SEED, TOOL_TROWEL,
} from './state.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer, plotAt, sellButtonRect, shopRows, toolbarButtons,
  wellAt, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'sunny-patch-best-coins';
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const view = stageShot(name, garden);
  let painted = 0;
  function paint() {
    renderer.draw(garden, {
      screen: view.screen,
      hoverPlot: view.hoverPlot ?? -1,
      mouse: view.mouse ?? { x: -100, y: -100 },
      drops: view.drops ?? false,
      showSummary: false,
      best: 0,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let paused = false;
  let showSummary = false;
  let hoverPlot = -1;
  let mouse = { x: -100, y: -100 };
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    const fresh = createGarden(createRandom(Math.floor(Math.random() * 4294967296)));
    Object.assign(garden, fresh);
    accumulator = 0;
    showSummary = false;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest and sell.');
  }

  function useToolOnPlot(index) {
    if (garden.tool === TOOL_SEED) {
      if (plantSeed(garden, index)) audio.plant();
      else audio.error();
    } else if (garden.tool === TOOL_CAN) {
      if (garden.plots[index].crop && garden.plots[index].growth >= 1) {
        if (harvestPlot(garden, index)) audio.harvest();
      } else if (waterPlot(garden, index)) {
        audio.water();
      } else {
        audio.error();
      }
    } else if (garden.tool === TOOL_TROWEL) {
      if (tendPlot(garden, index)) audio.weed();
      else if (garden.plots[index].crop && garden.plots[index].growth >= 1) {
        if (harvestPlot(garden, index)) audio.harvest();
      } else audio.error();
    }
  }

  function clickToolbar(x, y) {
    for (const b of toolbarButtons(garden)) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.id.startsWith('seed:')) {
          garden.tool = TOOL_SEED;
          garden.seedChoice = b.crop;
          audio.plant();
        } else if (b.id === 'can') {
          garden.tool = TOOL_CAN;
          audio.water();
        } else if (b.id === 'trowel') {
          garden.tool = TOOL_TROWEL;
          audio.weed();
        } else if (b.id === 'next-day') {
          endDay(garden);
          showSummary = true;
          audio.day();
        } else if (b.id === 'sell') {
          if (sellHarvest(garden) > 0) audio.coin();
          else audio.error();
        }
        return true;
      }
    }
    return false;
  }

  function clickShop(x, y) {
    for (const row of shopRows()) {
      if (x >= row.x && x <= row.x + row.w && y >= row.y && y <= row.y + row.h) {
        if (buySeeds(garden, row.key)) audio.coin();
        else audio.error();
        return true;
      }
    }
    const r = sellButtonRect();
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      if (sellHarvest(garden) > 0) audio.coin();
      else audio.error();
      return true;
    }
    return false;
  }

  const input = createInput(canvas, {
    onHover(x, y) {
      mouse = { x, y };
      hoverPlot = plotAt(x, y);
    },
    onClick(x, y) {
      audio.unlock();
      if (screen === SCREEN_TITLE) { startGame(); return; }
      if (screen === SCREEN_OVER) { startGame(); return; }
      if (showSummary) { showSummary = false; garden.summary = null; return; }
      if (paused) return;
      if (wellAt(x, y)) {
        if (refillCan(garden)) audio.water();
        else audio.error();
        return;
      }
      if (clickToolbar(x, y)) return;
      if (clickShop(x, y)) return;
      const index = plotAt(x, y);
      if (index >= 0) useToolOnPlot(index);
    },
    onTool(tool, seedChoice) {
      garden.tool = tool;
      if (seedChoice) garden.seedChoice = seedChoice;
      audio.plant();
    },
    onUi(name) {
      if (name === 'pause') {
        paused = !paused;
        screen = paused ? SCREEN_PAUSED : SCREEN_PLAY;
      } else if (name === 'next-day') {
        if (screen === SCREEN_PLAY) {
          endDay(garden);
          showSummary = true;
          audio.day();
        }
      } else if (name === 'sell') {
        if (sellHarvest(garden) > 0) audio.coin();
      } else if (name === 'refill') {
        if (refillCan(garden)) audio.water();
      } else if (name === 'mute') {
        const muted = audio.toggleMute();
        announce(muted ? 'Sound off.' : 'Sound on.');
      }
    },
  });
  void input;

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY && !paused && !showSummary) {
      accumulator += dt;
      while (accumulator >= STEP) {
        stepGarden(garden, STEP);
        accumulator -= STEP;
      }
      if (garden.over) {
        screen = SCREEN_OVER;
        if (garden.coins > best) {
          best = garden.coins;
          saveBest(best);
        }
        announce(garden.won ? `Harvest festival! ${garden.coins} coins.` : `Year over. ${garden.coins} coins.`);
      }
      if (garden.summary && !showSummary) showSummary = true;
    }
    renderer.draw(garden, {
      screen,
      hoverPlot,
      mouse,
      drops: false,
      showSummary,
      best,
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
