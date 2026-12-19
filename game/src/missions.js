// Missions: eight sorties with different goals — douse, hoist, slalom, night landing, storm, race, finale.
export const MISSIONS = [
  { id: 1, name: 'First Douse', brief: 'Scoop from the bay, douse Pine Ridge, splash home.', wind: 5, night: 0, reward: 120,
    objectives: [
      { type: 'scoop', label: 'SCOOP water — skim the sea, hold SPACE', x: -300, z: 950, alt: 45 },
      { type: 'douse', label: 'DOUSE Pine Ridge Fire — SPACE over the flames', x: -620, z: 2150, alt: 355, fire: 'pine' },
      { type: 'land', label: 'Splash-land in the harbour bay', x: -1500, z: 2100, alt: 30 },
    ] },
  { id: 2, name: 'Twin Fire Fronts', brief: 'Two fronts, one tank. Refill between drops.', wind: 8, night: 0, reward: 180,
    objectives: [
      { type: 'scoop', label: 'SCOOP a full tank', x: 400, z: 900, alt: 45 },
      { type: 'douse', label: 'DOUSE Gull Rock Fire', x: 2050, z: 1250, alt: 220, fire: 'gull' },
      { type: 'scoop', label: 'SCOOP again — tank discipline!', x: 1600, z: 1700, alt: 45 },
      { type: 'douse', label: 'DOUSE Harbour Scrub Fire', x: -1150, z: 3150, alt: 200, fire: 'harbour' },
      { type: 'land', label: 'Land on the Caldera Strip', x: 0, z: 4300, alt: 198 },
    ] },
  { id: 3, name: 'Climber Hoist Rescue', brief: 'Hover slow over the ridge and winch them up.', wind: 7, night: 0, reward: 220,
    objectives: [
      { type: 'rescue', label: 'HOIST rescue — slow & low over the climbers, SPACE', x: 620, z: 2450, alt: 405 },
      { type: 'rescue', label: 'HOIST the second party at Ashfall', x: -180, z: 4950, alt: 360 },
      { type: 'land', label: 'Deliver survivors to Harbour Town', x: -1500, z: 2100, alt: 30 },
    ] },
  { id: 4, name: 'Ash-Gate Slalom', brief: 'Thread every ash plume ring. Ash eats hull.', wind: 10, night: 0, reward: 260,
    objectives: [
      { type: 'gate', label: 'Thread ash gate 1', x: -500, z: 1900, alt: 300 },
      { type: 'gate', label: 'Thread ash gate 2', x: 350, z: 2600, alt: 565 },
      { type: 'gate', label: 'Thread ash gate 3', x: -350, z: 3400, alt: 320 },
      { type: 'gate', label: 'Thread ash gate 4', x: 500, z: 4200, alt: 360 },
      { type: 'gate', label: 'Thread the final gate', x: 0, z: 5000, alt: 420 },
    ] },
  { id: 5, name: 'Night Flare Landing', brief: 'Dark water, lit strip. Trust the instruments.', wind: 6, night: 1, reward: 300,
    objectives: [
      { type: 'gate', label: 'Fly the lighthouse beacon ring', x: 1500, z: 3600, alt: 340 },
      { type: 'scoop', label: 'Night scoop in the moonlit bay', x: 700, z: 900, alt: 45 },
      { type: 'douse', label: 'DOUSE the Town Edge Fire by flare light', x: -520, z: 3650, alt: 210, fire: 'town' },
      { type: 'land', label: 'Flare landing on the Caldera Strip', x: 0, z: 4300, alt: 198 },
    ] },
  { id: 6, name: 'Storm Crosswind Delivery', brief: 'Medicine to Storm Reef through a gale.', wind: 26, night: 0, reward: 340,
    objectives: [
      { type: 'deliver', label: 'Deliver medicine — low pass over Storm Reef, SPACE', x: 2800, z: 4700, alt: 190 },
      { type: 'scoop', label: 'SCOOP in the storm swell', x: 1500, z: 2600, alt: 45 },
      { type: 'douse', label: 'DOUSE Ashfall Forest Fire', x: 420, z: 5050, alt: 415, fire: 'ashfall' },
      { type: 'land', label: 'Crosswind landing, Caldera Strip', x: 0, z: 4300, alt: 198 },
    ] },
  { id: 7, name: 'Rival Ace: Caldera Race', brief: 'Beat Captain Vex around the crater checkpoints.', wind: 9, night: 0, reward: 420, rival: true,
    objectives: [
      { type: 'gate', label: 'Race checkpoint — Palm Cay', x: -1900, z: 1500, alt: 300 },
      { type: 'gate', label: 'Race checkpoint — crater east', x: 950, z: 2600, alt: 520 },
      { type: 'gate', label: 'Race checkpoint — Lighthouse', x: 1500, z: 3600, alt: 380 },
      { type: 'gate', label: 'Race checkpoint — Ashfall', x: 300, z: 5200, alt: 480 },
      { type: 'land', label: 'Beat Vex home — Caldera Strip', x: 0, z: 4300, alt: 198 },
    ] },
  { id: 8, name: 'Finale: Eruption Evacuation', brief: 'The mountain wakes. Everyone out, then douse the rim.', wind: 14, night: 0, reward: 600,
    objectives: [
      { type: 'rescue', label: 'Evacuate the crater observatory crew', x: 240, z: 2750, alt: 560 },
      { type: 'scoop', label: 'SCOOP a full tank, fast', x: -1200, z: 1100, alt: 45 },
      { type: 'douse', label: 'DOUSE the Caldera Rim Fire', x: 560, z: 4150, alt: 320, fire: 'caldera' },
      { type: 'rescue', label: 'Last hoist — lighthouse keeper', x: 1500, z: 3600, alt: 340 },
      { type: 'land', label: 'Final landing — bring her home', x: 0, z: 4300, alt: 198 },
    ] },
];
export function missionById(id) { return MISSIONS.find((m) => m.id === id) || MISSIONS[0]; }
export function starsFor(timeSec, hull, parSec = 240) {
  let s = 1; if (hull > 55) s++; if (timeSec < parSec) s++; return s;
}
export const ACHIEVEMENTS = [
  'First Splash', 'Twin Douse', 'Hoist Hero', 'Ash Runner',
  'Night Owl', 'Storm Rider', 'Ace Beater', 'Squadron Champion',
];
