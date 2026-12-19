// EMBERWING configuration: palette, flight constants, seeded RNG, shared helpers.
export const VIEW = { w: 1280, h: 480, horizon: 205, focal: 620 };
export const PALETTE = {
  skyTop: '#2e7fc2', skyMid: '#7ec8e8', skyLow: '#ffd9a0', sun: '#fff3c4',
  seaDeep: '#0b6e7e', seaMid: '#1299a8', seaFoam: '#bff3ec',
  sand: '#f6d492', grass: '#3fae5a', grassDark: '#257a42', rock: '#6b5a52',
  lava: '#ff5a1f', lavaHot: '#ffb03a', fire: '#ff7a1a', smoke: 'rgba(70,58,60,0.55)',
  planeRed: '#e83a2a', planeCream: '#fff2dc', planeTeal: '#0e7c86', ink: '#10222e',
  hudBg: 'rgba(8,30,42,0.82)', hudLine: '#ffd166', good: '#53e08a', bad: '#ff5a4e',
};
export const FLIGHT = {
  minSpeed: 28, maxSpeed: 150, stallSpeed: 42, cruise: 92,
  maxAlt: 900, seaLevel: 0, turnRate: 0.62, pitchRate: 46,
  fuelBurn: 0.55, gravitySink: 9,
};
export const KEYS_HELP = [
  ['← → / A D', 'bank & turn'], ['↑ ↓ / W S', 'climb / descend'],
  ['Q / E or Shift', 'throttle down / up'], ['SPACE', 'SCOOP · DOUSE · HOIST'],
  ['F', 'flight assist'], ['P pause · H help', 'R restart · M mute'],
];
export function makeRng(seed = 20261219) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function angleWrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
export function headingDeg(h) { return ((Math.round(h * 180 / Math.PI) % 360) + 360) % 360; }
export function compass(h) { return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(headingDeg(h) / 45) % 8]; }
export function fmtTime(sec) { const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return `${m}:${String(s).padStart(2, '0')}`; }
