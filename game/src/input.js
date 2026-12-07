// Mouse and keyboard for the cottage: click to walk or use a hotspot, arrows or WASD
// to walk, E to use the nearest hotspot, Tab to cycle them, Space or Enter to advance
// dialogue, Esc to pause or drop the held item, M to mute.
//
// The canvas is drawn at a fixed 1280x720 and scaled to the window, so every pointer
// position is mapped back into scene space before it is used.
import { FLOOR_Y, HOTSPOTS, HOTSPOT_ORDER, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_NEXT_HOTSPOT = 8;
export const ACTION_USE_NEAREST = 16;

const INVENTORY_Y = 636;
const INVENTORY_H = 66;
const SLOT_W = 96;

export function createInput(canvas, world) {
  let actions = 0;
  let mouse = { x: VIEW_WIDTH / 2, y: FLOOR_Y, inside: false };
  let clicked = null;
  let inventoryClick = -1;
  const keys = new Set();

  function toScene(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW_WIDTH, rect.height / VIEW_HEIGHT);
    const offsetX = (rect.width - VIEW_WIDTH * scale) / 2;
    const offsetY = (rect.height - VIEW_HEIGHT * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  function inventorySlotAt(x, y) {
    if (y < INVENTORY_Y || y > INVENTORY_Y + INVENTORY_H) return -1;
    const count = world.state.inventory.length;
    const startX = (VIEW_WIDTH - count * SLOT_W) / 2;
    if (x < startX || x > startX + count * SLOT_W) return -1;
    return Math.floor((x - startX) / SLOT_W);
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toScene(event);
    mouse = { x: p.x, y: p.y, inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toScene(event);
    mouse = { x: p.x, y: p.y, inside: true };
    if (event.button === 2) {
      world.state.selected = null;
      return;
    }
    const slot = inventorySlotAt(p.x, p.y);
    if (slot >= 0) {
      inventoryClick = slot;
      return;
    }
    clicked = p;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
    if (event.code === 'Tab') {
      event.preventDefault();
      actions |= ACTION_NEXT_HOTSPOT;
    }
    if (event.code === 'KeyE') actions |= ACTION_USE_NEAREST;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  function direction() {
    let d = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) d -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) d += 1;
    return d;
  }

  function takeActions() {
    const a = actions;
    actions = 0;
    return a;
  }

  function takeClick() {
    const c = clicked;
    clicked = null;
    return c;
  }

  function takeInventoryClick() {
    const slot = inventoryClick;
    inventoryClick = -1;
    return slot;
  }

  function hoveredHotspot() {
    if (!mouse.inside) return null;
    return world.hotspotAt(mouse.x, mouse.y);
  }

  // The hotspot whose centre is nearest Wren, so E always reaches something sensible.
  function nearestHotspot() {
    const x = world.state.wren.x;
    let best = null;
    let bestDist = Infinity;
    for (const id of HOTSPOT_ORDER) {
      const h = HOTSPOTS[id];
      const dist = Math.abs(h.x + h.w / 2 - x);
      if (dist < bestDist) {
        bestDist = dist;
        best = id;
      }
    }
    return best;
  }

  return {
    mouse: () => mouse,
    direction,
    takeActions,
    takeClick,
    takeInventoryClick,
    hoveredHotspot,
    nearestHotspot,
    inventorySlotAt,
  };
}
