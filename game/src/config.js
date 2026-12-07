export const VIEW = { width: 1280, height: 720 };
export const PITCH = { left: 112, right: 1168, top: 122, bottom: 612 };
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.cx = (PITCH.left + PITCH.right) / 2;
PITCH.cy = (PITCH.top + PITCH.bottom) / 2;
export const GOAL_HALF = 56;
export const CROSSBAR_Z = 44;

export const MATCH_LENGTHS = [
  { label: 'SHORT', seconds: 78 },
  { label: 'MEDIUM', seconds: 150 },
  { label: 'LONG', seconds: 240 },
];
export const SPEEDS = [1, 2, 4];

export const TEAMS = [
  {
    id: 0,
    name: 'EMBER ROVERS',
    short: 'EMB',
    shirt: '#8e2434',
    shirtDark: '#671624',
    stripe: '#e8b64c',
    shorts: '#23202b',
    socks: '#8e2434',
    keeper: '#f2c230',
    keeperDark: '#c79a12',
    banner: 'EMBER ROVERS',
    players: [
      { role: 'GK', number: 1, name: 'Milo Hart', u: 0.035, v: 0 },
      { role: 'DF', number: 4, name: 'Joren Vale', u: 0.21, v: -0.46 },
      { role: 'DF', number: 5, name: 'Tomas Rhee', u: 0.21, v: 0.46 },
      { role: 'MF', number: 8, name: 'Felix Marlowe', u: 0.44, v: -0.52 },
      { role: 'MF', number: 10, name: 'Nico Arden', u: 0.47, v: 0.34, captain: true },
      { role: 'FW', number: 9, name: 'Dario Flint', u: 0.68, v: -0.24 },
      { role: 'FW', number: 11, name: 'Soren Ash', u: 0.68, v: 0.3 },
    ],
  },
  {
    id: 1,
    name: 'TIDE ATHLETIC',
    short: 'TID',
    shirt: '#159a9c',
    shirtDark: '#0d6e73',
    stripe: '#f4fbf7',
    shorts: '#f2f0e6',
    socks: '#159a9c',
    keeper: '#ff7a45',
    keeperDark: '#d65324',
    banner: 'TIDE ATHLETIC',
    players: [
      { role: 'GK', number: 1, name: 'Wren Calloway', u: 0.035, v: 0 },
      { role: 'DF', number: 3, name: 'Ilya Sorin', u: 0.21, v: 0.46 },
      { role: 'DF', number: 6, name: 'Marco Venn', u: 0.21, v: -0.46 },
      { role: 'MF', number: 7, name: 'Theo Lindqvist', u: 0.44, v: 0.52 },
      { role: 'MF', number: 10, name: 'Cassian Rook', u: 0.47, v: -0.34, captain: true },
      { role: 'FW', number: 9, name: 'Alba Marin', u: 0.68, v: 0.24 },
      { role: 'FW', number: 11, name: 'Petra Voss', u: 0.68, v: -0.3 },
    ],
  },
];

export const SKIN_TONES = ['#f0c8a0', '#d9a06b', '#a96b3f', '#7c4a2d', '#f4d7b8', '#c98a5a', '#8a5636'];
export const HAIR_TONES = ['#241a14', '#4a2f1d', '#141414', '#7a5a30', '#2e2118', '#5c3a22', '#191919'];

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
export function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * clamp(t, 0, 1);
}
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
