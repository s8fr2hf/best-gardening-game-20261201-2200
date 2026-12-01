// Sunny Patch — tuning, crops and colours. One place for every number the
// garden runs on. The playfield is a fixed 1280x800 logical area; the
// renderer scales it to the window, so no rule depends on screen size.
export const FIELD = { width: 1280, height: 800 };

/** Fixed simulation step, in seconds. */
export const STEP = 1 / 60;

/** Seconds of real time in one garden day. */
export const DAY_SECONDS = 75;

/** Goal: reach this many coins before the last day ends. */
export const GOAL_COINS = 200;

/** Days in a season; Spring, Summer, Autumn, then the year ends. */
export const SEASONS = [
  { name: 'Spring', days: 10, growth: 1.0, tint: '#8fce6e' },
  { name: 'Summer', days: 10, growth: 1.25, tint: '#f2c14e' },
  { name: 'Autumn', days: 10, growth: 0.8, tint: '#e08a4e' },
];

/** Waterings one full can holds. */
export const CAN_CAPACITY = 6;

/** Coins the gardener starts with. */
export const START_COINS = 40;

/** The crops. days = days of watered growth to ripen; sell = coins per crop. */
export const CROPS = {
  sunflower: { name: 'Sunflower', days: 2, seedCost: 3, sell: 8, seed: 2, colour: '#f7c948', fruit: '#f7c948' },
  lettuce: { name: 'Lettuce', days: 2, seedCost: 3, sell: 7, seed: 2, colour: '#7dc383', fruit: '#8fd694' },
  carrot: { name: 'Carrot', days: 3, seedCost: 4, sell: 11, seed: 3, colour: '#e8823a', fruit: '#e8823a' },
  tomato: { name: 'Tomato', days: 4, seedCost: 5, sell: 15, seed: 3, colour: '#d94f3d', fruit: '#e0574a' },
  pumpkin: { name: 'Pumpkin', days: 5, seedCost: 7, sell: 22, seed: 1, colour: '#e8912d', fruit: '#ef9b32' },
};
export const CROP_KEYS = ['sunflower', 'lettuce', 'carrot', 'tomato', 'pumpkin'];

/** Garden geometry: 3 beds, 4 plots each. */
export const BEDS = 3;
export const PLOTS_PER_BED = 4;
export const BED = { x: 24, y: 72, w: 786, h: 168, gap: 14 };
export const PLOT = { w: 180, h: 148, gap: 14 };

/** The well the can refills from, in garden coordinates (beside bed 1). */
export const WELL = { x: 853, y: 160, r: 38 };

export const PALETTE = {
  sky: '#bfe3ee',
  grass: '#7cbf5e',
  grassDark: '#6aad4f',
  header: '#3f6b2f',
  headerText: '#fffbe8',
  soil: '#6b4a2f',
  soilDry: '#7a5a3c',
  soilWet: '#4e3423',
  bedWood: '#8a5a33',
  panel: '#fff8e6',
  panelEdge: '#c9a86a',
  ink: '#2e3a24',
  muted: '#6b7a5e',
  gold: '#f2b705',
  button: '#5da24a',
  buttonEdge: '#3f6b2f',
  danger: '#c0392b',
  water: '#4aa8dd',
};
