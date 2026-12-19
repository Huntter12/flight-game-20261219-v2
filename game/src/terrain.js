// Terrain: volcanic island chain, harbour town, lighthouse, caldera runway, sea state.
import { makeRng, clamp } from './config.js';

export const ISLANDS = [
  { name: 'Ember Isle', x: 0, z: 2600, r: 1500, h: 520, volcano: true },
  { name: 'Palm Cay', x: -1900, z: 1500, r: 780, h: 130 },
  { name: 'Gull Rock', x: 2100, z: 1300, r: 640, h: 170 },
  { name: 'Harbour Town', x: -900, z: 3400, r: 900, h: 150, town: true },
  { name: 'Lighthouse Point', x: 1500, z: 3600, r: 560, h: 190, lighthouse: true },
  { name: 'Ashfall Isle', x: 300, z: 5200, r: 1100, h: 330 },
  { name: 'Caldera Strip', x: 0, z: 4300, r: 820, h: 210, runway: true },
  { name: 'Turtle Atoll', x: -2600, z: 4300, r: 700, h: 90 },
  { name: 'Storm Reef', x: 2800, z: 4700, r: 760, h: 140 },
];
export const RUNWAY = { x: 0, z: 4300, alt: 212, heading: 0, length: 900 };
export const HARBOUR = { x: -900, z: 3400, alt: 40 };
export const LIGHTHOUSE = { x: 1500, z: 3600, alt: 300 };

const rng = makeRng(77123);
export const TREES = [], HOUSES = [], BOATS = [], ROCKS = [];
for (const isl of ISLANDS) {
  const n = Math.floor(isl.r / 46);
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * isl.r * 0.82;
    TREES.push({ x: isl.x + Math.cos(a) * d, z: isl.z + Math.sin(a) * d, s: 0.7 + rng() * 0.9, palm: rng() > 0.45 });
  }
  if (isl.town) for (let i = 0; i < 46; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * isl.r * 0.55;
    HOUSES.push({ x: isl.x + Math.cos(a) * d, z: isl.z + Math.sin(a) * d, s: 0.8 + rng(), hue: rng() });
  }
}
for (let i = 0; i < 26; i++) BOATS.push({ x: (rng() - 0.5) * 6400, z: 500 + rng() * 5600, s: 0.8 + rng(), ph: rng() * 9 });
for (let i = 0; i < 40; i++) ROCKS.push({ x: (rng() - 0.5) * 6800, z: 300 + rng() * 6000, s: 0.6 + rng() * 1.4 });

export function groundHeight(x, z) {
  let h = 0;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d < isl.r) { const t = 1 - d / isl.r; h = Math.max(h, isl.h * t * t * (3 - 2 * t)); }
  }
  return h;
}
export function isOverSea(x, z) { return groundHeight(x, z) < 6; }
export function nearestIsland(x, z) {
  let best = ISLANDS[0], bd = 1e12;
  for (const isl of ISLANDS) { const d = Math.hypot(x - isl.x, z - isl.z); if (d < bd) { bd = d; best = isl; } }
  return { island: best, distance: bd };
}
export function seaSparkle(t, i) { return 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + i * 2.39)); }
export function windAt(mission, t) {
  const base = mission ? mission.wind : 6;
  return { speed: base + Math.sin(t * 0.23) * base * 0.35, dir: 0.7 + Math.sin(t * 0.11) * 0.5 };
}
export const clampAlt = (a) => clamp(a, 0, 900);
