// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Laps in one race. */
export const TOTAL_LAPS = 3;

/** The circuit's centreline, as control points a closed Catmull-Rom loop runs through. */
export const TRACK_POINTS = [
  [430, 150], [760, 140], [1010, 180], [1120, 300], [1060, 470], [880, 560],
  [700, 520], [640, 420], [560, 560], [380, 610], [200, 540], [150, 340], [190, 210],
];

/** How many samples the smoothed centreline is cut into, and how wide the asphalt is. */
export const TRACK_SAMPLES = 480;
export const TRACK_WIDTH = 96;
export const TRACK_HALF = TRACK_WIDTH / 2;

export const CAR = {
  length: 36,
  width: 20,
  accel: 300,
  brake: 480,
  reverseMax: 130,
  topSpeed: 430,
  offTrackTopSpeed: 190,
  steerRate: 2.7,
  drag: 0.55,
  offTrackDrag: 1.6,
};

/** The rival cars: colour, number and cruising speed along the centreline. */
export const RIVALS = [
  { color: '#ff5252', number: 7, speed: 332, offset: -26 },
  { color: '#ffd740', number: 12, speed: 318, offset: 24 },
  { color: '#7c4dff', number: 23, speed: 305, offset: 0 },
];

export const PLAYER_COLOR = '#29b6f6';
export const PLAYER_NUMBER = 3;

/** Seconds of countdown before the lights go green. */
export const COUNTDOWN = 3;

/** km/h shown for one px/s of car speed. */
export const KMH_PER_PXS = 0.55;

export const PALETTE = {
  backdrop: '#0d1b12',
  grass: '#1d5c2e',
  grassDark: '#174a25',
  asphalt: '#3a3f47',
  asphaltEdge: '#f5f5f5',
  kerbRed: '#e53935',
  kerbWhite: '#fafafa',
  centreLine: '#ffd54f',
  panel: '#101820',
  text: '#eef1f5',
  muted: '#9aa5b1',
  gold: '#f2c94c',
  tree: '#2e7d32',
  treeTrunk: '#6d4c41',
  sand: '#c9a86a',
  grandstand: '#546e7a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best race time is kept between visits (this browser only). */
export const BEST_KEY = 'neon-coast-gp.best';
