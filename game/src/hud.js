// HUD: huge thumbnail-legible readouts, objective banner, target reticle, warnings, minimap.
import { PALETTE as P, headingDeg, compass, clamp, fmtTime } from './config.js';
import { roundRect } from './seaplane.js';

export function drawTopHud(ctx, state) {
  const { plane, mission, objective, score, coins } = state;
  ctx.fillStyle = P.hudBg; roundRect(ctx, 0, 0, 1280, 64, 0); ctx.fill();
  ctx.fillStyle = P.hudLine; ctx.fillRect(0, 62, 1280, 3);
  const cells = [
    ['ALT', `${Math.round(plane.alt * 3.28)} ft`], ['SPD', `${Math.round(plane.speed * 1.94)} kt`],
    ['HDG', `${String(headingDeg(plane.heading)).padStart(3, '0')}° ${compass(plane.heading)}`],
    ['WATER', `${Math.round(plane.water)} L`], ['FUEL', `${Math.round(plane.fuel)}%`],
    ['SCORE', String(score)], ['★ COINS', String(coins)],
  ];
  ctx.textAlign = 'left';
  cells.forEach(([label, value], i) => {
    const x = 22 + i * 182;
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px system-ui'; ctx.fillText(label, x, 24);
    ctx.fillStyle = label === 'FUEL' && plane.fuel < 22 ? P.bad : '#ffffff';
    ctx.font = '900 32px system-ui'; ctx.fillText(value, x, 56);
  });
  if (mission && objective) {
    ctx.fillStyle = 'rgba(140,26,10,0.88)'; roundRect(ctx, 290, 70, 700, 54, 12); ctx.fill();
    ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 2; roundRect(ctx, 290, 70, 700, 54, 12); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 23px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`▶ ${objective.label}`, 640, 99);
    ctx.font = 'bold 14px system-ui'; ctx.fillStyle = '#ffd9a0';
    const d = Math.round(Math.hypot(plane.x - objective.x, plane.z - objective.z));
    ctx.fillText(`${mission.name} · objective ${state.objectiveIndex + 1}/${mission.objectives.length} · ${d} m · ${fmtTime(state.missionTime)}`, 640, 119);
  }
}
export function drawReticle(ctx, x, y, label, t, color = '#ffd166') {
  const r = 44 + Math.sin(t * 4) * 6;
  ctx.strokeStyle = color; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fillStyle = color; ctx.fill();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t * 0.8;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4));
    ctx.lineTo(x + Math.cos(a) * (r + 22), y + Math.sin(a) * (r + 22)); ctx.stroke(); }
  ctx.fillStyle = 'rgba(8,30,42,0.85)'; roundRect(ctx, x - 86, y - r - 44, 172, 32, 9); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 19px system-ui'; ctx.textAlign = 'center'; ctx.fillText(label, x, y - r - 21);
}
export function drawWarnings(ctx, state, t) {
  const msgs = [];
  if (state.plane.stalled) msgs.push(['⚠ STALL — nose down, add throttle!', P.bad]);
  else if (state.plane.fuel < 22) msgs.push(['⚠ LOW FUEL — land soon!', '#ffb03a']);
  else if (state.plane.hull < 35) msgs.push(['⚠ HULL CRITICAL — avoid ash & fire!', P.bad]);
  if (state.assist) msgs.push(['✈ FLIGHT ASSIST ON (F) — you still SCOOP / DOUSE with SPACE', '#53e08a']);
  if (state.toast && state.toast.until > t) msgs.push([state.toast.text, '#ffd166']);
  msgs.slice(0, 2).forEach(([text, color], i) => {
    ctx.fillStyle = 'rgba(8,30,42,0.88)'; roundRect(ctx, 340, 152 + i * 40, 600, 34, 10); ctx.fill();
    ctx.fillStyle = color; ctx.font = '900 19px system-ui'; ctx.textAlign = 'center'; ctx.fillText(text, 640, 175 + i * 40);
  });
}
export function drawMinimap(ctx, state) {
  const x = 1128, y = 78, w = 140, h = 140;
  ctx.fillStyle = 'rgba(8,60,80,0.85)'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  const px = (wx) => x + clamp((wx + 3400) / 6800, 0, 1) * w;
  const pz = (wz) => y + h - clamp(wz / 6200, 0, 1) * h;
  ctx.fillStyle = '#3fae5a';
  for (const isl of state.islands) { ctx.beginPath(); ctx.arc(px(isl.x), pz(isl.z), Math.max(5, isl.r / 90), 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(px(0), pz(2600), 8, 0, 7); ctx.fill();
  if (state.objective) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(px(state.objective.x), pz(state.objective.z), 7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.stroke(); }
  ctx.save(); ctx.translate(px(state.plane.x), pz(state.plane.z)); ctx.rotate(state.plane.heading);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ARCHIPELAGO', x + w / 2, y + h + 16);
}
export function bigTitle(ctx, text, y, size, color = '#fff') {
  ctx.textAlign = 'center'; ctx.font = `900 ${size}px system-ui`;
  ctx.lineWidth = Math.max(4, size / 9); ctx.strokeStyle = 'rgba(10,30,45,0.9)';
  ctx.strokeText(text, 640, y); ctx.fillStyle = color; ctx.fillText(text, 640, y);
}
