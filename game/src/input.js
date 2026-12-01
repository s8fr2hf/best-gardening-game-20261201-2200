// Keyboard and mouse: the gardener's hands. The canvas reports logical
// coordinates (the renderer scales the playfield to the window), and this
// module turns clicks and keys into tool choices and garden actions.
import { CROP_KEYS } from './config.js';
import { TOOL_CAN, TOOL_SEED, TOOL_TROWEL } from './state.js';

export const ACTION = {
  NONE: 0,
  PLANT: 1,
  WATER: 2,
  TEND: 3,
  HARVEST: 4,
  REFILL: 5,
};

/**
 * Wire up the canvas. `onAction(action, plotIndex)` is called for every
 * garden action; `onUi(name)` for toolbar buttons (next-day, sell, shop,
 * mute, restart); `onHover(x, y)` tracks the pointer for the cursor can.
 */
export function createInput(canvas, handlers) {
  const state = { x: -100, y: -100, down: false };
  const rect = () => canvas.getBoundingClientRect();
  const scale = () => {
    const r = rect();
    return { x: 1280 / r.width, y: 800 / r.height };
  };

  function toLogical(event) {
    const r = rect();
    const s = scale();
    return { x: (event.clientX - r.left) * s.x, y: (event.clientY - r.top) * s.y };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    state.x = p.x;
    state.y = p.y;
    handlers.onHover(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    state.x = -100;
    state.y = -100;
    handlers.onHover(-100, -100);
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    state.down = true;
    handlers.onClick(p.x, p.y);
  });
  canvas.addEventListener('mouseup', () => { state.down = false; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '5') {
      handlers.onTool(TOOL_SEED, CROP_KEYS[Number(key) - 1]);
    } else if (key === 'w' || key === '6') {
      handlers.onTool(TOOL_CAN);
    } else if (key === 'x' || key === '7') {
      handlers.onTool(TOOL_TROWEL);
    } else if (key === 'n' || key === 'enter') {
      handlers.onUi('next-day');
    } else if (key === 's') {
      handlers.onUi('sell');
    } else if (key === 'r') {
      handlers.onUi('refill');
    } else if (key === 'm') {
      handlers.onUi('mute');
    } else if (key === 'p' || key === ' ') {
      event.preventDefault();
      handlers.onUi('pause');
    }
  });

  return state;
}
