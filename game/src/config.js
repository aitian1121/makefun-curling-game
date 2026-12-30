// Ironlock Curling — shared constants: sheet geometry, teams, physics tuning.
// The sheet is a frozen 1920s canal lock (Lock No. 4) under floodlights,
// seen from directly above. Stones travel left (hack) to right (house).

export const VIEW = { w: 1280, h: 720 };

export const SHEET = {
  left: 36, right: 952, top: 84, bottom: 656, // ice rectangle
  centerY: 370,
  hackX: 118,          // delivery point
  hogX: 412,           // far hog line: a stone must fully cross it
  teeX: 806,           // house centre
  backX: 924,          // back line: fully past it and the stone is out
  sideTop: 116, sideBottom: 624, // side lines (stone centre beyond = out)
  houseR: 118,         // 12-foot ring
  ring8: 79, ring4: 39, buttonR: 13,
};

export const STONE_R = 17;
export const ENDS = 4;
export const STONES_PER_END = 6; // per team, alternating deliveries

export const TEAMS = [
  { id: 0, name: 'STOKERS', short: 'YOU', granite: '#ff5a1f', graniteDark: '#c73e10',
    handle: '#a93408', handleTop: '#ff7a3c', ink: '#ffb08a' },
  { id: 1, name: 'LOCKMASTERS', short: 'CPU', granite: '#0e7c8c', graniteDark: '#07525e',
    handle: '#0a5a68', handleTop: '#22b8cf', ink: '#9fe3ee' },
];

// Ice physics, in px and seconds. Fresh pebbled ice drags and curls hard;
// a swept glaze track (see glaze.js) keeps later stones quicker and straighter.
export const ICE = {
  drag: 68,            // px/s^2 deceleration on fresh ice
  glazeDragMul: 0.65,  // -35% drag on a glaze track
  glazeCurlMul: 0.5,   // -50% curl on a glaze track
  sweepDragMul: 0.62,  // active sweeping: much less drag
  sweepCurlMul: 0.45,  // active sweeping: much straighter
  curlAccel: 26,       // max lateral px/s^2 from handle rotation
  restitution: 0.88,   // granite on granite
  stopSpeed: 4,        // below this a stone is at rest
};

export const WEIGHT = { min: 150, max: 485 }; // delivery speed px/s
// Named weight zones shown on the meter, as fractions of full charge.
export const WEIGHT_ZONES = [
  { name: 'GUARD', to: 0.30, color: '#7fb069' },
  { name: 'DRAW', to: 0.58, color: '#e9c46a' },
  { name: 'HACK', to: 0.80, color: '#f4845f' },
  { name: 'PEEL', to: 1.0, color: '#d63b2f' },
];

export const DIFFICULTY = [
  { name: 'DECKHAND', aimJitter: 0.042, weightJitter: 0.13 },
  { name: 'FOREMAN', aimJitter: 0.021, weightJitter: 0.07 },
  { name: 'LOCKMASTER', aimJitter: 0.006, weightJitter: 0.022 },
];

export const COLORS = {
  ink: '#101820', paper: '#f5f2eb', brass: '#f4c430', brassDark: '#9a7414',
  signalRed: '#d63b2f', navy: '#1a2e44', ice: '#dce9f2', iceDeep: '#b9d2e4',
  glaze: '#5d8fc0', glazeCore: '#a8cdf0', panel: '#14202e', panelEdge: '#2c4356',
};
