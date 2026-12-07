// Boot and the one loop: the game moves between three screens — title, play and
// end. Clicking a hotspot walks Wren to it first and then uses it, so walking and
// using answer at once; clicking empty ground just walks. The world advances in
// fixed 1/60 s steps, and the renderer paints what is there.
// ?seed=N fixes the stars and waves. ?shot=title|gathered|lighting|finale (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { PATH, WALK, BEAM } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, HOTSPOTS } from './world.js';
import { createActions } from './actions.js';
import { createDialogue } from './dialogue.js';
import { createInventory } from './inventory.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const SHIP_SPEED = 110;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const audio = createAudio();
const inventory = createInventory();
const dialogue = createDialogue((line) => {
  status.textContent = `${line.speaker}: ${line.text}`;
});
const actions = createActions(world, inventory, dialogue, audio);
const renderer = createRenderer(canvas);

let screen = SCREEN_TITLE;
let time = 0;
let hover = null;
let pendingAction = null;
let walkTarget = null;
let lastStepSound = 0;

function announce(message) {
  status.textContent = message;
}

function startGame() {
  world.reset();
  inventory.list().slice().forEach((item) => inventory.remove(item.id));
  dialogue.clear();
  screen = SCREEN_PLAY;
  world.state.started = true;
  world.state.elapsedSeconds = 0;
  pendingAction = null;
  walkTarget = null;
  announce('Playing. Talk to Bram, find oil and matches, and light the great lamp.');
  dialogue.say('Bram', 'Wren! The Merryweather is coming in with the storm, and the great lamp is dark. Come here, girl.');
}

function endGame() {
  screen = SCREEN_END;
  announce(`Finished in ${Math.floor(world.state.elapsedSeconds / 60)}:${Math.floor(world.state.elapsedSeconds % 60).toString().padStart(2, '0')}. The Merryweather is safe.`);
}

function walkTo(x) {
  const wren = world.state.wren;
  walkTarget = Math.max(PATH.left, Math.min(PATH.right, x));
  wren.facing = walkTarget >= wren.x ? 1 : -1;
  wren.walking = true;
}

function walkToHotspot(id) {
  walkTo(HOTSPOTS[id].standX);
}

function arrive() {
  const wren = world.state.wren;
  wren.walking = false;
  walkTarget = null;
  if (pendingAction) {
    const id = pendingAction;
    pendingAction = null;
    actions.act(id, inventory.selected());
    if (world.state.finished && screen === SCREEN_PLAY) endGame();
  }
}

function stepWorld(dt) {
  const state = world.state;
  time += dt;
  if (screen === SCREEN_PLAY && state.started && !state.finished) {
    state.elapsedSeconds += dt;
  }
  dialogue.update(dt);
  const wren = state.wren;
  if (wren.walking && walkTarget !== null) {
    const distance = walkTarget - wren.x;
    const step = WALK.speed * dt;
    if (Math.abs(distance) <= step) {
      wren.x = walkTarget;
      arrive();
    } else {
      wren.x += Math.sign(distance) * step;
      wren.stepPhase += dt / WALK.stepSeconds * Math.PI;
      if (time - lastStepSound > WALK.stepSeconds) {
        lastStepSound = time;
        audio.step();
      }
    }
  }
  if (state.lampLit) {
    state.beamAngle += (dt * Math.PI * 2) / BEAM.sweepSeconds;
    if (state.shipX < 170) state.shipX += SHIP_SPEED * dt;
  }
}

// The staging API shots.js drives: the same walk-to and act calls a player's
// clicks make, with the walk shortened so the frame is reached at once.
const shotApi = {
  resetWorld() {
    world.reset();
    inventory.list().slice().forEach((item) => inventory.remove(item.id));
    dialogue.clear();
    screen = SCREEN_PLAY;
    pendingAction = null;
    walkTarget = null;
    world.state.started = true;
  },
  walkInstant(id) {
    world.state.wren.x = HOTSPOTS[id].standX;
    world.state.wren.walking = false;
    walkTarget = null;
  },
  actNow(id) {
    actions.act(id, inventory.selected());
    if (world.state.finished) screen = SCREEN_END;
  },
  sayNow(line) {
    dialogue.clear();
    dialogue.say(line.speaker, line.text);
    dialogue.update(10);
  },
  setElapsed(seconds) {
    world.state.elapsedSeconds = seconds;
  },
  clearDialogue() {
    dialogue.clear();
  },
  advance(seconds) {
    for (let t = 0; t < seconds; t += STEP) {
      stepWorld(STEP);
      if (world.state.finished) screen = SCREEN_END;
    }
  },
};

function runShot(name) {
  const scene = stageShot(name, shotApi);
  screen = scene.screen;
  if (screen === SCREEN_END) dialogue.clear();
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, dialogue, inventory, hover, { x: 640, y: 360 }, time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (event) => {
    audio.unlock();
    if (event.type === 'hover') {
      hover = event.hoverId ? { id: event.hoverId, verb: world.verbFor(event.hoverId) } : null;
      return;
    }
    if (event.type === 'mute') {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (event.type === 'help') {
      dialogue.say('Wren', 'Click to walk. Click a glowing thing to use it. Click an item in your pack, then the lamp. Tab moves between things worth a look.');
      return;
    }
    if (event.type === 'restart') {
      if (screen === SCREEN_END) startGame();
      return;
    }
    if (event.type === 'advance') {
      if (screen === SCREEN_TITLE) {
        startGame();
        return;
      }
      if (dialogue.isBusy()) {
        dialogue.press();
        return;
      }
      return;
    }
    if (event.type === 'escape') {
      if (dialogue.isBusy()) dialogue.press();
      return;
    }
    // Dialogue answers first: while a line is up, a click advances it — even on
    // the ending screen, where the lamp's lines come before any restart.
    if (dialogue.isBusy()) {
      dialogue.press();
      return;
    }
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_END) {
      startGame();
      return;
    }
    if (event.type === 'tab') {
      hover = { id: event.id, verb: world.verbFor(event.id) };
      input.setHoverId(event.id);
      return;
    }
    if (event.type === 'walk') {
      const point = event.point;
      // An inventory slot first: select the item.
      const slot = input.inventorySlotAt(point.x, point.y, renderer.INVENTORY);
      if (slot >= 0) {
        const items = inventory.list();
        if (items[slot]) {
          inventory.select(items[slot].id);
          audio.click();
          dialogue.say('Wren', items[slot].hint);
          dialogue.press();
        }
        return;
      }
      walkTo(point.x);
      pendingAction = null;
      return;
    }
    if (event.type === 'hotspot') {
      // Bram's hotspot overlaps the inventory strip: an inventory slot wins.
      const slot = input.inventorySlotAt(event.point.x, event.point.y, renderer.INVENTORY);
      if (slot >= 0) {
        const items = inventory.list();
        if (items[slot]) {
          inventory.select(items[slot].id);
          audio.click();
          dialogue.say('Wren', items[slot].hint);
          dialogue.press();
        }
        return;
      }
      pendingAction = event.id;
      walkToHotspot(event.id);
    }
  });

  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const frameSeconds = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += frameSeconds;
    while (accumulator >= STEP) {
      stepWorld(STEP);
      accumulator -= STEP;
    }
    const mouse = input.mouse();
    renderer.draw(world.state, screen, dialogue, inventory, hover, mouse, time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// A tiny read-only probe for play-testing (screenshots and automated playthroughs):
// it reports state, it never changes it.
window.__lanternKeeper = {
  dialogueBusy: () => dialogue.isBusy(),
  wrenWalking: () => world.state.wren.walking,
  wrenX: () => world.state.wren.x,
  lampLit: () => world.state.lampLit,
  inventory: () => inventory.list().map((item) => item.id),
  screen: () => screen,
};
