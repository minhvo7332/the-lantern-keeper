// The Lantern Keeper — shared constants: the stage, the palette and the walk.
// One scene, 1280 x 720, painted at dusk. Every module reads these numbers so the
// scene, the hotspots and the walk all agree on where things are.
export const VIEW = { width: 1280, height: 720 };

// The ground line Wren walks on, and the ends of the path.
export const PATH = { y: 510, left: 90, right: 1150 };

// Wren's walk: pixels per second, and how far her feet bob each step.
export const WALK = { speed: 150, bob: 3, stepSeconds: 0.34 };

// Dusk palette, named for what it paints.
export const PALETTE = {
  skyTop: '#1c2340',
  skyMid: '#4a3a63',
  skyLow: '#c96f3f',
  horizon: '#e8a35c',
  seaDeep: '#16323e',
  seaLight: '#2c5a68',
  cliff: '#2b2430',
  cliffLight: '#4a3a44',
  grass: '#3d4a2e',
  grassLight: '#5c6e3e',
  towerCream: '#e8dcc0',
  towerRed: '#a8442f',
  roof: '#5d2f26',
  cottageWall: '#cbb28a',
  windowGlow: '#ffd27a',
  wood: '#6b4a2f',
  woodDark: '#4a3220',
  beam: 'rgba(255, 214, 130, 0.55)',
  ink: '#14101c',
  parchment: '#efe3c2',
  parchmentDark: '#d9c69a',
  accent: '#ffb347',
};

// Where the lamp beam points when the lamp is lit (radians, 0 = east).
export const BEAM = { length: 620, spread: 0.16, sweepSeconds: 9 };

// How long a hint line stays up before the scene speaks for itself again.
export const HINT_SECONDS = 5;
