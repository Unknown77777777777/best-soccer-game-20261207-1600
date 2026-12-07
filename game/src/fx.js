import { PITCH, VIEW, seededRandom } from './config.js';

const CROWD_COLORS = ['#e8b64c', '#c94f5e', '#3fb7b2', '#e9e2d0', '#7a9cc6', '#d97b4f', '#9bc48a', '#b48ac9'];

export function buildCrowd() {
  const rand = seededRandom(20261207);
  const people = [];
  const rowsTop = 3;
  for (let row = 0; row < rowsTop; row++) {
    for (let x = 46; x < VIEW.width - 40; x += 13) {
      if (rand() < 0.12) continue;
      people.push({
        x: x + rand() * 6,
        y: 84 + row * 11 + rand() * 3,
        color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
        phase: rand() * Math.PI * 2,
        size: 2.4 + rand() * 1.4,
      });
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let x = 46; x < VIEW.width - 40; x += 14) {
      if (rand() < 0.18) continue;
      people.push({
        x: x + rand() * 6,
        y: 620 + row * 10 + rand() * 3,
        color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
        phase: rand() * Math.PI * 2,
        size: 2.2 + rand() * 1.2,
      });
    }
  }
  for (let y = 140; y < 600; y += 15) {
    for (const x of [34, 52, VIEW.width - 52, VIEW.width - 34]) {
      if (rand() < 0.2) continue;
      people.push({
        x: x + rand() * 5,
        y: y + rand() * 5,
        color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
        phase: rand() * Math.PI * 2,
        size: 2.3 + rand() * 1.2,
      });
    }
  }
  return people;
}

export class Effects {
  constructor() {
    this.particles = [];
    this.confetti = [];
    this.shake = 0;
    this.crowdExcitement = 0;
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.crowdExcitement = Math.max(0, this.crowdExcitement - dt * 0.32);
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity || 0) * dt;
      p.vx *= 1 - dt * 2.2;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const c of this.confetti) {
      c.life -= dt;
      c.x += c.vx * dt + Math.sin(c.life * 7 + c.phase) * 26 * dt;
      c.y += c.vy * dt;
      c.vy = Math.min(c.vy + 150 * dt, 92);
      c.rot += c.spin * dt;
    }
    this.confetti = this.confetti.filter((c) => c.life > 0 && c.y < VIEW.height + 12);
  }

  grassKick(x, y, dirAngle, amount = 8) {
    for (let i = 0; i < amount; i++) {
      const a = dirAngle + Math.PI + (Math.random() - 0.5) * 1.5;
      const speed = 35 + Math.random() * 95;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed * 0.55 - 28,
        gravity: 260,
        life: 0.35 + Math.random() * 0.35,
        size: 1.6 + Math.random() * 2.4,
        color: Math.random() < 0.6 ? '#4d9a52' : '#8a6b45',
      });
    }
  }

  goalCelebration(goalX) {
    this.shake = 1;
    this.crowdExcitement = 1;
    const colors = ['#e8b64c', '#c94f5e', '#3fb7b2', '#f4fbf7', '#ff7a45'];
    for (let i = 0; i < 150; i++) {
      this.confetti.push({
        x: goalX + (Math.random() - 0.5) * 420,
        y: 96 + Math.random() * 130,
        vx: (Math.random() - 0.5) * 90,
        vy: -30 - Math.random() * 80,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 11,
        phase: Math.random() * Math.PI * 2,
        life: 2.4 + Math.random() * 1.6,
        size: 4 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  postShake() {
    this.shake = Math.max(this.shake, 0.45);
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.min(1, p.life * 2.4);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
    }
    ctx.globalAlpha = 1;
  }

  drawConfetti(ctx) {
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.min(1, c.life);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

export { PITCH };
