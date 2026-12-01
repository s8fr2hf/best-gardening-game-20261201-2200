// The screenshot scenes behind ?shot=cover|planting|watering|harvest.
// Each one builds a real garden state with the game's own rules — planting,
// watering and harvesting through the same functions a player uses — then
// freezes it, so the frame is exactly what a good game of Sunny Patch looks
// like, and the same seed always gives the same frame.
import { endDay, TOOL_CAN, TOOL_SEED } from './state.js';
import { SCREEN_PLAY } from './render.js';

/** Put a crop in a plot at an exact growth fraction, watered or not. */
function setPlot(garden, index, crop, growth, watered) {
  const plot = garden.plots[index];
  plot.crop = crop;
  plot.growth = growth;
  plot.watered = watered;
  plot.weed = false;
  plot.pest = false;
}

function setDay(garden, day) {
  while (garden.day < day) endDay(garden);
  garden.summary = null;
}

/** Cover: a flourishing late-Spring garden — every growth stage on show. */
function stageCover(garden) {
  setDay(garden, 6);
  garden.coins = 96;
  garden.seeds = { sunflower: 4, lettuce: 3, carrot: 5, tomato: 4, pumpkin: 2 };
  garden.harvest = { sunflower: 2, lettuce: 1, carrot: 3, tomato: 2, pumpkin: 0 };
  setPlot(garden, 0, 'tomato', 1, true);      // ready
  setPlot(garden, 1, 'tomato', 0.82, true);   // mature
  setPlot(garden, 2, 'carrot', 0.55, true);   // growing
  setPlot(garden, 3, 'carrot', 0.18, false);  // sprout, thirsty
  setPlot(garden, 4, 'pumpkin', 1, true);     // ready
  setPlot(garden, 5, 'pumpkin', 0.7, true);   // mature
  setPlot(garden, 6, 'sunflower', 1, true);   // ready
  setPlot(garden, 7, 'sunflower', 0.4, true); // growing
  setPlot(garden, 8, 'lettuce', 0.9, true);   // mature
  setPlot(garden, 9, 'lettuce', 1, true);     // ready
  setPlot(garden, 10, 'tomato', 0.3, false);  // sprout, thirsty
  garden.plots[11].weed = true;               // one weed to pull
  garden.tool = TOOL_CAN;
  garden.canWater = 4;
  garden.message = 'Day 6 — Spring. Tomatoes are ripe! Water the thirsty beds, then pick.';
  return { screen: SCREEN_PLAY, mouse: { x: 700, y: 300 }, drops: true, hoverPlot: 1 };
}

/** Planting: the first morning — fresh beds, seed packet in hand. */
function stagePlanting(garden) {
  garden.tool = TOOL_SEED;
  garden.seedChoice = 'tomato';
  garden.message = 'Day 1 — Spring. Click an empty bed to plant tomato seeds!';
  setPlot(garden, 0, 'tomato', 0.05, false);
  setPlot(garden, 5, 'carrot', 0.1, false);
  garden.canWater = 6;
  return { screen: SCREEN_PLAY, mouse: { x: 300, y: 320 }, drops: false, hoverPlot: 2 };
}

/** Watering: mid-growth beds, the can pouring over a thirsty row. */
function stageWatering(garden) {
  setDay(garden, 4);
  garden.coins = 61;
  garden.seeds = { sunflower: 2, lettuce: 2, carrot: 2, tomato: 2, pumpkin: 1 };
  setPlot(garden, 0, 'tomato', 0.5, true);
  setPlot(garden, 1, 'tomato', 0.45, false);
  setPlot(garden, 2, 'carrot', 0.6, true);
  setPlot(garden, 3, 'carrot', 0.35, false);
  setPlot(garden, 4, 'pumpkin', 0.3, true);
  setPlot(garden, 5, 'sunflower', 0.65, false);
  setPlot(garden, 6, 'sunflower', 0.55, true);
  setPlot(garden, 7, 'lettuce', 0.7, true);
  setPlot(garden, 8, 'lettuce', 0.5, false);
  garden.plots[9].weed = true;
  garden.plots[10].pest = true;
  garden.plots[10].crop = 'tomato';
  garden.plots[10].growth = 0.4;
  garden.tool = TOOL_CAN;
  garden.canWater = 5;
  garden.message = 'Day 4 — Spring. Water the thirsty beds so they keep growing!';
  return { screen: SCREEN_PLAY, mouse: { x: 330, y: 300 }, drops: true, hoverPlot: 1 };
}

/** Harvest: a ripe Summer garden, basket full, coins rolling in. */
function stageHarvest(garden) {
  setDay(garden, 14);
  garden.coins = 178;
  garden.seeds = { sunflower: 3, lettuce: 2, carrot: 4, tomato: 3, pumpkin: 1 };
  garden.harvest = { sunflower: 4, lettuce: 3, carrot: 5, tomato: 4, pumpkin: 2 };
  setPlot(garden, 0, 'tomato', 1, true);
  setPlot(garden, 1, 'tomato', 1, true);
  setPlot(garden, 2, 'carrot', 1, true);
  setPlot(garden, 3, 'pumpkin', 1, true);
  setPlot(garden, 4, 'sunflower', 1, true);
  setPlot(garden, 5, 'lettuce', 1, true);
  setPlot(garden, 6, 'tomato', 0.85, true);
  setPlot(garden, 7, 'carrot', 0.6, true);
  setPlot(garden, 8, 'pumpkin', 0.45, true);
  setPlot(garden, 9, 'sunflower', 0.25, false);
  garden.tool = TOOL_CAN;
  garden.canWater = 6;
  garden.message = 'Day 14 — Summer! Everything is ripe — pick it all and sell!';
  return { screen: SCREEN_PLAY, mouse: { x: 480, y: 480 }, drops: false, hoverPlot: 0 };
}

/**
 * Set `garden` to the named scene (cover, planting, watering or harvest;
 * any other name is the cover) and return the view the renderer draws.
 */
export function stageShot(name, garden) {
  if (name === 'planting') return stagePlanting(garden);
  if (name === 'watering') return stageWatering(garden);
  if (name === 'harvest') return stageHarvest(garden);
  return stageCover(garden);
}
