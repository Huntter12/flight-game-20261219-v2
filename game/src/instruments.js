// Instruments: lit cockpit strip — attitude, altimeter, speed, compass, fuel, hull, water tank.
import { PALETTE as P, clamp, headingDeg, compass } from './config.js';
import { roundRect } from './seaplane.js';

function gauge(ctx, x, y, r, label, frac, color, text) {
  ctx.fillStyle = '#0d2436'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { const a = Math.PI * 0.75 + i / 8 * Math.PI * 1.5;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)); ctx.stroke(); }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10)); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r + 13);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.fillText(text, x, y + 22);
}
export function drawInstruments(ctx, plane, stats) {
  const y = 424;
  ctx.fillStyle = 'rgba(7,26,40,0.88)'; roundRect(ctx, 12, y - 46, 430, 96, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 2; roundRect(ctx, 12, y - 46, 430, 96, 16); ctx.stroke();
  // Attitude indicator
  const ax = 62, ay = y;
  ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, 34, 0, 7); ctx.clip();
  ctx.translate(ax, ay); ctx.rotate(-plane.roll * 0.8); ctx.translate(0, plane.pitch * 22);
  ctx.fillStyle = '#3d9bd6'; ctx.fillRect(-50, -70, 100, 70);
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(-50, 0, 100, 70);
  ctx.fillStyle = '#fff'; ctx.fillRect(-50, -2, 100, 4); ctx.restore();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ax, ay, 34, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(ax - 24, ay); ctx.lineTo(ax - 8, ay); ctx.moveTo(ax + 8, ay); ctx.lineTo(ax + 24, ay); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ATTITUDE', ax, ay + 47);
  gauge(ctx, 138, y, 34, 'ALT ft', plane.alt / 900, '#53e08a', String(Math.round(plane.alt * 3.28)));
  gauge(ctx, 214, y, 34, 'SPD kt', plane.speed / 180, '#35c8e8', String(Math.round(plane.speed * 1.94)));
  gauge(ctx, 290, y, 34, `HDG ${compass(plane.heading)}`, headingDeg(plane.heading) / 360, '#ffd166', String(headingDeg(plane.heading)).padStart(3, '0') + '°');
  gauge(ctx, 366, y, 34, 'FUEL', plane.fuel / 100, plane.fuel < 22 ? P.bad : '#ffb03a', Math.round(plane.fuel) + '%');
  // Right cluster: hull + water bars
  ctx.fillStyle = 'rgba(7,26,40,0.88)'; roundRect(ctx, 838, y - 46, 430, 96, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.7)'; roundRect(ctx, 838, y - 46, 430, 96, 16); ctx.stroke();
  bar(ctx, 862, y - 30, 382, 26, plane.water / stats.tankMax, '#1fb6d9', `WATER TANK  ${Math.round(plane.water)} / ${stats.tankMax} L`);
  bar(ctx, 862, y + 6, 382, 26, plane.hull / stats.hullMax, plane.hull < 35 ? P.bad : '#53e08a', `HULL  ${Math.round(plane.hull)} / ${stats.hullMax}`);
}
function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = '#0d2436'; roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = color; if (frac > 0.01) { roundRect(ctx, x + 3, y + 3, (w - 6) * clamp(frac, 0, 1), h - 6, 6); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'left'; ctx.fillText(label, x + 12, y + 19);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.moveTo(x + w * i / 10, y + 3); ctx.lineTo(x + w * i / 10, y + h - 3); ctx.stroke(); }
}
