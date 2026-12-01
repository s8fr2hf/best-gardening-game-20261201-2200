// The garden itself: plots, seeds, water, weeds, pests, days and seasons.
// No drawing here, only rules, so the same state can be played live or
// staged for a screenshot.
import {
  BEDS, PLOTS_PER_BED, CAN_CAPACITY, CROPS, CROP_KEYS,
  DAY_SECONDS, GOAL_COINS, SEASONS, START_COINS,
} from './config.js';
import { pick } from './random.js';

export const TOOL_SEED = 'seed';
export const TOOL_CAN = 'can';
export const TOOL_TROWEL = 'trowel';

/** Growth stage of a plot: 0 sprout, 1 growing, 2 mature, 3 ready to pick. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 3;
  return Math.min(2, Math.floor(plot.growth * 3));
}

export function seasonOf(day) {
  let d = day;
  for (let i = 0; i < SEASONS.length; i += 1) {
    if (d <= SEASONS[i].days) return { index: i, season: SEASONS[i], dayInSeason: d };
    d -= SEASONS[i].days;
  }
  return { index: SEASONS.length - 1, season: SEASONS[SEASONS.length - 1], dayInSeason: SEASONS[SEASONS.length - 1].days };
}

export function totalDays() {
  return SEASONS.reduce((sum, s) => sum + s.days, 0);
}

export function createGarden(rand) {
  const plots = [];
  for (let i = 0; i < BEDS * PLOTS_PER_BED; i += 1) {
    plots.push({ crop: null, growth: 0, watered: false, weed: false, pest: false });
  }
  const seeds = {};
  for (const key of CROP_KEYS) seeds[key] = CROPS[key].seed;
  return {
    rand,
    day: 1,
    dayTime: 0,
    coins: START_COINS,
    seeds,
    harvest: {},
    plots,
    tool: TOOL_CAN,
    seedChoice: 'tomato',
    canWater: CAN_CAPACITY,
    harvestedToday: 0,
    earnedToday: 0,
    weedsPulledToday: 0,
    over: false,
    won: false,
    summary: null,
    message: 'Welcome to Sunny Patch! Plant seeds, water them, harvest at sundown.',
    messageTime: 0,
  };
}

/** Tell the gardener something for a few seconds. */
export function say(garden, text) {
  garden.message = text;
  garden.messageTime = 5;
}

function seasonGrowth(garden) {
  return seasonOf(garden.day).season.growth;
}

/** Advance the garden by `dt` seconds of real time. */
export function stepGarden(garden, dt) {
  if (garden.over) return;
  garden.dayTime += dt;
  if (garden.messageTime > 0) garden.messageTime -= dt;
  for (const plot of garden.plots) {
    if (!plot.crop || plot.growth >= 1) continue;
    if (plot.watered && !plot.weed && !plot.pest) {
      plot.growth += (dt / DAY_SECONDS / CROPS[plot.crop].days) * seasonGrowth(garden);
      if (plot.growth > 1) plot.growth = 1;
    }
  }
  if (garden.dayTime >= DAY_SECONDS) endDay(garden);
}

function maybeTrouble(garden) {
  const empty = garden.plots.filter((p) => !p.crop && !p.weed);
  if (empty.length > 0 && garden.rand() < 0.55) {
    pick(garden.rand, empty).weed = true;
  }
  const growing = garden.plots.filter((p) => p.crop && p.growth < 1 && !p.pest);
  if (growing.length > 0 && garden.rand() < 0.35) {
    pick(garden.rand, growing).pest = true;
    say(garden, 'Aphids! Click the pest with the trowel to shoo them away.');
  }
}

/** Close the day out: dry the soil, spawn trouble, roll the season on. */
export function endDay(garden) {
  if (garden.over) return;
  garden.summary = {
    day: garden.day,
    harvested: garden.harvestedToday,
    earned: garden.earnedToday,
    weeds: garden.weedsPulledToday,
    coins: garden.coins,
  };
  garden.harvestedToday = 0;
  garden.earnedToday = 0;
  garden.weedsPulledToday = 0;
  for (const plot of garden.plots) plot.watered = false;
  maybeTrouble(garden);
  garden.day += 1;
  garden.dayTime = 0;
  if (garden.day > totalDays()) {
    garden.over = true;
    garden.won = garden.coins >= GOAL_COINS;
    say(garden, garden.won
      ? `Harvest festival! ${garden.coins} coins — the garden fed the village.`
      : `The year is over with ${garden.coins} coins. The goal was ${GOAL_COINS} — try again!`);
    return;
  }
  const s = seasonOf(garden.day);
  say(garden, s.dayInSeason === 1
    ? `${s.season.name} has arrived! Growth is ${s.season.growth > 1 ? 'faster' : s.season.growth < 1 ? 'slower' : 'steady'} now.`
    : `Day ${garden.day} — ${s.season.name}. Water what you planted!`);
}

/** Plant the chosen seed in a plot. Returns true when something happened. */
export function plantSeed(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || plot.crop) return false;
  const key = garden.seedChoice;
  if (garden.seeds[key] <= 0) {
    say(garden, `Out of ${CROPS[key].name} seeds — buy more in the seed shop!`);
    return false;
  }
  garden.seeds[key] -= 1;
  plot.crop = key;
  plot.growth = 0;
  plot.watered = false;
  plot.weed = false;
  plot.pest = false;
  say(garden, `${CROPS[key].name} planted. Water it so it grows!`);
  return true;
}

/** Water a plot with the can. Returns true when water was poured. */
export function waterPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !plot.crop) return false;
  if (garden.canWater <= 0) {
    say(garden, 'The can is empty — click the well to refill it!');
    return false;
  }
  if (plot.watered) {
    say(garden, 'That bed is already watered today.');
    return false;
  }
  garden.canWater -= 1;
  plot.watered = true;
  return true;
}

/** Pull a weed, or shoo a pest, with the trowel. */
export function tendPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot) return false;
  if (plot.pest) {
    plot.pest = false;
    garden.weedsPulledToday += 1;
    say(garden, 'Aphids shooed away — the crop can breathe again.');
    return true;
  }
  if (plot.weed) {
    plot.weed = false;
    garden.weedsPulledToday += 1;
    say(garden, 'Weed pulled. The beds stay tidy.');
    return true;
  }
  return false;
}

/** Pick a ripe crop into the basket. Returns true when harvested. */
export function harvestPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !plot.crop || plot.growth < 1) return false;
  const key = plot.crop;
  garden.harvest[key] = (garden.harvest[key] ?? 0) + 1;
  garden.harvestedToday += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  say(garden, `${CROPS[key].name} harvested! Sell it from the basket, or keep picking.`);
  return true;
}

/** Sell everything in the basket for coins. */
export function sellHarvest(garden) {
  let earned = 0;
  let count = 0;
  for (const key of CROP_KEYS) {
    const n = garden.harvest[key] ?? 0;
    if (n > 0) {
      earned += n * CROPS[key].sell;
      count += n;
      garden.harvest[key] = 0;
    }
  }
  if (count === 0) {
    say(garden, 'The basket is empty — harvest something ripe first!');
    return 0;
  }
  garden.coins += earned;
  garden.earnedToday += earned;
  say(garden, `Sold ${count} crops for ${earned} coins!`);
  return earned;
}

/** Buy one packet of seeds. Returns true when bought. */
export function buySeeds(garden, key) {
  const crop = CROPS[key];
  if (garden.coins < crop.seedCost) {
    say(garden, `Not enough coins for ${crop.name} seeds (${crop.seedCost} coins).`);
    return false;
  }
  garden.coins -= crop.seedCost;
  garden.seeds[key] += 1;
  return true;
}

/** Refill the watering can at the well. */
export function refillCan(garden) {
  if (garden.canWater >= CAN_CAPACITY) {
    say(garden, 'The can is already full.');
    return false;
  }
  garden.canWater = CAN_CAPACITY;
  say(garden, 'Can refilled at the well — splash!');
  return true;
}

export function harvestCount(garden) {
  return CROP_KEYS.reduce((sum, k) => sum + (garden.harvest[k] ?? 0), 0);
}

export function ripeCount(garden) {
  return garden.plots.filter((p) => p.crop && p.growth >= 1).length;
}
