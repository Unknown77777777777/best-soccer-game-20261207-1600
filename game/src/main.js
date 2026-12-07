import { VIEW } from './config.js';
import { InputState } from './input.js';
import { StadiumAudio } from './audio.js';
import { Match } from './match.js';
import { drawStadium, drawVignette } from './render-pitch.js';
import { drawAimMarker, drawBall, drawBallTrail, drawPlayer } from './render-players.js';
import { drawHud, drawOverlays } from './render-hud.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const input = new InputState(canvas);
const audio = new StadiumAudio();
const match = new Match(input, audio);

input.onAnyInput = () => audio.ensureStarted();
input.onFirstPlayInput = (kind) => match.takeOver(kind);

window.lanternLaneMatch = () => match.snapshot();

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let previous = performance.now();
let renderTime = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  if (!match.paused) renderTime += dt * match.speed;
  match.update(dt);
  draw();
  requestAnimationFrame(frame);
}

function draw() {
  ctx.save();
  if (match.fx.shake > 0.02) {
    const amount = match.fx.shake * 4;
    ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
  }
  drawStadium(ctx, match, renderTime);
  drawBallTrail(ctx, match.ball);
  const sorted = match.players.slice().sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, player, match, renderTime);
  drawBall(ctx, match.ball);
  match.fx.drawParticles(ctx);
  match.fx.drawConfetti(ctx);
  drawAimMarker(ctx, match, input.mouse, renderTime);
  ctx.restore();
  drawVignette(ctx);
  drawHud(ctx, match, audio);
  drawOverlays(ctx, match, renderTime);
}

requestAnimationFrame(frame);
