// EMBERWING main: game state, objective loop (scoop → douse → rescue → land), screens, shot staging.
import { clamp, fmtTime, KEYS_HELP } from './config.js';
import { ISLANDS, groundHeight } from './terrain.js';
import { FIRE_SITES, ASH_GATES } from './volcano.js';
import { MISSIONS, missionById, starsFor, ACHIEVEMENTS } from './missions.js';
import { freshHangar, statsFor, buyUpgrade, UPGRADES } from './upgrades.js';
import { freshPlane, stepPlane, tryScoop, tryDouse } from './physics.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawScene, drawMissionMapHangar, drawEndScreen } from './render.js';
import { drawTopHud, drawWarnings, drawMinimap, bigTitle } from './hud.js';
import { drawInstruments } from './instruments.js';
import { roundRect } from './seaplane.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280; canvas.height = 480;
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'title', selected: 1, mission: MISSIONS[0], objective: null, objectiveIndex: 0,
  plane: null, stats: null, hangar: freshHangar(), fires: [], gates: ASH_GATES,
  particles: [], score: 0, missionTime: 0, assist: false, paused: false, help: false,
  toast: null, lastStars: 0, lastReward: 0, landingLabel: '', rival: null, hoistTimer: 0,
  upgradeFocus: 0, timeScale: 1, islands: ISLANDS, alarmAt: 0, coverShot: shot === 'cover',
};
try {
  const saved = localStorage.getItem('emberwing-hangar');
  if (saved && !shot) state.hangar = { ...freshHangar(), ...JSON.parse(saved) };
} catch { /* private mode: fly with a fresh hangar */ }
function save() { try { localStorage.setItem('emberwing-hangar', JSON.stringify(state.hangar)); } catch { /* ignore */ } }
function resetFires() { state.fires = FIRE_SITES.map((f) => ({ ...f, doused: false, health: 100 })); }
function toast(text, t) { state.toast = { text, until: t + 3.2 }; }

function startMission(id, t = 0) {
  state.mission = missionById(id); state.selected = id;
  state.stats = statsFor(state.hangar);
  state.plane = freshPlane(state.stats);
  state.objectiveIndex = 0; state.objective = state.mission.objectives[0];
  state.score = 0; state.missionTime = 0; state.paused = false; state.help = false;
  state.hoistTimer = 0; state.particles = []; resetFires();
  state.rival = state.mission.rival ? { x: -300, z: 200, alt: 320, leg: 0, prog: 0 } : null;
  state.gates = state.mission.objectives.filter((o) => o.type === 'gate');
  state.screen = 'fly';
  toast(`${state.mission.name}: ${state.mission.brief}`, t);
  const el = document.getElementById('status');
  if (el) el.textContent = `Emberwing mission ${state.mission.name}. ${state.objective.label}`;
}
function stageCover() {
  startMission(1);
  Object.assign(state.plane, { x: 350, z: 700, alt: 360, heading: -0.08, speed: 112, throttle: 0.8, roll: 0.13, pitch: 0.05, water: 86, fuel: 88, spraying: true });
  state.toast = null;
  state.objectiveIndex = 1; state.objective = state.mission.objectives[1]; state.score = 1250;
  state.fires.find((f) => f.id === 'pine').health = 62;
}
if (shot === 'cover') stageCover();
else if (shot === 'map') {
  resetFires(); state.stats = statsFor(state.hangar); state.plane = freshPlane(state.stats);
  state.selected = 2; state.hangar.coins = 420; state.hangar.unlocked = 4;
  state.hangar.stars = { 1: 3, 2: 2 }; state.hangar.levels = { engine: 1, wings: 1, tank: 2, armor: 0, scoop: 1 };
  state.hangar.achievements = ['First Splash', 'Twin Douse'];
  state.screen = 'map';
} else if (shot === 'win') {
  startMission(8); state.objectiveIndex = 5; state.objective = null; state.score = 4850;
  state.lastStars = 3; state.lastReward = 600; state.landingLabel = 'GREASED IT · splashdown 94/100';
  Object.assign(state.plane, { x: 0, z: 3600, alt: 300, heading: 0, speed: 88, water: 40, hull: 92, roll: -0.3 });
  state.fires.forEach((f) => { f.doused = true; }); state.screen = 'win';
} else if (shot === 'lose') {
  startMission(6); state.objectiveIndex = 2; state.score = 950;
  Object.assign(state.plane, { x: 900, z: 2900, alt: 210, heading: 0.4, speed: 64, roll: 0.65, pitch: -0.5, water: 0, fuel: 0, hull: 18 });
  state.plane.dead = 'Out of fuel in the storm — ditched short of Ashfall';
  state.screen = 'lose';
} else { stageCover(); state.screen = 'title'; state.coverShot = false; }

const input = createInput(canvas, (key) => {
  audio.unlock();
  const t = performance.now() / 1000;
  if (state.screen === 'title') {
    if (key === 'enter' || key === 'click') { state.screen = 'map'; audio.click(); }
    else if (key === ' ') startMission(state.selected, t);
    return;
  }
  if (state.screen === 'map') {
    if (/^[1-8]$/.test(key)) { state.selected = Number(key); audio.click(); }
    else if (key === 'enter') { if (state.selected <= state.hangar.unlocked) startMission(state.selected, t); else toast('Locked — finish the previous sortie', t); }
    else if (key === 'u') { state.upgradeFocus = (state.upgradeFocus + 1) % UPGRADES.length; audio.click(); }
    else if (key === ' ') buyRow(state.upgradeFocus, t);
    else if (key === 'click') mapClick(t);
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    if (key === 'r') startMission(state.mission.id, t);
    else if (key === 'm' || key === 'escape') state.screen = 'map';
    else if (key === 'enter' && state.screen === 'win') startMission(Math.min(8, state.mission.id + 1), t);
    return;
  }
  // fly
  if (key === 'p') state.paused = !state.paused;
  else if (key === 'h') state.help = !state.help;
  else if (key === 'r') startMission(state.mission.id, t);
  else if (key === 'm') toast(audio.toggleMute() ? 'Muted' : 'Sound on', t);
  else if (key === 'f') { state.assist = !state.assist; toast(state.assist ? 'Flight assist ON' : 'Flight assist OFF', t); }
  else if (key === 'escape') state.screen = 'map';
  else if (key === 'enter' && state.plane.landed) takeOffAgain(t);
});
function buyRow(i, t) {
  const r = buyUpgrade(state.hangar, UPGRADES[i].id);
  toast(r.ok ? `${UPGRADES[i].name} upgraded to Lv${r.level}!` : `Cannot buy: ${r.why}`, t);
  if (r.ok) { audio.chime(); save(); } else audio.alarm();
}
function mapClick(t) {
  const { mouseX: x, mouseY: y } = input;
  MISSIONS.forEach((m, i) => {
    const cx = 544 + (i % 2) * 196, cy = 100 + Math.floor(i / 2) * 90;
    if (x >= cx && x <= cx + 186 && y >= cy && y <= cy + 82) {
      if (state.selected === m.id && m.id <= state.hangar.unlocked) startMission(m.id, t);
      else state.selected = m.id;
    }
  });
  UPGRADES.forEach((u, i) => {
    const ry = 178 + i * 42;
    if (x >= 968 && x <= 1240 && y >= ry && y <= ry + 36) { state.upgradeFocus = i; buyRow(i, t); }
  });
}
function takeOffAgain(t) {
  const p = state.plane;
  p.landed = null; p.alt = groundHeight(p.x, p.z) + 90; p.speed = 88; p.throttle = 0.8; p.pitch = 0.3;
  toast('Back in the air — objective still ahead!', t);
}
function completeObjective(t) {
  const o = state.objective;
  state.score += o.type === 'douse' ? 450 : o.type === 'rescue' ? 400 : 250;
  audio.chime(); burst(o.x, o.z, o.alt, '#ffd166', 26);
  state.objectiveIndex++; state.hoistTimer = 0;
  if (state.objectiveIndex >= state.mission.objectives.length) return winMission(t);
  state.objective = state.mission.objectives[state.objectiveIndex];
  toast(`✓ ${o.label.split('—')[0].trim()} — next: ${state.objective.label}`, t);
}
function winMission(t) {
  const m = state.mission;
  state.lastStars = starsFor(state.missionTime, state.plane.hull);
  state.lastReward = m.reward + state.lastStars * 40;
  state.score += Math.max(0, 600 - Math.floor(state.missionTime)) + Math.round(state.plane.hull) * 4;
  state.hangar.coins += state.lastReward;
  state.hangar.stars[m.id] = Math.max(state.hangar.stars[m.id] || 0, state.lastStars);
  state.hangar.unlocked = Math.max(state.hangar.unlocked, Math.min(8, m.id + 1));
  const ach = ACHIEVEMENTS[m.id - 1];
  if (ach && !state.hangar.achievements.includes(ach)) state.hangar.achievements.push(ach);
  state.objective = null; state.screen = 'win'; audio.fanfare(); save();
  burst(state.plane.x, state.plane.z, state.plane.alt + 60, '#53e08a', 60);
}
function burst(x, z, alt, color, n) {
  for (let i = 0; i < n; i++) state.particles.push({
    x, z, alt, vx: (Math.random() - 0.5) * 130, vz: (Math.random() - 0.5) * 130,
    va: Math.random() * 90, life: 1, color, size: 14 + Math.random() * 20 });
}
function updateObjective(dt, t) {
  const p = state.plane, o = state.objective;
  if (!o || p.dead) return;
  const d = Math.hypot(p.x - o.x, p.z - o.z);
  p.scooping = false; p.spraying = false; p.hoisting = false;
  if (o.type === 'gate') {
    if (d < 330 && Math.abs(p.alt - o.alt) < 210) completeObjective(t);
    return;
  }
  if (o.type === 'land') {
    if (p.landed) {
      state.landingLabel = `${p.landed.quality.label} · ${p.landed.water ? 'splashdown' : 'touchdown'} ${p.landed.quality.score}/100`;
      state.score += p.landed.quality.score * 3;
      if (d < 1100) completeObjective(t);
      else toast('Landed away from the target — ENTER to take off again', t);
    }
    return;
  }
  if (!input.action) { state.hoistTimer = Math.max(0, state.hoistTimer - dt); return; }
  if (o.type === 'scoop') {
    if (tryScoop(p, state.stats, dt)) { audio.splash(); completeObjective(t); }
    else if (p.scooping) { if (Math.random() < 0.5) burst(p.x, p.z - 40, 12, '#bff3ec', 2); }
    else toast(p.alt > 78 ? 'Too high to scoop — skim the sea!' : 'Scoop over open sea, speed up!', t);
  } else if (o.type === 'douse') {
    if (p.water < state.stats.tankMax - 2 && tryScoop(p, state.stats, dt) === false && p.scooping) {
      toast('Refilling tank from the sea…', t); return;
    }
    if (p.scooping && p.water >= state.stats.tankMax - 2) { toast('Tank full — back to the fire!', t); return; }
    const fire = state.fires.find((f) => f.id === o.fire);
    const r = tryDouse(p, fire, dt);
    if (r === 'doused') { audio.splash(); burst(fire.x, fire.z, fire.alt + 90, '#bff3ec', 50); completeObjective(t); }
    else if (r === 'spraying') { audio.spray(); burst(p.x, p.z + 120, p.alt - 40, '#7fd8f2', 3); }
    else if (r === 'empty') toast('Tank empty — SCOOP from the sea first!', t);
    else toast('Get closer over the fire front to DOUSE', t);
  } else if (o.type === 'rescue' || o.type === 'deliver') {
    if (d < 430 && Math.abs(p.alt - o.alt) < 190 && p.speed < 122) {
      p.hoisting = o.type === 'rescue';
      state.hoistTimer += dt;
      toast(`${o.type === 'rescue' ? 'Hoisting…' : 'Dropping supplies…'} ${Math.min(100, Math.round(state.hoistTimer / 1.2 * 100))}%`, t);
      if (state.hoistTimer >= 1.2) completeObjective(t);
    } else toast(o.type === 'rescue' ? 'Slow down & get low over them to HOIST' : 'Low, slow pass over the drop zone', t);
  }
}
function update(dt, t) {
  if (shot) return; // staged screenshot: frozen real render, animations still draw
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.z += pt.vz * dt; pt.alt += pt.va * dt; pt.va -= 60 * dt; pt.life -= dt * 0.8;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  if (state.screen !== 'fly' || state.paused || state.help) { audio.setEngine(0, 0, false); return; }
  const steps = Math.max(1, Math.round(state.timeScale));
  for (let i = 0; i < steps; i++) {
    const sdt = Math.min(dt, 0.05);
    state.missionTime += sdt;
    input.poll(true);
    let assistTarget = state.objective && state.objective.type === 'land'
      ? { ...state.objective, alt: state.objective.alt - 55 } : state.objective;
    if (state.objective && state.objective.type === 'douse' && state.plane.water < 25) {
      const bays = [[-300, 950], [1600, 1700], [-1500, 2100], [1500, 2600]];
      bays.sort((a, b) => Math.hypot(a[0] - state.plane.x, a[1] - state.plane.z) - Math.hypot(b[0] - state.plane.x, b[1] - state.plane.z));
      assistTarget = { x: bays[0][0], z: bays[0][1], alt: 45 };
    }
    const events = stepPlane(state.plane, input, sdt, state.stats, state.mission, t,
      state.assist ? assistTarget : null);
    if (events.includes('stall') && t > state.alarmAt) { audio.alarm(); state.alarmAt = t + 1.1; }
    if (events.includes('landed')) { audio.splash(); burst(state.plane.x, state.plane.z, state.plane.alt + 16, '#ffffff', 34); }
    if (events.includes('crashed')) { audio.thud(); state.screen = 'lose'; }
    updateObjective(sdt, t);
    if (state.screen === 'fly' && state.plane.landed && state.assist) takeOffAgain(t);
    if (state.rival) {
      const target = state.mission.objectives[Math.min(state.rival.leg, state.mission.objectives.length - 1)];
      const dx = target.x - state.rival.x, dz = target.z - state.rival.z, dd = Math.hypot(dx, dz) || 1;
      state.rival.x += dx / dd * 86 * sdt; state.rival.z += dz / dd * 86 * sdt;
      state.rival.alt += (target.alt - state.rival.alt) * sdt;
      if (dd < 260 && state.rival.leg < state.mission.objectives.length - 1) state.rival.leg++;
    }
    if (state.screen !== 'fly') break;
  }
  audio.setEngine(state.plane.throttle, state.plane.speed, true);
}
function drawTitle(t) {
  drawScene(ctx, state, t);
  ctx.fillStyle = 'rgba(8,30,42,0.45)'; ctx.fillRect(0, 0, 1280, 480);
  bigTitle(ctx, 'EMBERWING', 104, 92, '#ffd166');
  bigTitle(ctx, 'VOLCANO RESCUE SQUADRON', 152, 36, '#ffffff');
  ctx.fillStyle = '#e83a2a'; roundRect(ctx, 390, 172, 500, 62, 16); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; roundRect(ctx, 390, 172, 500, 62, 16); ctx.stroke();
  bigTitle(ctx, 'SCOOP & DOUSE', 216, 46, '#ffffff');
  ctx.fillStyle = '#fff'; ctx.font = '900 22px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('Scoop the sea · douse the fires · hoist the stranded · land her home', 640, 272);
  ctx.font = 'bold 19px system-ui'; ctx.fillStyle = '#d9f2f8';
  ctx.fillText('8 sorties · upgrade hangar · ash, storm & a rival ace', 640, 302);
  const pulse = 1 + Math.sin(t * 4) * 0.03;
  ctx.save(); ctx.translate(640, 392); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd166'; roundRect(ctx, -250, -30, 500, 60, 16); ctx.fill();
  ctx.fillStyle = '#10222e'; ctx.font = '900 27px system-ui';
  ctx.fillText('ENTER — MISSION MAP', 0, 10); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px system-ui';
  ctx.fillText('SPACE fly sortie 1 now · ←→ bank · ↑↓ climb · Q/E throttle · SPACE scoop/douse/hoist · F assist', 640, 452);
}
function drawOverlayPanel(title, lines) {
  ctx.fillStyle = 'rgba(6,22,36,0.72)'; ctx.fillRect(0, 0, 1280, 480);
  ctx.fillStyle = 'rgba(8,34,50,0.97)'; roundRect(ctx, 340, 70, 600, 340, 22); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; roundRect(ctx, 340, 70, 600, 340, 22); ctx.stroke();
  bigTitle(ctx, title, 132, 44, '#ffd166');
  ctx.textAlign = 'left'; ctx.font = 'bold 21px system-ui';
  lines.forEach(([a, b], i) => {
    ctx.fillStyle = '#ffd166'; ctx.fillText(a, 392, 182 + i * 38);
    ctx.fillStyle = '#fff'; ctx.fillText(b, 640, 182 + i * 38);
  });
}
function draw(t) {
  if (state.screen === 'title') return drawTitle(t);
  if (state.screen === 'map') {
    drawMissionMapHangar(ctx, state, t);
    const u = UPGRADES[state.upgradeFocus];
    ctx.strokeStyle = '#53e08a'; ctx.lineWidth = 3;
    roundRect(ctx, 966, 176 + state.upgradeFocus * 42, 276, 40, 10); ctx.stroke();
    ctx.fillStyle = '#53e08a'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(`SPACE buy ${u.name}`, 1246, 94);
    if (state.toast && state.toast.until > t) {
      ctx.fillStyle = 'rgba(8,30,42,0.92)'; roundRect(ctx, 340, 430, 600, 34, 10); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.font = '900 18px system-ui'; ctx.fillText(state.toast.text, 640, 453);
    }
    return;
  }
  if (state.screen === 'win') return drawEndScreen(ctx, state, t, true);
  if (state.screen === 'lose') return drawEndScreen(ctx, state, t, false);
  drawScene(ctx, state, t);
  drawTopHud(ctx, { ...state, coins: state.hangar.coins });
  drawMinimap(ctx, state);
  drawInstruments(ctx, state.plane, state.stats);
  drawWarnings(ctx, state, t);
  // Signature mechanic ribbon, centre-bottom between the instrument clusters
  if (state.coverShot) {
    ctx.fillStyle = '#e83a2a'; roundRect(ctx, 415, 402, 450, 62, 16); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; roundRect(ctx, 415, 402, 450, 62, 16); ctx.stroke();
    bigTitle(ctx, 'SCOOP & DOUSE', 447, 44, '#ffffff');
  } else {
    ctx.fillStyle = 'rgba(8,30,42,0.88)'; roundRect(ctx, 452, 424, 376, 42, 12); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; roundRect(ctx, 452, 424, 376, 42, 12); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 19px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('SPACE = SCOOP · DOUSE · HOIST', 640, 452);
  }
  if (state.paused) drawOverlayPanel('⏸ PAUSED', [['P', 'resume'], ['H', 'help'], ['R', 'restart sortie'], ['ESC', 'mission map']]);
  else if (state.help) drawOverlayPanel('HOW TO FLY', KEYS_HELP);
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  update(dt, t); draw(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__ember = { state, startMission, version: 'emberwing-2.0', fmtTime };
