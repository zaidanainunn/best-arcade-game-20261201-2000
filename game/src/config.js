// EMBER KEEP — tuning constants. One job: every number the game balances on,
// so a tweak never means hunting through the update loop.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The lighthouse and the flame it guards.
export const LIGHTHOUSE_X = 640;
export const LIGHTHOUSE_Y = 598;
export const FLAME_X = 640;
export const FLAME_Y = 548;
export const FLAME_RADIUS = 46;
export const LEAK_RADIUS = 46; // wisp distance from the flame that counts as a leak
export const ISLAND_Y = 622;

// Beam: how fast it turns, how hot firing gets.
export const BEAM_TURN_SPEED = 4.6; // rad per second, keys
export const BEAM_LENGTH = 560;
export const BEAM_HALF_ANGLE = 0.085; // radians; a wisp inside the cone can be hit
export const FIRE_INTERVAL = 0.12; // seconds between pulses
export const PULSE_SPEED = 560;
export const PULSE_RANGE = 620;
export const HEAT_PER_SHOT = 8;
export const HEAT_COOL_PER_SEC = 34;
export const HEAT_OVERHEAT_COOL_PER_SEC = 52;
export const HEAT_LOCKOUT_BELOW = 28;

// Waves and scoring.
export const START_LIVES = 3;
export const COMBO_WINDOW = 4.0; // seconds before the combo meter drains
export const COMBO_MAX_BONUS = 20; // combo steps counted toward the multiplier
export const WAVE_CLEAR_BONUS_PER_WAVE = 50;
export const CRATE_EVERY_SEC = 13;
export const FROST_DURATION = 6;
export const SPREAD_DURATION = 10;

// Palette: amber beam in indigo night.
export const COLORS = {
  skyTop: '#0b1030',
  skyMid: '#141b45',
  skyLow: '#232a5e',
  seaDeep: '#0d1533',
  seaGlow: '#1c2a5e',
  moon: '#f4ead2',
  amber: '#ffb347',
  amberHot: '#ffd97a',
  ember: '#ff7a2f',
  flameCore: '#fff3c4',
  wisp: '#c9b8ff',
  wispCore: '#f2ecff',
  danger: '#ff4d5e',
  frost: '#7fe3ff',
  panel: 'rgba(8, 12, 32, 0.62)',
  panelEdge: 'rgba(255, 179, 71, 0.35)',
  text: '#f6ead2',
  textDim: '#b9c0e8',
};
