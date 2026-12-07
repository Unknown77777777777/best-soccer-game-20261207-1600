import { PITCH, TEAMS, VIEW, clamp } from './config.js';
import { roundedRect } from './render-pitch.js';

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  roundedRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,168,0.32)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

export function drawHud(ctx, match, audio) {
  panel(ctx, 330, 8, 620, 58, 'rgba(13,18,34,0.92)');
  ctx.textBaseline = 'middle';

  ctx.fillStyle = TEAMS[0].shirt;
  roundedRect(ctx, 352, 20, 34, 34, 6);
  ctx.fill();
  ctx.fillStyle = TEAMS[0].stripe;
  ctx.fillRect(365, 20, 7, 34);
  ctx.fillStyle = TEAMS[1].shirt;
  roundedRect(ctx, 894, 20, 34, 34, 6);
  ctx.fill();
  ctx.fillStyle = TEAMS[1].stripe;
  ctx.fillRect(907, 20, 7, 34);

  ctx.font = '800 25px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9d2';
  ctx.fillText(TEAMS[0].short, 396, 30);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#d7fff6';
  ctx.fillText(TEAMS[1].short, 884, 30);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 38px Arial, sans-serif';
  ctx.fillText(`${match.score[0]} - ${match.score[1]}`, 640, 31);

  ctx.font = '800 21px Arial, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(match.clockText, 640, 56);
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillStyle = '#c8d2e8';
  ctx.fillText(match.half === 1 ? '1ST HALF' : '2ND HALF', 562, 56);
  const arrow = match.attackDir(0) > 0 ? 'EMB ATTACK >>' : '<< EMB ATTACK';
  ctx.fillStyle = '#ffb84d';
  ctx.fillText(arrow, 742, 56);

  ctx.textAlign = 'left';
  ctx.font = '700 12px Arial, sans-serif';
  ctx.fillStyle = '#c8d2e8';
  ctx.fillText('STAMINA', 396, 56);
  const avg = match.outfield(0).reduce((sum, p) => sum + p.stamina, 0) / 6;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(452, 52, 44, 7);
  ctx.fillStyle = avg > 0.35 ? '#7ee08a' : '#ffb84d';
  ctx.fillRect(453, 53, 42 * clamp(avg, 0, 1), 5);

  panel(ctx, 18, 8, 292, 58, 'rgba(13,18,34,0.82)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '900 19px Georgia, serif';
  ctx.fillText('FLOODLIGHT DERBY', 34, 27);
  ctx.font = '700 12px Arial, sans-serif';
  ctx.fillStyle = '#c8d2e8';
  ctx.fillText('Lantern Lane Cup - 7 v 7', 34, 50);

  panel(ctx, 970, 8, 292, 58, 'rgba(13,18,34,0.82)');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px Arial, sans-serif';
  const mode = match.demo ? 'DEMO' : 'YOU: EMBER';
  ctx.fillText(`${mode}   ${match.speed}x   ${match.lengthLabel}`, 1246, 27);
  ctx.font = '700 12px Arial, sans-serif';
  ctx.fillStyle = '#c8d2e8';
  ctx.fillText(audio.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)', 1246, 50);

  if (match.demo && match.phase !== 'fulltime') {
    panel(ctx, 470, 632, 340, 26, 'rgba(13,18,34,0.78)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe27a';
    ctx.font = '800 14px Arial, sans-serif';
    ctx.fillText('DEMO - press WASD or click to play', 640, 646);
  }

  panel(ctx, 18, 664, 1244, 48, 'rgba(10,14,26,0.92)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText(
    'WASD/arrows move - mouse aim - hold LMB shoot / tap tackle - RMB or Space pass/press - Shift sprint - Q switch - P pause - R restart - F speed - L length - M mute',
    34, 678,
  );
  ctx.fillStyle = '#eef3ff';
  ctx.font = 'italic 700 15px Georgia, serif';
  const commentary = match.commentaryTimer > 0 ? match.commentary : 'The lanterns glow over Lantern Lane Ground.';
  ctx.fillText(commentary, 34, 699);
}

export function drawOverlays(ctx, match, time) {
  if (match.phase === 'restart' && match.restartLabel) {
    panel(ctx, 500, 132, 280, 34, 'rgba(13,18,34,0.82)');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 17px Arial, sans-serif';
    ctx.fillText(match.restartLabel, 640, 150);
  }

  if (match.phase === 'goal' && match.lastScorer) {
    const team = TEAMS[match.lastScorer.team];
    const scale = 1 + Math.max(0, match.phaseTimer - 2.55) * 0.55;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 92px Arial, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(10,12,24,0.82)';
    ctx.strokeText('GOAL!', 0, 0);
    ctx.fillStyle = match.lastScorer.team === 0 ? '#ffb84d' : '#5ee0d2';
    ctx.fillText('GOAL!', 0, 0);
    ctx.restore();
    panel(ctx, 430, 356, 420, 64, 'rgba(13,18,34,0.88)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px Arial, sans-serif';
    ctx.fillText(`${match.lastScorer.name} - ${team.name}`, 640, 378);
    ctx.font = '700 17px Arial, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`EMB ${match.score[0]} - ${match.score[1]} TID   ${match.lastScorer.minute}'`, 640, 404);
  }

  if (match.phase === 'halftime') {
    panel(ctx, 390, 238, 500, 190, 'rgba(13,18,34,0.9)');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 44px Georgia, serif';
    ctx.fillText('HALF-TIME', 640, 282);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px Arial, sans-serif';
    ctx.fillText(`EMB ${match.score[0]} - ${match.score[1]} TID`, 640, 340);
    ctx.font = '700 17px Arial, sans-serif';
    ctx.fillStyle = '#c8d2e8';
    ctx.fillText('Teams swap ends for the second half.', 640, 392);
  }

  if (match.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(8,10,22,0.38)';
    ctx.fillRect(PITCH.left - 30, PITCH.top - 8, PITCH.width + 60, PITCH.height + 16);
    panel(ctx, 340, 176, 600, 330, 'rgba(13,18,34,0.94)');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 52px Georgia, serif';
    ctx.fillText('FULL TIME', 640, 222);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px Arial, sans-serif';
    ctx.fillText(`EMB ${match.score[0]} - ${match.score[1]} TID`, 640, 292);
    const winner = match.score[0] === match.score[1]
      ? 'A draw under the lanterns'
      : `${TEAMS[match.score[0] > match.score[1] ? 0 : 1].name} win the Lantern Lane Cup`;
    ctx.font = '800 21px Arial, sans-serif';
    ctx.fillStyle = '#ffd9a8';
    ctx.fillText(winner, 640, 348);
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillStyle = '#dbe4f5';
    if (match.scorers.length === 0) {
      ctx.fillText('No goals - the keepers ruled the night.', 640, 386);
    } else {
      const lines = match.scorers.slice(-6).map((s) => `${TEAMS[s.team].short}  ${s.name} ${s.minute}'`);
      lines.forEach((line, i) => ctx.fillText(line, 640, 382 + i * 20));
    }
    ctx.globalAlpha = 0.82 + Math.sin(time * 4) * 0.18;
    ctx.fillStyle = '#7ee08a';
    ctx.font = '900 19px Arial, sans-serif';
    ctx.fillText('Press R or click to play again', 640, 482);
    ctx.globalAlpha = 1;
  }

  if (match.paused) {
    ctx.fillStyle = 'rgba(8,10,22,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(ctx, 470, 286, 340, 140, 'rgba(13,18,34,0.95)');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 42px Georgia, serif';
    ctx.fillText('PAUSED', 640, 330);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px Arial, sans-serif';
    ctx.fillText('P resume - R restart - M mute', 640, 382);
  }
}
