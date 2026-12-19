// Upgrade hangar: engine, wings, tank, armour and scoop — bought with mission coins.
export const UPGRADES = [
  { id: 'engine', name: 'ENGINE', desc: '+top speed & climb', max: 3, cost: [80, 160, 300], icon: '⚙' },
  { id: 'wings', name: 'WINGS', desc: '+turn & low-speed lift', max: 3, cost: [70, 150, 280], icon: '✈' },
  { id: 'tank', name: 'WATER TANK', desc: '+capacity per scoop', max: 3, cost: [60, 140, 260], icon: '💧' },
  { id: 'armor', name: 'HULL ARMOUR', desc: '+hull vs ash & bumps', max: 3, cost: [70, 150, 280], icon: '🛡' },
  { id: 'scoop', name: 'SCOOP', desc: 'faster water pickup', max: 3, cost: [50, 120, 240], icon: '≈' },
];
export function freshHangar() {
  return { coins: 150, levels: { engine: 0, wings: 0, tank: 0, armor: 0, scoop: 0 },
    stars: {}, unlocked: 1, achievements: [] };
}
export function statsFor(hangar) {
  const L = hangar.levels;
  return {
    maxSpeed: 150 + L.engine * 14, climb: 46 + L.engine * 7,
    turn: 0.62 + L.wings * 0.09, stall: 42 - L.wings * 3,
    tankMax: 100 + L.tank * 45, hullMax: 100 + L.armor * 30,
    scoopRate: 55 + L.scoop * 30,
  };
}
export function buyUpgrade(hangar, id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u) return { ok: false, why: 'unknown' };
  const lvl = hangar.levels[id];
  if (lvl >= u.max) return { ok: false, why: 'MAX level' };
  const cost = u.cost[lvl];
  if (hangar.coins < cost) return { ok: false, why: `need ${cost} coins` };
  hangar.coins -= cost; hangar.levels[id]++;
  return { ok: true, cost, level: hangar.levels[id] };
}
export function totalStars(hangar) { return Object.values(hangar.stars).reduce((a, b) => a + b, 0); }
