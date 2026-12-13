// The angler on the dock: a little painted figure who breathes while waiting,
// winds up while you charge a cast, swings on release, and leans back against
// a running fish. The rod bends with tension and the line sags or sings taut
// between rod tip and bobber/fish — feel you can read in a still frame.

import { ANGLER_X, DOCK_X, WATERLINE_Y, clamp } from './config.js';

export const DOCK_TOP_Y = WATERLINE_Y - 26;

export function drawDock(ctx, spot, t) {
  const x0 = DOCK_X - 90, x1 = ANGLER_X + 150;
  // posts
  ctx.fillStyle = '#4a3524';
  for (const px of [x0 + 26, ANGLER_X - 70, ANGLER_X + 60, x1 - 24]) {
    ctx.fillRect(px, DOCK_TOP_Y, 15, WATERLINE_Y - DOCK_TOP_Y + 74);
  }
  // planks
  for (let i = 0; i < 7; i++) {
    const px = x0 + i * ((x1 - x0) / 7);
    ctx.fillStyle = i % 2 ? '#7a5a38' : '#86643f';
    ctx.fillRect(px + 1.5, DOCK_TOP_Y, (x1 - x0) / 7 - 3, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(px + 1.5, DOCK_TOP_Y + 12, (x1 - x0) / 7 - 3, 3);
  }
  // a bucket and a lantern on the dock — the day's tools
  ctx.fillStyle = '#37505e';
  ctx.beginPath();
  ctx.moveTo(ANGLER_X - 118, DOCK_TOP_Y - 34);
  ctx.lineTo(ANGLER_X - 82, DOCK_TOP_Y - 34);
  ctx.lineTo(ANGLER_X - 88, DOCK_TOP_Y);
  ctx.lineTo(ANGLER_X - 112, DOCK_TOP_Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#22333d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ANGLER_X - 100, DOCK_TOP_Y - 34, 17, Math.PI, 0);
  ctx.stroke();
  const flicker = 0.85 + Math.sin(t * 9.3) * 0.08 + Math.sin(t * 23.7) * 0.05;
  const lampX = ANGLER_X + 112, lampY = DOCK_TOP_Y - 30;
  const glow = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 86 * flicker);
  glow.addColorStop(0, 'rgba(255,196,96,0.55)');
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lampX - 92, lampY - 92, 184, 184);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(lampX - 11, lampY - 20, 22, 34);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(lampX - 7, lampY - 15, 14, 22);
  void spot;
}

/**
 * Rod tip position for the current pose. `pose` carries charge (0..1 while
 * winding up), swing (0..1 through the cast), tension (0..100 in a fight).
 */
export function rodTipFor(pose) {
  const handX = ANGLER_X + 26, handY = DOCK_TOP_Y - 96;
  const len = 196;
  let ang = -0.72; // resting, tip up and out over the water
  if (pose.mode === 'charge') ang = -0.72 - pose.charge * 0.85;      // wind back
  else if (pose.mode === 'swing') ang = -1.57 + pose.swing * 1.85;   // whip forward
  else if (pose.mode === 'fight') ang = -0.55 - clamp(pose.tension, 0, 100) / 100 * 0.5;
  else if (pose.mode === 'wait') ang = -0.62;
  const bend = pose.mode === 'fight' ? clamp(pose.tension, 0, 100) / 100 * 0.55 : pose.mode === 'charge' ? pose.charge * 0.3 : 0.06;
  const tipAng = ang + bend;
  return {
    handX, handY, ang, bend,
    tipX: handX + Math.cos(tipAng) * len,
    tipY: handY + Math.sin(tipAng) * len,
    midX: handX + Math.cos(ang + bend * 0.4) * len * 0.55,
    midY: handY + Math.sin(ang + bend * 0.4) * len * 0.55,
  };
}

export function drawAngler(ctx, pose, t) {
  const breathe = Math.sin(t * 1.8) * 1.6;
  const lean = pose.mode === 'fight' ? -clamp(pose.tension, 0, 100) / 100 * 0.16
    : pose.mode === 'charge' ? -pose.charge * 0.14
    : pose.mode === 'swing' ? 0.18 * Math.sin(pose.swing * Math.PI) : 0;
  const hipX = ANGLER_X, hipY = DOCK_TOP_Y - 62 + breathe * 0.4;
  const shoulderX = hipX + Math.sin(lean) * 58 + 4;
  const shoulderY = hipY - 56 + breathe;
  const rod = rodTipFor(pose);

  ctx.lineCap = 'round';
  // legs + boots
  ctx.strokeStyle = '#3d4a5c';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(hipX - 2, hipY);
  ctx.lineTo(hipX - 20, DOCK_TOP_Y - 4);
  ctx.moveTo(hipX + 4, hipY);
  ctx.lineTo(hipX + 26, DOCK_TOP_Y - 4);
  ctx.stroke();
  ctx.fillStyle = '#2a2f38';
  ctx.fillRect(hipX - 34, DOCK_TOP_Y - 9, 26, 9);
  ctx.fillRect(hipX + 16, DOCK_TOP_Y - 9, 28, 9);
  // coat
  ctx.strokeStyle = '#b3542e';
  ctx.lineWidth = 27;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY + 6);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.stroke();
  ctx.strokeStyle = '#96502c';
  ctx.lineWidth = 27;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY + 6);
  ctx.lineTo(hipX + (shoulderX - hipX) * 0.35, hipY - 14);
  ctx.stroke();
  // scarf tail fluttering
  ctx.strokeStyle = '#e8b93e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX - 30, shoulderY + 16 + Math.sin(t * 3.1) * 5, shoulderX - 46, shoulderY + 30 + Math.sin(t * 3.1 + 1) * 7);
  ctx.stroke();
  // head + hat
  const headX = shoulderX + 5, headY = shoulderY - 24;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(headX, headY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#37505e';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 10, 27, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX, headY - 12, 15, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.beginPath();
  ctx.arc(headX + 9, headY + 1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // arms to the rod handle
  ctx.strokeStyle = '#a34e2a';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY + 6);
  ctx.quadraticCurveTo(shoulderX + 22, shoulderY + 30, rod.handX, rod.handY);
  ctx.moveTo(shoulderX - 2, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX + 12, shoulderY + 40, rod.handX - 14, rod.handY + 12);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(rod.handX, rod.handY, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // rod: butt, then a bending blank to the tip
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(rod.handX - 20, rod.handY + 16);
  ctx.lineTo(rod.handX + 8, rod.handY - 4);
  ctx.stroke();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(rod.handX, rod.handY);
  ctx.quadraticCurveTo(rod.midX, rod.midY, rod.tipX, rod.tipY);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.arc(rod.handX + 2, rod.handY + 12, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b7280';
  ctx.beginPath();
  ctx.arc(rod.handX + 2, rod.handY + 12, 3.4, 0, Math.PI * 2);
  ctx.fill();
  return rod;
}

/** The line from rod tip to (x, y): slack curves sag, a taut fight line barely does. */
export function drawLine(ctx, rod, x, y, tautness) {
  const sag = (1 - clamp(tautness, 0, 1)) * 74;
  const midX = (rod.tipX + x) / 2;
  const midY = (rod.tipY + y) / 2 + sag;
  ctx.strokeStyle = 'rgba(240,248,255,0.92)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rod.tipX, rod.tipY);
  ctx.quadraticCurveTo(midX, midY, x, y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,40,60,0.35)';
  ctx.lineWidth = 3.6;
  ctx.globalCompositeOperation = 'destination-over';
  ctx.beginPath();
  ctx.moveTo(rod.tipX, rod.tipY + 1.5);
  ctx.quadraticCurveTo(midX, midY + 1.5, x, y + 1.5);
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
}

/** Red-and-white bobber with a ripple ring; `dip` 0..1 sinks it on a bite. */
export function drawBobber(ctx, x, y, dip, t) {
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const r = 12 + ((t * 16 + i * 13) % 26);
    ctx.globalAlpha = Math.max(0, 0.55 - r * 0.016);
    ctx.beginPath();
    ctx.ellipse(x, WATERLINE_Y + 4, r, r * 0.30, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const by = y + dip * 17;
  ctx.fillStyle = '#f4f6f8';
  ctx.beginPath();
  ctx.arc(x, by, 9, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath();
  ctx.arc(x, by, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 1.6, by - 19, 3.2, 11);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x, by - 20, 3.4, 0, Math.PI * 2);
  ctx.fill();
}
