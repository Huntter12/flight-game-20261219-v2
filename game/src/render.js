// Render: golden-hour pseudo-3D chase view — teal sea, volcanic islands, lava, fires, ash gates.
import { VIEW, PALETTE as P, clamp, makeRng } from './config.js';
import { ISLANDS, TREES, HOUSES, BOATS, ROCKS, RUNWAY, LIGHTHOUSE, groundHeight } from './terrain.js';
import { VOLCANO, CLOUDS, BIRDS, BALLOONS, DRONES, lavaBombs, fireIntensity } from './volcano.js';
import { drawSeaplane, roundRect } from './seaplane.js';
import { drawReticle, bigTitle } from './hud.js';
import { MISSIONS, ACHIEVEMENTS } from './missions.js';
import { UPGRADES, totalStars } from './upgrades.js';

export function projector(plane) {
  const horizon = VIEW.horizon + plane.pitch * 52;
  const camAlt = plane.alt + 58;
  const sh = Math.sin(plane.heading), ch = Math.cos(plane.heading);
  return {
    horizon,
    project(x, z, alt = 0) {
      const dx = x - plane.x, dz = z - plane.z;
      const fwd = dx * sh + dz * ch, right = dx * ch - dz * sh;
      if (fwd < 45) return null;
      const s = VIEW.focal / fwd;
      return { x: 640 + right * s, y: horizon + (camAlt - alt) * s, s, fwd };
    },
  };
}
const stars = Array.from({ length: 130 }, () => { const r = makeRng(99); return [r() * 1280, r() * 220, r() * 2 + 0.6]; });

export function drawScene(ctx, state, t) {
  const { plane, mission } = state;
  const night = mission && mission.night;
  const proj = projector(plane);
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, proj.horizon + 60);
  if (night) { sky.addColorStop(0, '#0a1c3a'); sky.addColorStop(0.7, '#274a72'); sky.addColorStop(1, '#7a5a7a'); }
  else { sky.addColorStop(0, P.skyTop); sky.addColorStop(0.55, P.skyMid); sky.addColorStop(0.88, '#ffe3ae'); sky.addColorStop(1, '#ffb877'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 480);
  if (night) { ctx.fillStyle = '#fff'; for (const [x, y, r] of stars) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + x); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
    ctx.fillStyle = '#fdf6d8'; ctx.beginPath(); ctx.arc(1050, 86, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#274a72'; ctx.beginPath(); ctx.arc(1068, 76, 30, 0, 7); ctx.fill();
  } else {
    const sunX = 395 + Math.sin(-plane.heading) * 300;
    const glow = ctx.createRadialGradient(sunX, 132, 10, sunX, 132, 260);
    glow.addColorStop(0, 'rgba(255,243,196,0.95)'); glow.addColorStop(0.25, 'rgba(255,205,120,0.55)'); glow.addColorStop(1, 'rgba(255,180,100,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 1280, 380);
    ctx.fillStyle = P.sun; ctx.beginPath(); ctx.arc(sunX, 132, 40, 0, 7); ctx.fill();
  }
  // Clouds
  for (const c of CLOUDS) {
    const p = proj.project(c.x, c.z, c.alt); if (!p || p.x < -260 || p.x > 1540) continue;
    const w = Math.min(330, 190 * c.s * p.s); if (w < 14) continue;
    ctx.fillStyle = night ? 'rgba(40,60,95,0.8)' : 'rgba(255,250,240,0.92)';
    for (const [ox, oy, rr] of [[0, 0, 0.5], [-0.42, 0.1, 0.36], [0.42, 0.08, 0.4], [0.1, -0.2, 0.38]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * w * 0.4, rr * w, rr * w * 0.42, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = night ? 'rgba(20,35,60,0.5)' : 'rgba(255,190,140,0.55)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + w * 0.14, w * 0.52, w * 0.13, 0, 0, 7); ctx.fill();
  }
  // Sea
  const sea = ctx.createLinearGradient(0, proj.horizon, 0, 480);
  if (night) { sea.addColorStop(0, '#14405e'); sea.addColorStop(1, '#082a44'); }
  else { sea.addColorStop(0, '#2fb3b8'); sea.addColorStop(0.35, P.seaMid); sea.addColorStop(1, P.seaDeep); }
  ctx.fillStyle = sea; ctx.fillRect(0, proj.horizon, 1280, 480 - proj.horizon);
  // Sun glitter + wave rows rushing past
  ctx.strokeStyle = night ? 'rgba(220,240,255,0.5)' : 'rgba(255,240,190,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let row = 0; row < 15; row++) {
    const fwd = 140 + row * row * 26 + ((plane.z * 2 + t * 30) % 60);
    const y = proj.horizon + (plane.alt + 58) * VIEW.focal / fwd;
    if (y > 486) continue;
    const spread = 60 + row * 46;
    for (let i = -3; i <= 3; i++) {
      const x = 640 + i * spread + Math.sin(t * 2 + row * 2.7 + i) * 22;
      const len = 16 + row * 7;
      ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.8 + row + i * 1.7));
      ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // World features far -> near
  const items = [];
  for (const isl of ISLANDS) items.push({ kind: 'island', x: isl.x, z: isl.z, isl });
  for (const b of BOATS) items.push({ kind: 'boat', ...b });
  for (const r of ROCKS) items.push({ kind: 'rock', ...r });
  for (const f of state.fires) items.push({ kind: 'fire', x: f.x, z: f.z, fire: f });
  for (const g of state.gates || []) items.push({ kind: 'gate', ...g });
  for (const b of BALLOONS) items.push({ kind: 'balloon', ...b });
  for (const d of DRONES) items.push({ kind: 'drone', x: d.x + Math.sin(t * 0.7 + d.ph) * 160, z: d.z, alt: d.alt + Math.sin(t * 1.3 + d.ph) * 22 });
  items.sort((a, b) => Math.hypot(b.x - plane.x, b.z - plane.z) - Math.hypot(a.x - plane.x, a.z - plane.z));
  for (const it of items) {
    if (it.kind === 'island') drawIsland(ctx, proj, it.isl, t, night);
    else if (it.kind === 'boat') drawBoat(ctx, proj, it, t);
    else if (it.kind === 'rock') { const p = proj.project(it.x, it.z, 8); if (p && p.s > 0.02) {
      ctx.fillStyle = '#5d6a6e'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 46 * it.s * p.s, 20 * it.s * p.s, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 52 * it.s * p.s, 8 * it.s * p.s, 0, 0, 7); ctx.fill(); } }
    else if (it.kind === 'fire') drawFire(ctx, proj, it.fire, t, state.objective && state.objective.fire === it.fire.id);
    else if (it.kind === 'gate') drawGate(ctx, proj, it, t, state);
    else if (it.kind === 'balloon') { const p = proj.project(it.x, it.z, it.alt + Math.sin(t + it.x) * 14); if (p) {
      const r = 62 * p.s; if (r > 4) { ctx.fillStyle = it.c; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(p.x - r * 0.22, p.y - r, r * 0.44, r * 2);
        ctx.strokeStyle = '#5a4632'; ctx.lineWidth = Math.max(1, r * 0.06);
        ctx.beginPath(); ctx.moveTo(p.x - r * 0.5, p.y + r * 0.8); ctx.lineTo(p.x - r * 0.25, p.y + r * 1.5);
        ctx.moveTo(p.x + r * 0.5, p.y + r * 0.8); ctx.lineTo(p.x + r * 0.25, p.y + r * 1.5); ctx.stroke();
        ctx.fillStyle = '#8a5a34'; ctx.fillRect(p.x - r * 0.3, p.y + r * 1.5, r * 0.6, r * 0.45); } } }
    else if (it.kind === 'drone') { const p = proj.project(it.x, it.z, it.alt); if (p) { const r = 44 * p.s;
      if (r > 3) { ctx.fillStyle = '#22303c'; roundRect(ctx, p.x - r, p.y - r * 0.3, r * 2, r * 0.6, r * 0.3); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
        for (const dx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(p.x + dx * r * 1.5, p.y - r * 0.55); ctx.lineTo(p.x + dx * r * 0.7, p.y - r * 0.55); ctx.stroke(); }
        ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ff4040' : '#ffd166'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.22, 0, 7); ctx.fill(); } } }
  }
  drawTreesHouses(ctx, proj, plane);
  drawRunway(ctx, proj, t, night);
  drawLighthouse(ctx, proj, t, night);
  for (const bomb of lavaBombs(t)) { const p = proj.project(bomb.x, bomb.z, bomb.alt); if (p) {
    ctx.fillStyle = P.lavaHot; ctx.shadowColor = P.lava; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(3, 20 * p.s), 0, 7); ctx.fill(); ctx.shadowBlur = 0; } }
  // Birds
  ctx.strokeStyle = 'rgba(16,34,46,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const b of BIRDS) { const p = proj.project(b.x + Math.sin(t * 0.5 + b.ph) * 220, b.z, b.alt + Math.sin(t * 2 + b.ph) * 12);
    if (!p) continue; const w = 34 * p.s; if (w < 4 || w > 90) continue;
    const flap = Math.sin(t * 9 + b.ph) * w * 0.45;
    ctx.beginPath(); ctx.moveTo(p.x - w, p.y - flap); ctx.quadraticCurveTo(p.x - w * 0.4, p.y + w * 0.2, p.x, p.y);
    ctx.quadraticCurveTo(p.x + w * 0.4, p.y + w * 0.2, p.x + w, p.y - flap); ctx.stroke(); }
  // Particles (spray, steam, sparks, confetti)
  for (const pt of state.particles) { const p = proj.project(pt.x, pt.z, pt.alt); if (!p) continue;
    ctx.globalAlpha = clamp(pt.life, 0, 1); ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, pt.size * p.s), 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // Rival ace
  if (state.rival) { const p = proj.project(state.rival.x, state.rival.z, state.rival.alt);
    if (p) drawSeaplane(ctx, p.x, p.y, clamp(p.s * 0.55, 0.08, 0.6), Math.sin(t) * 0.4, 0, t, {}); }
  // Objective reticle / edge arrow
  if (state.objective && state.screen === 'fly') {
    const o = state.objective, p = proj.project(o.x, o.z, o.alt);
    const label = { scoop: 'SCOOP HERE', douse: 'DOUSE!', rescue: 'HOIST RESCUE', gate: 'ASH GATE', land: 'LAND HERE', deliver: 'DELIVER' }[o.type] || 'TARGET';
    if (p && p.x > 60 && p.x < 1220 && p.y > 130 && p.y < 430) drawReticle(ctx, p.x, p.y, label, t, o.type === 'douse' ? '#ff8a3a' : '#ffd166');
    else {
      const bearing = Math.atan2(o.x - plane.x, o.z - plane.z) - plane.heading;
      const ax = 640 + Math.sin(bearing) * 430, ay = 250 - Math.cos(bearing) * 60;
      ctx.save(); ctx.translate(ax, clamp(ay, 150, 360)); ctx.rotate(bearing);
      ctx.fillStyle = '#ffd166'; ctx.strokeStyle = P.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(24, 20); ctx.lineTo(0, 8); ctx.lineTo(-24, 20); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#fff'; ctx.font = '900 18px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(label, ax, clamp(ay, 150, 360) + 52);
    }
  }
  // The hero seaplane, huge centre-frame
  const planeY = 306 - plane.pitch * 26 + Math.sin(t * 2.2) * 3;
  ctx.fillStyle = 'rgba(0,40,55,0.28)';
  ctx.beginPath(); ctx.ellipse(640, 452, 240 - plane.alt * 0.12, 20, 0, 0, 7); ctx.fill();
  drawSeaplane(ctx, 640, planeY, 0.9, plane.roll, plane.pitch, t,
    { spraying: plane.spraying, scooping: plane.scooping, hoisting: plane.hoisting, water: plane.water / (state.stats ? state.stats.tankMax : 100) });
  if (night) { ctx.fillStyle = 'rgba(6,16,40,0.18)'; ctx.fillRect(0, 0, 1280, 480); }
}

function drawIsland(ctx, proj, isl, t, night) {
  const base = proj.project(isl.x, isl.z, 0); if (!base) return;
  const w = isl.r * 2 * base.s; if (w < 8) return;
  const peak = proj.project(isl.x, isl.z, isl.h);
  // Beach + shallows
  ctx.fillStyle = 'rgba(160,240,225,0.55)';
  ctx.beginPath(); ctx.ellipse(base.x, base.y, w * 0.56, w * 0.09, 0, 0, 7); ctx.fill();
  ctx.fillStyle = P.sand;
  ctx.beginPath(); ctx.ellipse(base.x, base.y, w * 0.5, w * 0.07, 0, 0, 7); ctx.fill();
  // Cone body with lit / shadow faces
  const left = base.x - w * 0.46, right = base.x + w * 0.46;
  const g = ctx.createLinearGradient(left, 0, right, 0);
  if (isl.volcano) { g.addColorStop(0, '#a87a5c'); g.addColorStop(0.45, '#c08d68'); g.addColorStop(0.62, '#96755c'); g.addColorStop(1, '#77573f'); }
  else { g.addColorStop(0, '#4fbb67'); g.addColorStop(0.5, '#2f9450'); g.addColorStop(1, '#1e6e3c'); }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(left, base.y);
  ctx.quadraticCurveTo(base.x - w * 0.18, peak.y + (base.y - peak.y) * 0.25, peak.x, peak.y);
  ctx.quadraticCurveTo(base.x + w * 0.18, peak.y + (base.y - peak.y) * 0.25, right, base.y);
  ctx.closePath(); ctx.fill();
  // Contour bands
  ctx.strokeStyle = isl.volcano ? 'rgba(40,26,20,0.35)' : 'rgba(16,80,40,0.4)'; ctx.lineWidth = Math.max(1, w * 0.008);
  for (let i = 1; i < 4; i++) { const f = i / 4, y = peak.y + (base.y - peak.y) * f, hw = w * 0.46 * f;
    ctx.beginPath(); ctx.ellipse(base.x, y, hw, hw * 0.16, 0, 0.15, Math.PI - 0.15); ctx.stroke(); }
  if (isl.volcano) {
    // Crater glow + lava river + smoke plume
    const craterW = w * 0.052;
    ctx.fillStyle = '#3a2a24'; ctx.beginPath(); ctx.ellipse(peak.x, peak.y, craterW, craterW * 0.32, 0, 0, 7); ctx.fill();
    ctx.fillStyle = P.lava; ctx.shadowColor = P.lava; ctx.shadowBlur = 26;
    ctx.beginPath(); ctx.ellipse(peak.x, peak.y, craterW * 0.72, craterW * 0.22, 0, 0, 7); ctx.fill();
    ctx.fillStyle = P.lavaHot; ctx.beginPath(); ctx.ellipse(peak.x, peak.y, craterW * 0.4, craterW * 0.12, 0, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = P.lava; ctx.lineCap = 'round';
    for (const [off, width] of [[0.05, 0.017], [-0.14, 0.01], [0.2, 0.008]]) {
      ctx.lineWidth = Math.max(2, w * width); ctx.beginPath();
      let x = peak.x, y = peak.y;
      ctx.moveTo(x, y);
      for (let i = 1; i <= 5; i++) { const f = i / 5;
        x = peak.x + clamp((off * 2.2 + Math.sin(i * 2.1 + off * 20) * 0.05) * w * f, -w * 0.4 * f, w * 0.4 * f);
        y = peak.y + (base.y - peak.y) * f; ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.strokeStyle = P.lavaHot; ctx.lineWidth = Math.max(1, w * width * 0.45); ctx.stroke(); ctx.strokeStyle = P.lava;
    }
    for (let i = 0; i < 9; i++) {
      const ph = (t * 0.09 + i / 9) % 1;
      ctx.fillStyle = `rgba(80,66,70,${0.5 * (1 - ph)})`;
      ctx.beginPath(); ctx.ellipse(peak.x + ph * w * 0.34 + Math.sin(t + i) * 8, peak.y - ph * w * 0.34,
        craterW * (0.5 + ph * 1.5), craterW * (0.3 + ph * 0.8), 0, 0, 7); ctx.fill();
    }
  }
  if (w > 300 && !isl.volcano) { ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.font = `900 ${clamp(w * 0.04, 12, 21)}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillText(isl.name.toUpperCase(), base.x, base.y + w * 0.085); }
}
function drawTreesHouses(ctx, proj, plane) {
  for (const tr of TREES) {
    const d = Math.hypot(tr.x - plane.x, tr.z - plane.z); if (d > 3400 || d < 120 || groundHeight(tr.x, tr.z) > 300) continue;
    const p = proj.project(tr.x, tr.z, groundHeight(tr.x, tr.z)); if (!p || p.x < -30 || p.x > 1310) continue;
    const h = 66 * tr.s * p.s; if (h < 4) continue;
    ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = Math.max(1, h * 0.09);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - h * 0.55); ctx.stroke();
    if (tr.palm) { ctx.strokeStyle = '#1e9e52'; ctx.lineWidth = Math.max(1.5, h * 0.1);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.55;
        ctx.beginPath(); ctx.moveTo(p.x, p.y - h * 0.55);
        ctx.quadraticCurveTo(p.x + Math.cos(a) * h * 0.5, p.y - h * 0.55 + Math.sin(a) * h * 0.5 - h * 0.14,
          p.x + Math.cos(a) * h * 0.72, p.y - h * 0.55 + Math.sin(a) * h * 0.5 + h * 0.16); ctx.stroke(); } }
    else { ctx.fillStyle = '#1e8a46'; ctx.beginPath(); ctx.arc(p.x, p.y - h * 0.72, h * 0.34, 0, 7); ctx.fill();
      ctx.fillStyle = '#35b85e'; ctx.beginPath(); ctx.arc(p.x - h * 0.14, p.y - h * 0.86, h * 0.22, 0, 7); ctx.fill(); }
  }
  for (const hs of HOUSES) {
    const p = proj.project(hs.x, hs.z, groundHeight(hs.x, hs.z)); if (!p || p.x < -40 || p.x > 1320) continue;
    const w = 58 * hs.s * p.s; if (w < 4) continue;
    ctx.fillStyle = ['#fff3dc', '#ffd9c2', '#cfeef2', '#ffe9a8'][Math.floor(hs.hue * 4)];
    ctx.fillRect(p.x - w / 2, p.y - w * 0.62, w, w * 0.62);
    ctx.fillStyle = ['#e83a2a', '#0e7c86', '#e88a2a'][Math.floor(hs.hue * 3)];
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.58, p.y - w * 0.62); ctx.lineTo(p.x, p.y - w * 1.05); ctx.lineTo(p.x + w * 0.58, p.y - w * 0.62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(p.x - w * 0.12, p.y - w * 0.42, w * 0.24, w * 0.26);
  }
}
function drawBoat(ctx, proj, b, t) {
  const p = proj.project(b.x, b.z, 4); if (!p) return;
  const w = 92 * b.s * p.s; if (w < 5 || w > 300) return;
  const bob = Math.sin(t * 1.6 + b.ph) * w * 0.03;
  ctx.fillStyle = '#e83a2a'; ctx.beginPath();
  ctx.moveTo(p.x - w / 2, p.y + bob); ctx.lineTo(p.x + w / 2, p.y + bob); ctx.lineTo(p.x + w * 0.34, p.y + w * 0.2 + bob);
  ctx.lineTo(p.x - w * 0.34, p.y + w * 0.2 + bob); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = Math.max(1.5, w * 0.035);
  ctx.beginPath(); ctx.moveTo(p.x, p.y + bob); ctx.lineTo(p.x, p.y - w * 0.85 + bob); ctx.stroke();
  ctx.fillStyle = '#fff8ea'; ctx.beginPath();
  ctx.moveTo(p.x, p.y - w * 0.85 + bob); ctx.lineTo(p.x, p.y - w * 0.08 + bob); ctx.lineTo(p.x + w * 0.44, p.y - w * 0.08 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + w * 0.24, w * 0.62, w * 0.07, 0, 0, 7); ctx.fill();
}
function drawFire(ctx, proj, fire, t, isTarget) {
  const p = proj.project(fire.x, fire.z, fire.alt - 18); if (!p) return;
  const s = p.s; if (s < 0.015) return;
  if (fire.doused) {
    ctx.fillStyle = 'rgba(230,245,250,0.65)';
    for (let i = 0; i < 6; i++) { const ph = (t * 0.25 + i / 6) % 1;
      ctx.beginPath(); ctx.ellipse(p.x + Math.sin(i * 3) * 40 * s, p.y - ph * 190 * s, (30 + ph * 70) * s, (18 + ph * 40) * s, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#53e08a'; ctx.font = `900 ${clamp(120 * s, 13, 34)}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('✓ OUT', p.x, p.y - 130 * s); return;
  }
  const inten = fireIntensity(fire, t);
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 260 * s);
  glow.addColorStop(0, 'rgba(255,140,40,0.65)'); glow.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, 260 * s, 0, 7); ctx.fill();
  for (let i = 0; i < 11; i++) {
    const ox = (i - 5) * 34 * s, h = (150 + 90 * Math.sin(t * 7 + i * 1.9)) * s * inten * (1 - Math.abs(i - 5) / 9);
    const w = 42 * s;
    const g = ctx.createLinearGradient(0, p.y, 0, p.y - h);
    g.addColorStop(0, '#d92e04'); g.addColorStop(0.55, P.fire); g.addColorStop(1, '#ffd23a');
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(p.x + ox - w / 2, p.y);
    ctx.quadraticCurveTo(p.x + ox - w * 0.4, p.y - h * 0.55, p.x + ox + Math.sin(t * 9 + i) * 12 * s, p.y - h);
    ctx.quadraticCurveTo(p.x + ox + w * 0.45, p.y - h * 0.5, p.x + ox + w / 2, p.y);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 7; i++) { const ph = (t * 0.16 + i / 7) % 1;
    ctx.fillStyle = `rgba(60,48,50,${0.5 * (1 - ph)})`;
    ctx.beginPath(); ctx.ellipse(p.x + ph * 150 * s, p.y - (120 + ph * 260) * s, (36 + ph * 80) * s, (22 + ph * 46) * s, 0, 0, 7); ctx.fill(); }
  if (isTarget || s > 0.17) { ctx.fillStyle = '#fff'; ctx.font = `900 ${clamp(84 * s, 11, 22)}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('🔥 ' + fire.name.toUpperCase(), p.x, p.y - 185 * s); }
  if (fire.health !== undefined && fire.health < 100) {
    ctx.fillStyle = 'rgba(8,30,42,0.85)'; roundRect(ctx, p.x - 80 * s, p.y - 250 * s, 160 * s, 16 * s + 4, 7); ctx.fill();
    ctx.fillStyle = '#35c8e8'; roundRect(ctx, p.x - 77 * s, p.y - 248 * s, 154 * s * (1 - fire.health / 100), 12 * s + 2, 5); ctx.fill();
  }
}
function drawGate(ctx, proj, g, t, state) {
  const p = proj.project(g.x, g.z, g.alt); if (!p) return;
  const r = 150 * p.s; if (r < 5) return;
  const isTarget = state.objective && Math.abs(state.objective.x - g.x) < 2 && Math.abs(state.objective.z - g.z) < 2;
  ctx.strokeStyle = isTarget ? '#ffd166' : 'rgba(120,220,235,0.85)';
  ctx.lineWidth = clamp(16 * p.s, 2, 14); ctx.setLineDash([26 * p.s + 4, 16 * p.s + 3]); ctx.lineDashOffset = -t * 60;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.82, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = isTarget ? '#ffd166' : '#bff3ec';
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t;
    ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.82, clamp(13 * p.s, 2, 9), 0, 7); ctx.fill(); }
}
function drawRunway(ctx, proj, t, night) {
  const near = proj.project(RUNWAY.x, RUNWAY.z - RUNWAY.length / 2, RUNWAY.alt);
  const far = proj.project(RUNWAY.x, RUNWAY.z + RUNWAY.length / 2, RUNWAY.alt);
  if (!near || !far) return;
  const nw = 150 * near.s, fw = 150 * far.s;
  ctx.fillStyle = '#3c4650'; ctx.beginPath();
  ctx.moveTo(near.x - nw, near.y); ctx.lineTo(near.x + nw, near.y); ctx.lineTo(far.x + fw, far.y); ctx.lineTo(far.x - fw, far.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = clamp(10 * near.s, 1, 7); ctx.setLineDash([30 * near.s + 3, 24 * near.s + 3]);
  ctx.beginPath(); ctx.moveTo(near.x, near.y); ctx.lineTo(far.x, far.y); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i <= 8; i++) { const f = i / 8;
    const x = near.x + (far.x - near.x) * f, y = near.y + (far.y - near.y) * f, w = nw + (fw - nw) * f;
    ctx.fillStyle = night || Math.sin(t * 5 + i) > 0 ? '#ffd166' : '#fff3c4';
    for (const dir of [-1, 1]) { ctx.shadowColor = '#ffb03a'; ctx.shadowBlur = night ? 16 : 6;
      ctx.beginPath(); ctx.arc(x + dir * w, y, clamp(13 * near.s, 2, 8), 0, 7); ctx.fill(); }
    ctx.shadowBlur = 0; }
  if (near.s > 0.2) { ctx.fillStyle = '#fff'; ctx.font = `900 ${clamp(120 * near.s, 13, 32)}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillText('CALDERA STRIP 09', near.x, near.y + 30 * near.s + 10); }
}
function drawLighthouse(ctx, proj, t, night) {
  const base = proj.project(LIGHTHOUSE.x, LIGHTHOUSE.z, 190); if (!base) return;
  const h = 300 * base.s; if (h < 8) return;
  const w = 52 * base.s;
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#e83a2a' : '#fff6e8';
    const y0 = base.y - h * i / 4, y1 = base.y - h * (i + 1) / 4, ww = w * (1 - i * 0.13);
    ctx.beginPath(); ctx.moveTo(base.x - ww / 2, y0); ctx.lineTo(base.x + ww / 2, y0);
    ctx.lineTo(base.x + ww * 0.42, y1); ctx.lineTo(base.x - ww * 0.42, y1); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#22303c'; ctx.fillRect(base.x - w * 0.34, base.y - h - w * 0.5, w * 0.68, w * 0.5);
  const lampY = base.y - h - w * 0.25;
  ctx.fillStyle = '#ffe98a'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.arc(base.x, lampY, w * 0.24, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  const beamA = t * 0.7;
  ctx.fillStyle = `rgba(255,240,170,${night ? 0.4 : 0.2})`;
  ctx.beginPath(); ctx.moveTo(base.x, lampY);
  ctx.lineTo(base.x + Math.cos(beamA) * h * 2.4, lampY + Math.sin(beamA) * h * 0.5 - h * 0.28);
  ctx.lineTo(base.x + Math.cos(beamA) * h * 2.4, lampY + Math.sin(beamA) * h * 0.5 + h * 0.28); ctx.closePath(); ctx.fill();
}

// ---- Screens: mission map + hangar (screenshot 2), title, win, lose ----
export function drawMissionMapHangar(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, '#1d6fa8'); g.addColorStop(1, '#0b4a63'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 480);
  bigTitle(ctx, 'EMBERWING SQUADRON', 52, 44, '#ffd166');
  ctx.fillStyle = '#fff'; ctx.font = '900 20px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('SCOOP & DOUSE · HOIST · LAND — pick a sortie (1–8), ENTER to fly, click a card', 640, 84);
  // Map panel left
  ctx.fillStyle = 'rgba(10,80,100,0.9)'; roundRect(ctx, 24, 100, 500, 356, 18); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; roundRect(ctx, 24, 100, 500, 356, 18); ctx.stroke();
  const px = (x) => 24 + (x + 3400) / 6800 * 500, pz = (z) => 100 + 356 - z / 6200 * 356;
  for (const isl of ISLANDS) { ctx.fillStyle = isl.volcano ? '#8a6650' : '#35a858';
    ctx.beginPath(); ctx.ellipse(px(isl.x), pz(isl.z), isl.r / 6800 * 500 * 0.66, isl.r / 6200 * 356 * 0.55, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(isl.name, px(isl.x), pz(isl.z) + (isl.volcano ? 30 : 4)); }
  ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(px(0), pz(2600), 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(px(0), pz(2600), 6, 0, 7); ctx.fill();
  for (const f of state.fires) if (!f.doused) { ctx.font = '17px system-ui'; ctx.fillText('🔥', px(f.x), pz(f.z)); }
  const sel = MISSIONS[state.selected - 1];
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath();
  sel.objectives.forEach((o, i) => { if (i === 0) ctx.moveTo(px(o.x), pz(o.z)); else ctx.lineTo(px(o.x), pz(o.z)); }); ctx.stroke(); ctx.setLineDash([]);
  sel.objectives.forEach((o, i) => { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(px(o.x), pz(o.z), 13, 0, 7); ctx.fill();
    ctx.fillStyle = P.ink; ctx.font = '900 14px system-ui'; ctx.fillText(String(i + 1), px(o.x), pz(o.z) + 5); });
  // Mission cards middle
  MISSIONS.forEach((m, i) => {
    const x = 544 + (i % 2) * 196, y = 100 + Math.floor(i / 2) * 90;
    const locked = m.id > state.hangar.unlocked, isSel = m.id === state.selected;
    ctx.fillStyle = isSel ? '#ffd166' : locked ? 'rgba(30,50,66,0.85)' : 'rgba(255,248,234,0.96)';
    roundRect(ctx, x, y, 186, 82, 13); ctx.fill();
    ctx.strokeStyle = isSel ? '#e83a2a' : 'rgba(255,209,102,0.6)'; ctx.lineWidth = isSel ? 4 : 2;
    roundRect(ctx, x, y, 186, 82, 13); ctx.stroke();
    ctx.fillStyle = locked ? '#8aa4b4' : P.ink; ctx.textAlign = 'left';
    ctx.font = m.name.length > 21 ? '900 11px system-ui' : '900 13px system-ui'; ctx.fillText(`${m.id}. ${m.name}`, x + 9, y + 23);
    ctx.font = '12px system-ui'; wrapText(ctx, m.brief, x + 10, y + 42, 168, 14, 2);
    const st = state.hangar.stars[m.id] || 0;
    ctx.font = '900 15px system-ui'; ctx.fillStyle = locked ? '#8aa4b4' : '#e88a00';
    ctx.fillText(locked ? '🔒 locked' : '★'.repeat(st) + '☆'.repeat(3 - st) + `  ${m.reward}c`, x + 10, y + 74);
  });
  // Hangar + logbook right
  ctx.fillStyle = 'rgba(8,34,50,0.92)'; roundRect(ctx, 952, 100, 304, 356, 18); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; roundRect(ctx, 952, 100, 304, 356, 18); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = '900 24px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('⚙ UPGRADE HANGAR', 972, 134);
  ctx.fillStyle = '#fff'; ctx.font = '900 19px system-ui';
  ctx.fillText(`Coins ${state.hangar.coins}   Stars ${totalStars(state.hangar)}/24`, 972, 162);
  UPGRADES.forEach((u, i) => {
    const y = 178 + i * 42, lvl = state.hangar.levels[u.id];
    ctx.fillStyle = 'rgba(255,255,255,0.09)'; roundRect(ctx, 968, y, 272, 36, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui';
    ctx.fillText(`${u.icon} ${u.name}`, 978, y + 16);
    ctx.font = '12px system-ui'; ctx.fillStyle = '#bfe3ee'; ctx.fillText(u.desc, 978, y + 31);
    ctx.fillStyle = '#ffd166'; ctx.font = '900 16px system-ui'; ctx.textAlign = 'right';
    ctx.fillText('●'.repeat(lvl) + '○'.repeat(u.max - lvl) + (lvl >= u.max ? ' MAX' : ` ${u.cost[lvl]}c`), 1232, y + 24);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#ffd166'; ctx.font = '900 17px system-ui'; ctx.fillText('📖 LOGBOOK', 972, 408);
  ctx.fillStyle = '#d9f2f8'; ctx.font = '13px system-ui';
  const done = ACHIEVEMENTS.filter((a) => state.hangar.achievements.includes(a));
  wrapText(ctx, done.length ? done.join(' · ') : 'No commendations yet — fly, scoop, douse!', 972, 428, 268, 16, 2);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('Keys 1–8 select · ENTER fly · U select upgrade · SPACE buy · weather: trade winds, ash aloft', 640, 472);
}
function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
  const words = text.split(' '); let line = '', lines = 0;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, y + lines * lh); line = ''; lines++; if (lines >= maxLines) return; }
    line += w + ' ';
  }
  if (line && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lh);
}
export function drawEndScreen(ctx, state, t, won) {
  drawScene(ctx, state, t);
  ctx.fillStyle = won ? 'rgba(8,60,40,0.55)' : 'rgba(70,10,8,0.6)'; ctx.fillRect(0, 0, 1280, 480);
  ctx.fillStyle = 'rgba(8,30,42,0.92)'; roundRect(ctx, 290, 58, 700, 364, 24); ctx.fill();
  ctx.strokeStyle = won ? '#53e08a' : '#ff5a4e'; ctx.lineWidth = 5; roundRect(ctx, 290, 58, 700, 364, 24); ctx.stroke();
  bigTitle(ctx, won ? '🏆 SQUADRON CHAMPION!' : '💥 SORTIE LOST', 138, 52, won ? '#ffd166' : '#ff8a7a');
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  if (won) {
    ctx.font = '900 30px system-ui';
    ctx.fillText(`${state.mission.name} complete`, 640, 186);
    ctx.font = '64px system-ui'; ctx.fillStyle = '#ffd166';
    ctx.fillText('★'.repeat(state.lastStars) + '☆'.repeat(3 - state.lastStars), 640, 252);
    ctx.fillStyle = '#fff'; ctx.font = '900 24px system-ui';
    ctx.fillText(`Score ${state.score} · +${state.lastReward} coins · hull ${Math.round(state.plane.hull)} · ${state.landingLabel || ''}`, 640, 298);
    ctx.font = 'bold 19px system-ui'; ctx.fillStyle = '#bfe3ee';
    ctx.fillText(state.mission.id >= 8 ? 'The archipelago is safe. You are the Emberwing legend!' : 'Next sortie unlocked — the fires wait for no one.', 640, 334);
  } else {
    ctx.font = '900 24px system-ui'; ctx.fillText(state.plane.dead || 'The sortie ended in the sea.', 640, 196);
    ctx.font = 'bold 20px system-ui'; ctx.fillStyle = '#ffd9c2';
    ctx.fillText(`${state.mission.name} · objectives ${state.objectiveIndex}/${state.mission.objectives.length} · score ${state.score}`, 640, 240);
    ctx.fillText('Throttle discipline, gentle bank, scoop low & slow — then douse.', 640, 278);
    drawSeaplane(ctx, 640, 338, 0.42, 0.5, -0.3, t, {});
  }
  ctx.fillStyle = '#ffd166'; ctx.font = '900 23px system-ui';
  ctx.fillText(won ? 'ENTER next sortie · M mission map · R fly again' : 'R retry sortie · M mission map · F assist helps!', 640, 398);
}
