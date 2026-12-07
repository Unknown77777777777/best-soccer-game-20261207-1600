import { TEAMS, clamp } from './config.js';

export function drawBallTrail(ctx, ball) {
  ball.trail.forEach((ghost, i) => {
    const t = 1 - i / Math.max(1, ball.trail.length);
    ctx.globalAlpha = 0.2 * t;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y - ghost.z * 0.82, 8 * t + 2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

export function drawBall(ctx, ball) {
  const shadowScale = clamp(1 - ball.z / 150, 0.42, 1);
  ctx.fillStyle = 'rgba(6,20,12,0.4)';
  ctx.beginPath();
  ctx.ellipse(
    ball.x + ball.z * 0.24, ball.y + 7,
    10 * shadowScale, 4.2 * shadowScale, 0, 0, Math.PI * 2,
  );
  ctx.fill();
  const drawY = ball.y - ball.z * 0.82;
  const radius = 9 + ball.z * 0.018;
  ctx.fillStyle = '#fbfbf4';
  ctx.strokeStyle = '#20242c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(ball.x, drawY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#20242c';
  const patches = [
    [0, 0, 3.4], [-5.4, -3.4, 2.4], [5.6, -2.8, 2.4], [-4.4, 4.6, 2.3], [4.8, 4.4, 2.3],
  ];
  for (const [ox, oy, r] of patches) {
    ctx.beginPath();
    ctx.arc(ball.x + ox * radius / 9, drawY + oy * radius / 9, r * radius / 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPlayer(ctx, player, match, time) {
  const team = TEAMS[player.team];
  const isKeeper = player.role === 'GK';
  const shirt = isKeeper ? team.keeper : team.shirt;
  const shirtDark = isKeeper ? team.keeperDark : team.shirtDark;
  const speedNow = Math.hypot(player.vx, player.vy);
  const runAmount = clamp(speedNow / 250, 0, 1.25);
  const stride = Math.sin(player.phase) * 8 * runAmount;
  const bob = Math.abs(Math.sin(player.phase)) * 2.2 * runAmount;
  const diveLean = player.diveTimer > 0 ? clamp(player.vy * 0.05, -13, 13) : 0;
  const x = player.x;
  const y = player.y - bob;
  const facing = Math.cos(player.dir) >= 0 ? 1 : -1;

  ctx.fillStyle = 'rgba(6,20,12,0.38)';
  ctx.beginPath();
  ctx.ellipse(player.x + 3, player.y + 17, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const isActive = !match.demo && match.activePlayer === player;
  if (isActive) {
    const pulse = 1 + Math.sin(time * 6) * 0.07;
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 16, 21 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.moveTo(player.x + Math.cos(player.dir) * 27, player.y + 16 + Math.sin(player.dir) * 10);
    ctx.lineTo(player.x + Math.cos(player.dir + 2.55) * 17, player.y + 16 + Math.sin(player.dir + 2.55) * 7);
    ctx.lineTo(player.x + Math.cos(player.dir - 2.55) * 17, player.y + 16 + Math.sin(player.dir - 2.55) * 7);
    ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x + diveLean, y);
  if (player.stumble > 0) ctx.rotate(Math.sin(time * 26) * 0.09);

  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const legSwing = side < 0 ? stride : -stride;
    const hipX = side * 5;
    const kneeX = hipX + legSwing * 0.45 * facing;
    const footX = hipX + legSwing * facing;
    ctx.strokeStyle = player.skin;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hipX, 7);
    ctx.lineTo(kneeX, 13);
    ctx.stroke();
    ctx.strokeStyle = isKeeper ? '#20242c' : team.socks;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(kneeX, 13);
    ctx.lineTo(footX, 19);
    ctx.stroke();
    ctx.fillStyle = '#191b21';
    ctx.beginPath();
    ctx.ellipse(footX + facing * 2.6, 20.5, 5, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = isKeeper ? '#20242c' : team.shorts;
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.lineTo(9, 0);
  ctx.lineTo(8, 10);
  ctx.lineTo(2, 10);
  ctx.lineTo(0, 4);
  ctx.lineTo(-2, 10);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fill();

  for (const side of [-1, 1]) {
    const armSwing = (side < 0 ? -stride : stride) * 0.62;
    const celebrate = player.celebrating && match.phase === 'goal';
    const handX = side * 13 + (celebrate ? side * 3 : armSwing * facing * 0.5);
    const handY = celebrate ? -24 : 2 + Math.abs(armSwing) * 0.22;
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(side * 9, -12);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.fillStyle = player.skin;
    ctx.beginPath();
    ctx.arc(handX, handY, 3.1, 0, Math.PI * 2);
    ctx.fill();
    if (isKeeper) {
      ctx.fillStyle = '#fbfbf4';
      ctx.beginPath();
      ctx.arc(handX, handY, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#20242c';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  const torso = ctx.createLinearGradient(0, -17, 0, 2);
  torso.addColorStop(0, shirt);
  torso.addColorStop(1, shirtDark);
  ctx.fillStyle = torso;
  ctx.beginPath();
  ctx.moveTo(-10, -15);
  ctx.lineTo(10, -15);
  ctx.lineTo(8.6, 2);
  ctx.lineTo(-8.6, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = isKeeper ? '#20242c' : team.stripe;
  ctx.fillRect(-2.4, -15, 4.8, 17);
  if (!isKeeper) {
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-8.8, -15, 2.4, 17);
    ctx.fillRect(6.4, -15, 2.4, 17);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(10,10,16,0.55)';
  ctx.lineWidth = 2.4;
  ctx.font = '800 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText(String(player.number), 0, -6.5);
  ctx.fillText(String(player.number), 0, -6.5);
  if (player.captain) {
    ctx.fillStyle = '#ffe27a';
    ctx.fillRect(-11.4, -13, 3.4, 5);
  }

  ctx.fillStyle = player.skin;
  ctx.beginPath();
  ctx.arc(0, -22, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.hair;
  ctx.beginPath();
  ctx.arc(0, -24.2, 7.3, Math.PI * 1.02, Math.PI * 2.02);
  ctx.lineTo(6.4, -21.5);
  ctx.quadraticCurveTo(0, -26.5, -6.4, -21.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (isActive) {
    const barW = 38;
    ctx.fillStyle = 'rgba(10,14,22,0.72)';
    ctx.fillRect(player.x - barW / 2, player.y + 27, barW, 5);
    ctx.fillStyle = player.stamina > 0.32 ? '#7ee08a' : '#ffb84d';
    ctx.fillRect(player.x - barW / 2 + 1, player.y + 28, (barW - 2) * player.stamina, 3);
  }
}

export function drawAimMarker(ctx, match, mouse, time) {
  if (match.demo || match.phase !== 'play' || !match.activePlayer) return;
  const p = match.activePlayer;
  if (match.ball.owner === p) {
    ctx.strokeStyle = 'rgba(255,226,122,0.55)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(match.ball.x, match.ball.y);
    ctx.lineTo(mouse.x, mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const r = 8 + Math.sin(time * 7) * 1.4;
  ctx.strokeStyle = '#ffe27a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mouse.x - r - 4, mouse.y);
  ctx.lineTo(mouse.x - 3, mouse.y);
  ctx.moveTo(mouse.x + 3, mouse.y);
  ctx.lineTo(mouse.x + r + 4, mouse.y);
  ctx.moveTo(mouse.x, mouse.y - r - 4);
  ctx.lineTo(mouse.x, mouse.y - 3);
  ctx.moveTo(mouse.x, mouse.y + 3);
  ctx.lineTo(mouse.x, mouse.y + r + 4);
  ctx.stroke();

  if (match.charging) {
    const power = match.chargePower;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(10,14,22,0.65)';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 8, 30, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.strokeStyle = power > 0.88 ? '#ff5a4d' : power > 0.58 ? '#ffb84d' : '#7ee08a';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 8, 30, Math.PI * 1.08, Math.PI * (1.08 + 0.84 * power));
    ctx.stroke();
  }
}
