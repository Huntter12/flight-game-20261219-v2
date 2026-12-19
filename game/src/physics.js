// Flight physics: throttle discipline, banked turns, stall, wind drift, fuel, hull, landing judgement.
import { clamp, angleWrap, FLIGHT } from './config.js';
import { groundHeight, isOverSea, windAt } from './terrain.js';
import { ashDensity } from './volcano.js';

export function freshPlane(stats) {
  return { x: 0, z: 120, alt: 260, heading: 0, speed: 96, throttle: 0.62,
    pitch: 0, roll: 0, vy: 0, fuel: 100, hull: stats.hullMax, water: 0,
    stalled: false, scooping: false, spraying: false, hoisting: false, dead: null, landed: null };
}
export function stepPlane(p, input, dt, stats, mission, t, assistTarget) {
  if (p.dead || p.landed) return [];
  const events = [];
  let bank = input.roll, climb = input.pitch;
  if (assistTarget) {
    const want = Math.atan2(assistTarget.x - p.x, assistTarget.z - p.z);
    const err = angleWrap(want - p.heading);
    bank = clamp(err * 1.6, -1, 1);
    climb = clamp((assistTarget.alt - p.alt) / 150, -0.52, 0.85);
    const agl = p.alt - groundHeight(p.x, p.z);
    if (assistTarget.alt < 90 && agl < 150) climb = Math.max(climb, -0.2); // landing flare
    if (assistTarget.alt < 90 && agl < 70) bank = clamp(bank, -0.35, 0.35); // wings near level
    p.throttle = clamp(p.throttle + ((assistTarget.alt < 70 ? 0.45 : 0.78) - p.throttle) * dt * 1.5, 0.15, 1);
  }
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  p.roll += (bank * 0.85 - p.roll) * Math.min(1, dt * 5);
  p.pitch += (climb - p.pitch) * Math.min(1, dt * 4);
  const targetSpeed = FLIGHT.minSpeed + p.throttle * (stats.maxSpeed - FLIGHT.minSpeed) - p.pitch * 16;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 0.85);
  p.stalled = p.speed < stats.stall && p.alt > groundHeight(p.x, p.z) + 24;
  if (p.stalled) { p.pitch = Math.max(p.pitch - dt * 1.6, -0.8); events.push('stall'); }
  p.heading += Math.sin(p.roll) * stats.turn * dt * clamp(p.speed / 90, 0.45, 1.35);
  const lift = clamp((p.speed - stats.stall) / 55, -0.4, 1.25);
  p.vy = p.pitch * stats.climb * lift - (p.stalled ? FLIGHT.gravitySink * 2.4 : 0);
  const wind = windAt(mission, t);
  p.x += (Math.sin(p.heading) * p.speed + Math.sin(wind.dir) * wind.speed * 0.55) * dt;
  p.z += (Math.cos(p.heading) * p.speed + Math.cos(wind.dir) * wind.speed * 0.55) * dt;
  p.alt = clamp(p.alt + p.vy * dt, 0, FLIGHT.maxAlt);
  p.fuel = Math.max(0, p.fuel - dt * FLIGHT.fuelBurn * (0.35 + p.throttle));
  if (p.fuel <= 0) { p.throttle = 0; events.push('fuel-empty'); }
  const ash = ashDensity(p.x, p.z, p.alt);
  if (ash > 0.25) { p.hull -= ash * dt * 3.2; events.push('ash'); }
  const ground = groundHeight(p.x, p.z);
  if (p.alt <= ground + 4) {
    const gentle = p.vy > -17 && Math.abs(p.roll) < 0.38;
    const slowEnough = p.speed < 118;
    if (gentle && slowEnough) p.landed = { quality: landingQuality(p), water: isOverSea(p.x, p.z) };
    else { p.dead = p.vy <= -17 ? 'Hard impact — descent too fast' : 'Wingtip strike — landed banked'; }
    events.push(p.landed ? 'landed' : 'crashed');
  }
  if (p.hull <= 0) { p.dead = 'Hull burned through by ash and fire'; events.push('crashed'); }
  if (p.fuel <= 0 && p.alt <= ground + 30 && !p.landed) { p.dead = 'Out of fuel — ditched short'; events.push('crashed'); }
  return events;
}
export function landingQuality(p) {
  let score = 100 - Math.max(0, p.speed - 62) * 0.9 - Math.max(0, -p.vy - 4) * 3.4 - Math.abs(p.roll) * 42;
  score = Math.round(clamp(score, 5, 100));
  return { score, label: score > 85 ? 'GREASED IT' : score > 65 ? 'SMOOTH SPLASH' : score > 40 ? 'FIRM ARRIVAL' : 'ROUGH BUT HOME' };
}
export function tryScoop(p, stats, dt) {
  if (!isOverSea(p.x, p.z) || p.alt > 78 || p.speed < 48) return false;
  p.scooping = true;
  p.water = clamp(p.water + stats.scoopRate * dt, 0, stats.tankMax);
  p.speed = Math.max(46, p.speed - dt * 7);
  return p.water >= stats.tankMax - 0.5;
}
export function tryDouse(p, fire, dt) {
  if (p.water < 18) return 'empty';
  const d = Math.hypot(p.x - fire.x, p.z - fire.z);
  if (d > 540 || p.alt > fire.alt + 360) return 'far';
  p.spraying = true; p.water = Math.max(0, p.water - dt * 26);
  fire.health = Math.max(0, (fire.health ?? 100) - dt * 68);
  if (fire.health <= 0) { fire.doused = true; return 'doused'; }
  return 'spraying';
}
