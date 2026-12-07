import { PITCH, GOAL_HALF, TEAMS, VIEW, clamp } from './config.js';
import { buildCrowd } from './fx.js';

const crowd = buildCrowd();

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStadium(ctx, match, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#10182e');
  sky.addColorStop(0.24, '#16223c');
  sky.addColorStop(0.3, '#1d2c2a');
  sky.addColorStop(1, '#101a1c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  drawFloodlightGlow(ctx, 86, 92);
  drawFloodlightGlow(ctx, VIEW.width - 86, 92);
  drawFloodlightGlow(ctx, 86, 628);
  drawFloodlightGlow(ctx, VIEW.width - 86, 628);

  ctx.fillStyle = '#232c47';
  ctx.fillRect(24, 72, VIEW.width - 48, 44);
  ctx.fillStyle = '#1b233c';
  ctx.fillRect(24, 614, VIEW.width - 48, 34);
  ctx.fillStyle = '#2a3352';
  ctx.fillRect(20, 112, 54, 506);
  ctx.fillRect(VIEW.width - 74, 112, 54, 506);

  drawCrowd(ctx, match, time);
  drawLanternStrings(ctx, time);
  drawBanners(ctx);
  drawPitch(ctx);
  drawGoal(ctx, PITCH.left, -1);
  drawGoal(ctx, PITCH.right, 1);
  drawFloodlightPylon(ctx, 70, 104, 1);
  drawFloodlightPylon(ctx, VIEW.width - 70, 104, -1);
}

function drawFloodlightGlow(ctx, x, y) {
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 270);
  glow.addColorStop(0, 'rgba(255,238,190,0.34)');
  glow.addColorStop(0.45, 'rgba(255,220,150,0.11)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 280, y - 280, 560, 560);
}

function drawFloodlightPylon(ctx, x, y, facing) {
  ctx.strokeStyle = '#39415e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 58);
  ctx.lineTo(x + facing * 8, y);
  ctx.stroke();
  ctx.fillStyle = '#2c3450';
  roundedRect(ctx, x - 24, y - 20, 48, 24, 5);
  ctx.fill();
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const lx = x - 16 + col * 11;
      const ly = y - 14 + row * 11;
      const lamp = ctx.createRadialGradient(lx, ly, 0, lx, ly, 9);
      lamp.addColorStop(0, '#fffbe8');
      lamp.addColorStop(0.5, '#ffe9a8');
      lamp.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = lamp;
      ctx.beginPath();
      ctx.arc(lx, ly, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCrowd(ctx, match, time) {
  const excitement = match.fx.crowdExcitement;
  for (const person of crowd) {
    const bounce = excitement > 0.03
      ? Math.abs(Math.sin(time * 9 + person.phase)) * 5 * excitement
      : Math.sin(time * 1.7 + person.phase) * 0.7;
    ctx.fillStyle = person.color;
    ctx.beginPath();
    ctx.arc(person.x, person.y - bounce, person.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(person.x - person.size * 0.8, person.y - bounce + person.size * 0.7, person.size * 1.6, person.size * 1.15);
  }
}

function drawBanners(ctx) {
  drawBanner(ctx, 150, 76, 300, 30, TEAMS[0].banner, '#671624', '#f3d38a');
  drawBanner(ctx, 830, 76, 300, 30, TEAMS[1].banner, '#0d6e73', '#eafff8');
  drawBanner(ctx, 490, 76, 300, 30, 'LANTERN LANE GROUND', '#2c2a4a', '#ffe9a8');
}

function drawBanner(ctx, x, y, w, h, text, bg, fg) {
  ctx.fillStyle = bg;
  roundedRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

function drawLanternStrings(ctx, time) {
  const strings = [
    { x1: 90, y1: 66, x2: 640, y2: 58, sag: 26 },
    { x1: 640, y1: 58, x2: 1190, y2: 66, sag: 26 },
    { x1: 110, y1: 642, x2: 640, y2: 650, sag: -16 },
    { x1: 640, y1: 650, x2: 1170, y2: 642, sag: -16 },
  ];
  const colors = ['#ffb84d', '#ff7a6b', '#ffd97a', '#7ad6c2'];
  strings.forEach((line, stringIndex) => {
    ctx.strokeStyle = 'rgba(20,16,28,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = line.x1 + (line.x2 - line.x1) * t;
      const y = line.y1 + (line.y2 - line.y1) * t + Math.sin(t * Math.PI) * line.sag;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 1; i < 10; i++) {
      const t = i / 10;
      const x = line.x1 + (line.x2 - line.x1) * t;
      const y = line.y1 + (line.y2 - line.y1) * t + Math.sin(t * Math.PI) * line.sag;
      const sway = Math.sin(time * 1.4 + i * 1.7 + stringIndex) * 1.6;
      const color = colors[(i + stringIndex) % colors.length];
      const glow = ctx.createRadialGradient(x + sway, y + 9, 1, x + sway, y + 9, 20);
      glow.addColorStop(0, 'rgba(255,205,110,0.5)');
      glow.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x + sway - 20, y - 11, 40, 40);
      ctx.strokeStyle = 'rgba(20,16,28,0.8)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + sway, y + 3);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x + sway, y + 10, 6.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,40,20,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x + sway, y + 10, 3.2, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

function drawPitch(ctx) {
  ctx.fillStyle = '#173d26';
  ctx.fillRect(PITCH.left - 34, PITCH.top - 12, PITCH.width + 68, PITCH.height + 24);
  const stripes = 14;
  const stripeW = PITCH.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#256b3a' : '#1f5c32';
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW + 1, PITCH.height);
  }
  const sheen = ctx.createLinearGradient(PITCH.left, PITCH.top, PITCH.right, PITCH.bottom);
  sheen.addColorStop(0, 'rgba(255,244,200,0.10)');
  sheen.addColorStop(0.5, 'rgba(255,244,200,0)');
  sheen.addColorStop(1, 'rgba(255,244,200,0.07)');
  ctx.fillStyle = sheen;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);

  ctx.strokeStyle = 'rgba(250,252,244,0.94)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(PITCH.cx, PITCH.top);
  ctx.lineTo(PITCH.cx, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f8fbf2';
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 4.5, 0, Math.PI * 2);
  ctx.fill();

  drawBoxMarkings(ctx, PITCH.left, 1);
  drawBoxMarkings(ctx, PITCH.right, -1);

  const corners = [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
    [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ];
  ctx.lineWidth = 2.6;
  for (const [x, y, start] of corners) {
    ctx.beginPath();
    ctx.arc(x, y, 17, start, start + Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = '#e8b64c';
    ctx.fillRect(x - 1.6, y - 13, 3.2, 13);
    ctx.beginPath();
    ctx.moveTo(x + 1.6, y - 13);
    ctx.lineTo(x + 12, y - 9.5);
    ctx.lineTo(x + 1.6, y - 6);
    ctx.closePath();
    ctx.fillStyle = '#c94f5e';
    ctx.fill();
  }
}

function drawBoxMarkings(ctx, goalLineX, inward) {
  const boxW = 138;
  const boxH = 252;
  const smallW = 54;
  const smallH = 132;
  ctx.strokeStyle = 'rgba(250,252,244,0.94)';
  ctx.lineWidth = 3;
  ctx.strokeRect(
    inward > 0 ? goalLineX : goalLineX - boxW,
    PITCH.cy - boxH / 2, boxW, boxH,
  );
  ctx.strokeRect(
    inward > 0 ? goalLineX : goalLineX - smallW,
    PITCH.cy - smallH / 2, smallW, smallH,
  );
  const spotX = goalLineX + inward * 92;
  ctx.fillStyle = '#f8fbf2';
  ctx.beginPath();
  ctx.arc(spotX, PITCH.cy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  if (inward > 0) ctx.arc(spotX, PITCH.cy, 62, -0.94, 0.94);
  else ctx.arc(spotX, PITCH.cy, 62, Math.PI - 0.94, Math.PI + 0.94);
  ctx.stroke();
}

function drawGoal(ctx, lineX, outward) {
  const depth = 36;
  const topY = PITCH.cy - GOAL_HALF;
  const bottomY = PITCH.cy + GOAL_HALF;
  const backX = lineX + outward * depth;
  ctx.fillStyle = 'rgba(226,238,240,0.13)';
  ctx.fillRect(Math.min(lineX, backX), topY, depth, GOAL_HALF * 2);
  ctx.strokeStyle = 'rgba(235,245,246,0.42)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const x = lineX + outward * depth * (i / 4);
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x, bottomY);
    ctx.stroke();
  }
  for (let y = topY + 11; y < bottomY; y += 11) {
    ctx.beginPath();
    ctx.moveTo(lineX, y);
    ctx.lineTo(backX, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(250,252,248,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(lineX, topY);
  ctx.lineTo(backX, topY + 7);
  ctx.lineTo(backX, bottomY - 7);
  ctx.lineTo(lineX, bottomY);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lineX, topY);
  ctx.lineTo(lineX, bottomY);
  ctx.stroke();
  for (const y of [topY, bottomY]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lineX, y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9aa4a8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

export function drawVignette(ctx) {
  const gradient = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
    VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.72,
  );
  gradient.addColorStop(0, 'rgba(4,6,16,0)');
  gradient.addColorStop(1, 'rgba(4,6,16,0.42)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export { roundedRect, clamp };
