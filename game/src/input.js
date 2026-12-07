// Input: the mouse and the keyboard, translated into scene coordinates. Hovering a
// hotspot names it and changes the cursor; clicking one walks Wren there first and
// then uses it, so walking and using answer at once. Tab cycles the hotspots,
// Space advances dialogue, M mutes, H shows help, R restarts after the ending.
import { HOTSPOTS, HOTSPOT_IDS } from './world.js';
import { VIEW } from './config.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

export function createInput(canvas, onEvent) {
  let mouse = { x: VIEW.width / 2, y: VIEW.height / 2, inside: false };
  let hoverId = null;
  let tabIndex = -1;

  function toScene(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  function hotspotAt(x, y) {
    for (const id of HOTSPOT_IDS) {
      const spot = HOTSPOTS[id];
      if (x >= spot.rect.x && x <= spot.rect.x + spot.rect.w && y >= spot.rect.y && y <= spot.rect.y + spot.rect.h) {
        return spot;
      }
    }
    return null;
  }

  function inventorySlotAt(x, y, inventoryArea) {
    const { x: ix, y: iy, slot, gap } = inventoryArea;
    if (y < iy + 8 || y > iy + 8 + slot) return -1;
    for (let i = 0; i < 4; i += 1) {
      const sx = ix + 150 + i * (slot + gap);
      if (x >= sx && x <= sx + slot) return i;
    }
    return -1;
  }

  function setCursor(spot) {
    canvas.style.cursor = spot ? 'pointer' : 'default';
  }

  canvas.addEventListener('mousemove', (event) => {
    mouse = { ...toScene(event), inside: true };
    const spot = hotspotAt(mouse.x, mouse.y);
    hoverId = spot ? spot.id : null;
    setCursor(spot);
    onEvent({ type: 'hover', hoverId });
  });

  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
    hoverId = null;
    onEvent({ type: 'hover', hoverId: null });
  });

  canvas.addEventListener('click', (event) => {
    const point = toScene(event);
    mouse = { ...point, inside: true };
    const spot = hotspotAt(point.x, point.y);
    if (spot) {
      onEvent({ type: 'hotspot', id: spot.id, point });
      return;
    }
    onEvent({ type: 'walk', point });
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      tabIndex = (tabIndex + 1) % HOTSPOT_IDS.length;
      const id = HOTSPOT_IDS[tabIndex];
      const spot = HOTSPOTS[id];
      mouse = { x: spot.rect.x + spot.rect.w / 2, y: spot.rect.y + spot.rect.h / 2, inside: true };
      hoverId = id;
      onEvent({ type: 'hover', hoverId: id });
      onEvent({ type: 'tab', id });
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      onEvent({ type: 'advance' });
      return;
    }
    if (event.key === 'Escape') {
      onEvent({ type: 'escape' });
      return;
    }
    if (event.key === 'm' || event.key === 'M') {
      onEvent({ type: 'mute' });
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      onEvent({ type: 'help' });
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      onEvent({ type: 'restart' });
    }
  });

  return {
    mouse: () => mouse,
    hoverId: () => hoverId,
    hotspotAt,
    inventorySlotAt,
    setHoverId(id) { hoverId = id; },
  };
}
