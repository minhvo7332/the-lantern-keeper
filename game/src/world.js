// The world: the scene's state, its hotspots and the puzzle that ties them together.
// Wren must light the great lamp before the ship Merryweather reaches the rocks.
// The chain is told by the story, not by combining everything with everything:
// Bram gives the key, the shed holds the oil, the cottage holds the matches, and
// the lamp takes oil first, then a flame. Bram remembers what Wren has done —
// his lines change after each milestone — and the gull keeps its own counsel.
import { PATH } from './config.js';

export const HOTSPOT_IDS = ['shed', 'cottage', 'lampDoor', 'lamp', 'bram', 'gull', 'chart'];

// Where each hotspot sits in the scene, where Wren stands to use it, and what the
// cursor says about it. Rectangles are in 1280 x 720 scene coordinates.
export const HOTSPOTS = {
  shed: {
    id: 'shed', label: 'Old shed', verb: 'Take the oil can',
    rect: { x: 352, y: 374, w: 118, h: 134 }, standX: 430, standY: PATH.y,
  },
  cottage: {
    id: 'cottage', label: 'Cottage door', verb: 'Take the matches',
    rect: { x: 148, y: 380, w: 108, h: 128 }, standX: 215, standY: PATH.y,
  },
  lampDoor: {
    id: 'lampDoor', label: 'Lamp-room door', verb: 'Unlock the lamp room',
    rect: { x: 984, y: 360, w: 78, h: 80 }, standX: 1010, standY: PATH.y,
  },
  lamp: {
    id: 'lamp', label: 'The great lamp', verb: 'Light the great lamp',
    rect: { x: 1000, y: 92, w: 88, h: 64 }, standX: 1010, standY: PATH.y,
  },
  bram: {
    id: 'bram', label: 'Old Bram', verb: 'Talk to Bram',
    rect: { x: 300, y: 436, w: 62, h: 74 }, standX: 392, standY: PATH.y,
  },
  gull: {
    id: 'gull', label: 'Seagull', verb: 'Look at the gull',
    rect: { x: 742, y: 372, w: 66, h: 52 }, standX: 700, standY: PATH.y,
  },
  chart: {
    id: 'chart', label: 'Tide chart', verb: 'Read the tide chart',
    rect: { x: 268, y: 404, w: 56, h: 44 }, standX: 300, standY: PATH.y,
  },
};

export function createWorld(random) {
  const state = {
    started: false,
    metBram: false,
    hasKey: false,
    doorOpen: false,
    hasOil: false,
    lampOiled: false,
    hasMatches: false,
    lampLit: false,
    finished: false,
    gullJokes: 0,
    elapsedSeconds: 0,
    wren: { x: 205, y: PATH.y, facing: 1, walking: false, stepPhase: 0 },
    beamAngle: -Math.PI / 2,
    shipX: -180,
    seedStars: [],
    seedWaves: [],
  };

  // Fixed stars and wave glints, drawn from the seed so every run paints alike.
  for (let i = 0; i < 90; i += 1) {
    state.seedStars.push({
      x: random() * 1280,
      y: random() * 200,
      size: 0.6 + random() * 1.6,
      twinkle: random() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 46; i += 1) {
    state.seedWaves.push({
      x: random() * 1280,
      y: 348 + random() * 76,
      length: 24 + random() * 60,
      phase: random() * Math.PI * 2,
      speed: 0.4 + random() * 0.8,
    });
  }

  function reset() {
    state.started = false;
    state.metBram = false;
    state.hasKey = false;
    state.doorOpen = false;
    state.hasOil = false;
    state.lampOiled = false;
    state.hasMatches = false;
    state.lampLit = false;
    state.finished = false;
    state.gullJokes = 0;
    state.elapsedSeconds = 0;
    state.wren.x = 205;
    state.wren.facing = 1;
    state.wren.walking = false;
    state.beamAngle = -Math.PI / 2;
    state.shipX = -180;
  }

  /** The verb the cursor shows for a hotspot, given what Wren has done so far. */
  function verbFor(id) {
    if (id === 'shed') return state.hasOil ? 'The shed stands empty' : 'Take the oil can';
    if (id === 'cottage') return state.hasMatches ? 'The cottage is quiet' : 'Take the matches';
    if (id === 'lampDoor') return state.doorOpen ? 'The lamp-room door stands open' : 'Unlock the lamp room';
    if (id === 'lamp') {
      if (state.lampLit) return 'The great lamp burns';
      if (!state.doorOpen) return 'The lamp room is locked';
      if (!state.lampOiled) return 'Oil the great lamp';
      return 'Strike a match';
    }
    if (id === 'bram') return state.metBram ? 'Talk to Bram' : 'Talk to Bram';
    if (id === 'gull') return 'Look at the gull';
    if (id === 'chart') return 'Read the tide chart';
    return 'Look';
  }

  return { state, reset, verbFor };
}
