// Shared constants for The Last Light of Gull Rock: the canvas size, the step the
// world advances in, the floor line Wren walks on, and the palette of the cottage.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const STEP = 1 / 60;
export const FLOOR_Y = 560;
export const WALK_SPEED = 210;
export const BEST_KEY = 'gull-rock-best-time';
export const SAVE_KEY = 'gull-rock-save';

// Hotspot ids, in the order Tab cycles them.
export const HOT_LAMP = 'lamp';
export const HOT_CHEST = 'chest';
export const HOT_BRAM = 'bram';
export const HOT_RUG = 'rug';
export const HOT_LOGBOOK = 'logbook';
export const HOT_STAIRS = 'stairs';

// Where each hotspot lives on the 1280x720 scene, and how wide its click target is.
export const HOTSPOTS = {
  [HOT_STAIRS]: { x: 52, y: 250, w: 110, h: 310, label: 'Stair door' },
  [HOT_CHEST]: { x: 196, y: 470, w: 170, h: 110, label: 'Sea-chest' },
  [HOT_RUG]: { x: 400, y: 578, w: 260, h: 62, label: 'Woven rug' },
  [HOT_BRAM]: { x: 640, y: 300, w: 110, h: 260, label: 'Old Bram' },
  [HOT_LOGBOOK]: { x: 1050, y: 250, w: 120, h: 130, label: 'Logbook' },
  [HOT_LAMP]: { x: 852, y: 330, w: 150, h: 150, label: 'Brass lamp' },
};
export const HOTSPOT_ORDER = [HOT_LAMP, HOT_CHEST, HOT_BRAM, HOT_RUG, HOT_LOGBOOK, HOT_STAIRS];

// Where Wren stands to use each hotspot.
export const STAND_X = {
  [HOT_LAMP]: 900,
  [HOT_CHEST]: 280,
  [HOT_BRAM]: 600,
  [HOT_RUG]: 500,
  [HOT_LOGBOOK]: 1080,
  [HOT_STAIRS]: 170,
};

export const PALETTE = {
  wallTop: '#3a2f33',
  wallBottom: '#241d20',
  floor: '#4a3524',
  floorDark: '#33241a',
  wood: '#6b4a2f',
  woodDark: '#4e331f',
  brass: '#d9a441',
  brassDark: '#9c7327',
  lampGlow: '#ffcf6e',
  fireOrange: '#ff8c2e',
  fireYellow: '#ffd23e',
  seaNight: '#16283d',
  seaDawn: '#e8a34c',
  ink: '#f3e9d2',
  inkDim: '#c9b896',
  panel: '#1c1410',
  panelEdge: '#8a6b3f',
  teal: '#2f7d7a',
  scarf: '#c0392b',
};
