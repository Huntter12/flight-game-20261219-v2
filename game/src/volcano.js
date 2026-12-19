// Volcano systems: crater, lava river, wildfire fronts, ash plumes, lava bombs, birds & drones.
import { makeRng } from './config.js';

export const VOLCANO = { x: 0, z: 2600, craterAlt: 540, r: 1500 };
export const FIRE_SITES = [
  { id: 'pine', name: 'Pine Ridge Fire', x: -620, z: 2150, alt: 268 },
  { id: 'harbour', name: 'Harbour Scrub Fire', x: -1150, z: 3150, alt: 120 },
  { id: 'gull', name: 'Gull Rock Fire', x: 2050, z: 1250, alt: 150 },
  { id: 'ashfall', name: 'Ashfall Forest Fire', x: 420, z: 5050, alt: 315 },
  { id: 'town', name: 'Town Edge Fire', x: -520, z: 3650, alt: 130 },
  { id: 'caldera', name: 'Caldera Rim Fire', x: 560, z: 4150, alt: 240 },
];
export const ASH_GATES = [
  { x: -500, z: 1900, alt: 300 }, { x: 350, z: 2600, alt: 565 },
  { x: -350, z: 3400, alt: 320 }, { x: 500, z: 4200, alt: 360 },
  { x: 0, z: 5000, alt: 420 },
];
const rng = makeRng(4451);
export const CLOUDS = Array.from({ length: 34 }, () => ({
  x: (rng() - 0.5) * 9000, z: rng() * 7500, alt: 520 + rng() * 320, s: 0.7 + rng() * 1.7,
}));
export const BIRDS = Array.from({ length: 22 }, (_, i) => ({
  x: (rng() - 0.5) * 4200, z: 700 + rng() * 4800, alt: 180 + rng() * 260, ph: rng() * 9, flock: i % 4,
}));
export const BALLOONS = [
  { x: -1500, z: 2400, alt: 380, c: '#ffcf3f' }, { x: 1700, z: 3000, alt: 430, c: '#37c8d9' },
  { x: -400, z: 4700, alt: 460, c: '#ff6b9d' },
];
export const DRONES = [
  { x: 800, z: 2000, alt: 300, ph: 0 }, { x: -1300, z: 4000, alt: 340, ph: 2.1 },
  { x: 1200, z: 4800, alt: 390, ph: 4.2 },
];
export function lavaBombs(t) {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const ph = (t * 0.14 + i / 7) % 1;
    out.push({ x: VOLCANO.x + Math.sin(i * 2.4) * 420 * ph, z: VOLCANO.z + Math.cos(i * 1.9) * 420 * ph,
      alt: VOLCANO.craterAlt + Math.sin(ph * Math.PI) * 300 - ph * 260, ph });
  }
  return out;
}
export function fireIntensity(fire, t) {
  if (fire.doused) return 0;
  return 0.75 + 0.25 * Math.sin(t * 3.1 + fire.x * 0.01);
}
export function ashDensity(x, z, alt) {
  const d = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
  if (d > 1300 || alt < 260) return 0;
  return Math.max(0, 1 - d / 1300) * Math.min(1, (alt - 260) / 220);
}
export function eruptionLevel(missionIndex, t) {
  return 0.35 + missionIndex * 0.09 + 0.12 * Math.sin(t * 0.4);
}
