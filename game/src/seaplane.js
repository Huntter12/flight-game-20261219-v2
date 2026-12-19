// Seaplane: the big detailed EMBERWING rescue aircraft — banking wings, prop blur, pontoons, tank.
import { PALETTE as P, clamp } from './config.js';

export function drawSeaplane(ctx, x, y, s, roll, pitch, t, opts = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(roll * 0.55); ctx.scale(s, s * (1 - Math.abs(pitch) * 0.08));
  const bob = Math.sin(t * 2.2) * 3; ctx.translate(0, bob);
  // Spray / scoop wake behind pontoons
  if (opts.spraying) {
    ctx.fillStyle = 'rgba(190,240,255,0.75)';
    for (let i = 0; i < 26; i++) {
      const a = (i / 26 - 0.5) * 1.5, d = 90 + ((t * 260 + i * 37) % 150);
      ctx.beginPath(); ctx.arc(Math.sin(a) * d, 70 + Math.cos(a) * d * 0.55, 7 - d / 45, 0, 7); ctx.fill();
    }
  }
  if (opts.scooping) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6;
    for (const sx of [-92, 92]) { ctx.beginPath(); ctx.moveTo(sx, 96); ctx.quadraticCurveTo(sx * 1.5, 150, sx * 2.1, 178); ctx.stroke(); }
  }
  // Wings (high wing, red tips, cream top, teal stripe, aileron lines)
  const wing = (dir) => {
    const g = ctx.createLinearGradient(0, -52, 0, 6);
    g.addColorStop(0, '#fff7e6'); g.addColorStop(0.55, '#f3d9ae'); g.addColorStop(1, '#d9a86c');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(90,50,20,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dir * 26, -58); ctx.lineTo(dir * 292, -38 + dir * roll * 26);
    ctx.lineTo(dir * 310, 2 + dir * roll * 30); ctx.lineTo(dir * 40, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.planeRed;
    ctx.beginPath(); ctx.moveTo(dir * 238, -43 + dir * roll * 20); ctx.lineTo(dir * 292, -38 + dir * roll * 26);
    ctx.lineTo(dir * 310, 2 + dir * roll * 30); ctx.lineTo(dir * 250, 6 + dir * roll * 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.planeTeal; ctx.fillRect(Math.min(dir * 60, dir * 230), -24 + (dir > 0 ? roll * 8 : -roll * 8), 170, 9);
    ctx.strokeStyle = 'rgba(90,50,20,0.35)'; ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(dir * (60 + i * 46), -40 + i * 3); ctx.lineTo(dir * (60 + i * 46), 8); ctx.stroke(); }
    // navigation light
    ctx.fillStyle = dir < 0 ? '#ff4040' : '#35e065';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(dir * 300, -16 + dir * roll * 28, 7, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  };
  wing(-1); wing(1);
  // Fuselage (rear 3/4, tapered, shaded)
  const fg = ctx.createLinearGradient(-58, 0, 58, 0);
  fg.addColorStop(0, '#c94a30'); fg.addColorStop(0.28, '#ff7a52'); fg.addColorStop(0.52, '#fff0d8');
  fg.addColorStop(0.78, '#f0b98a'); fg.addColorStop(1, '#b23c26');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(0, -96); ctx.quadraticCurveTo(52, -84, 58, -18); ctx.quadraticCurveTo(56, 52, 26, 84);
  ctx.quadraticCurveTo(0, 96, -26, 84); ctx.quadraticCurveTo(-56, 52, -58, -18);
  ctx.quadraticCurveTo(-52, -84, 0, -96); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Cockpit glass with pilot silhouettes + glint
  const cg = ctx.createLinearGradient(0, -92, 0, -34);
  cg.addColorStop(0, '#bfeaff'); cg.addColorStop(0.6, '#2e7fa8'); cg.addColorStop(1, '#123c58');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.moveTo(-40, -38); ctx.quadraticCurveTo(-42, -88, 0, -94);
  ctx.quadraticCurveTo(42, -88, 40, -38); ctx.quadraticCurveTo(0, -26, -40, -38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(16,34,46,0.85)';
  for (const px of [-17, 17]) { ctx.beginPath(); ctx.arc(px, -60, 8, 0, 7); ctx.fill(); ctx.fillRect(px - 10, -53, 20, 12); }
  ctx.strokeStyle = 'rgba(16,34,46,0.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -94); ctx.lineTo(0, -34); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-30, -84); ctx.quadraticCurveTo(-8, -70, 16, -84); ctx.stroke();
  // Rescue stripe, door, rivets, registration
  ctx.fillStyle = P.planeTeal; ctx.fillRect(-56, 8, 112, 16);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('RESCUE', -36, 20); ctx.fillText('RESCUE', 38, 20);
  ctx.strokeStyle = 'rgba(90,50,20,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(-24, 32, 48, 42);
  ctx.fillStyle = 'rgba(90,50,20,0.5)';
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-48 + i * 12, 30, 2, 0, 7); ctx.fill(); }
  // Water tank belly gauge
  const water = clamp(opts.water ?? 0, 0, 1);
  ctx.fillStyle = 'rgba(10,40,60,0.85)'; roundRect(ctx, -34, 118, 68, 13, 6); ctx.fill();
  ctx.fillStyle = '#35c8e8'; if (water > 0) { roundRect(ctx, -32, 120, 64 * water, 9, 4); ctx.fill(); }
  // Tailplane + fin nearest the camera, flame badge on the fin
  ctx.fillStyle = P.planeCream; ctx.strokeStyle = 'rgba(90,50,20,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-132, 66); ctx.lineTo(132, 66); ctx.lineTo(96, 94); ctx.lineTo(-96, 94); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = P.planeRed;
  ctx.beginPath(); ctx.moveTo(-118, 66); ctx.lineTo(-84, 66); ctx.lineTo(-70, 94); ctx.lineTo(-96, 94); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(118, 66); ctx.lineTo(84, 66); ctx.lineTo(70, 94); ctx.lineTo(96, 94); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-15, 92); ctx.quadraticCurveTo(-10, 30, 12, 6); ctx.quadraticCurveTo(28, 44, 22, 92); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath();
  ctx.moveTo(3, 76); ctx.quadraticCurveTo(-7, 56, 5, 38); ctx.quadraticCurveTo(17, 58, 11, 76); ctx.closePath(); ctx.fill();
  // Propeller blur disc ahead of nose (visible over cockpit) + spinner
  ctx.save(); ctx.translate(0, -104);
  ctx.fillStyle = 'rgba(240,248,255,0.10)'; ctx.beginPath(); ctx.ellipse(0, 0, 92, 22, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,50,0.32)'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) { const a = t * 34 + i * 2.09;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 88, Math.sin(a) * 20); ctx.stroke(); }
  ctx.fillStyle = P.planeRed; ctx.beginPath(); ctx.ellipse(0, 0, 15, 10, 0, 0, 7); ctx.fill(); ctx.restore();
  // Pontoons + struts
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(dir * 30, 52); ctx.lineTo(dir * 92, 96); ctx.moveTo(dir * 44, 20); ctx.lineTo(dir * 96, 92); ctx.stroke();
    const pg = ctx.createLinearGradient(0, 88, 0, 122);
    pg.addColorStop(0, '#ffe9c4'); pg.addColorStop(1, '#c94a30');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.moveTo(dir * 52, 104); ctx.quadraticCurveTo(dir * 96, 84, dir * 138, 100);
    ctx.quadraticCurveTo(dir * 140, 120, dir * 96, 124); ctx.quadraticCurveTo(dir * 56, 124, dir * 52, 104);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(90,50,20,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  }
  // Hoist cable + hook when rescuing
  if (opts.hoisting) {
    ctx.strokeStyle = '#10222e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(48, 40); ctx.lineTo(78, 168); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(78, 176, 11, 0, 7); ctx.fill();
    ctx.fillStyle = P.ink; ctx.font = 'bold 13px system-ui'; ctx.fillText('HOIST', 78, 200);
  }
  ctx.restore();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
