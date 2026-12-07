import {
  PITCH, GOAL_HALF, CROSSBAR_Z, TEAMS, MATCH_LENGTHS, SPEEDS,
  SKIN_TONES, HAIR_TONES, clamp, dist,
} from './config.js';
import { Effects } from './fx.js';

const ROLE_SPEED = { GK: 222, DF: 240, MF: 254, FW: 270 };

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export class Match {
  constructor(input, audio) {
    this.input = input;
    this.audio = audio;
    this.fx = new Effects();
    this.speedIndex = 0;
    this.lengthIndex = 1;
    this.demo = true;
    this.paused = false;
    this.players = [];
    for (const team of TEAMS) {
      team.players.forEach((spec, i) => {
        this.players.push({
          team: team.id,
          role: spec.role,
          number: spec.number,
          name: spec.name,
          captain: Boolean(spec.captain),
          u: spec.u,
          v: spec.v,
          x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0,
          dir: team.id === 0 ? 0 : Math.PI,
          stamina: 1,
          phase: Math.random() * Math.PI * 2,
          speedBase: ROLE_SPEED[spec.role] + ((spec.number * 7) % 13) - 6,
          skin: SKIN_TONES[(team.id * 3 + i) % SKIN_TONES.length],
          hair: HAIR_TONES[(team.id * 2 + i * 2) % HAIR_TONES.length],
          tackleCooldown: 0,
          stumble: 0,
          decideTimer: Math.random() * 0.2,
          actionTimer: 0,
          holdTimer: 0,
          pressTimer: 0,
          diveTimer: 0,
          targetX: PITCH.cx, targetY: PITCH.cy,
          speedScale: 0.6,
          wantSprint: false,
          celebrating: false,
        });
      });
    }
    this.ball = {
      x: PITCH.cx, y: PITCH.cy, z: 0, vx: 0, vy: 0, vz: 0,
      owner: null, lastTouch: 0, lastPlayer: null, intended: null,
      pickupDelay: 0, noPickup: null, shotBy: null, trail: [],
    };
    this.score = [0, 0];
    this.scorers = [];
    this.half = 1;
    this.halfElapsed = 0;
    this.phase = 'play';
    this.phaseTimer = 0;
    this.restartLabel = '';
    this.lastScorer = null;
    this.commentary = 'Under the lanterns at Lantern Lane Ground, Ember Rovers meet Tide Athletic.';
    this.commentaryTimer = 5;
    this.charging = false;
    this.chargePower = 0;
    this.chargeOver = 0;
    this.activePlayer = null;
    this.ignoreNextLeftClick = false;
    this.elapsedTotal = 0;
    this.resetForKickoff(0, true);
    this.say('Kick-off under the floodlights. Ember Rovers get us under way.', 4);
  }

  get speed() { return SPEEDS[this.speedIndex]; }
  get lengthLabel() { return MATCH_LENGTHS[this.lengthIndex].label; }
  get halfDuration() { return MATCH_LENGTHS[this.lengthIndex].seconds / 2; }
  get clockMinutes() {
    const frac = clamp(this.halfElapsed / this.halfDuration, 0, 1);
    return this.half === 1 ? frac * 45 : 45 + frac * 45;
  }
  get clockText() {
    const totalSeconds = Math.floor(this.clockMinutes * 60);
    const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const ss = String(totalSeconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  attackDir(team) {
    const base = team === 0 ? 1 : -1;
    return this.half === 1 ? base : -base;
  }
  goalXFor(team) {
    return this.attackDir(team) > 0 ? PITCH.right : PITCH.left;
  }
  ownGoalX(team) {
    return this.attackDir(team) > 0 ? PITCH.left : PITCH.right;
  }
  teamPlayers(team) {
    return this.players.filter((p) => p.team === team);
  }
  outfield(team) {
    return this.players.filter((p) => p.team === team && p.role !== 'GK');
  }

  say(text, seconds = 3.4) {
    this.commentary = text;
    this.commentaryTimer = seconds;
  }

  startMatch(controlled) {
    this.score = [0, 0];
    this.scorers = [];
    this.half = 1;
    this.halfElapsed = 0;
    this.demo = !controlled;
    this.paused = false;
    this.lastScorer = null;
    for (const p of this.players) p.stamina = 1;
    this.resetForKickoff(0, true);
    this.say(controlled
      ? 'New match. You are in charge of Ember Rovers — attack the glowing arrow.'
      : 'Kick-off under the floodlights. Ember Rovers get us under way.', 4);
    this.audio.whistle(false);
  }

  takeOver(kind) {
    this.audio.ensureStarted();
    if (this.phase === 'fulltime') return;
    if (!this.demo) return;
    this.demo = false;
    this.activePlayer = this.nearestOutfield(0, this.ball.x, this.ball.y);
    if (kind === 'mouse') this.ignoreNextLeftClick = true;
    this.say('You take charge of Ember Rovers. WASD to move, mouse to aim.', 3.6);
  }

  resetForKickoff(kickoffTeam, instant = false) {
    for (const p of this.players) {
      const anchor = this.anchorFor(p, true);
      p.x = anchor.x;
      p.y = anchor.y;
      p.vx = 0; p.vy = 0;
      p.stumble = 0;
      p.celebrating = false;
      p.dir = this.attackDir(p.team) > 0 ? 0 : Math.PI;
    }
    const taker = this.teamPlayers(kickoffTeam).find((p) => p.role === 'FW');
    taker.x = PITCH.cx - this.attackDir(kickoffTeam) * 16;
    taker.y = PITCH.cy;
    const partner = this.teamPlayers(kickoffTeam).filter((p) => p.role === 'MF')[1];
    partner.x = PITCH.cx - this.attackDir(kickoffTeam) * 52;
    partner.y = PITCH.cy + 42;
    this.ball.x = PITCH.cx;
    this.ball.y = PITCH.cy;
    this.ball.z = 0;
    this.ball.vx = 0; this.ball.vy = 0; this.ball.vz = 0;
    this.ball.owner = taker;
    this.ball.lastTouch = kickoffTeam;
    this.ball.lastPlayer = taker;
    this.ball.intended = null;
    this.ball.shotBy = null;
    this.ball.trail = [];
    this.phase = instant ? 'play' : 'restart';
    this.phaseTimer = instant ? 0 : 0.9;
    this.restartLabel = 'KICK-OFF';
    this.charging = false;
    if (!this.demo) {
      this.activePlayer = kickoffTeam === 0 ? taker : this.nearestOutfield(0, this.ball.x, this.ball.y);
    }
  }

  anchorFor(p, atKickoff = false) {
    const dir = this.attackDir(p.team);
    if (p.role === 'GK') {
      const gx = this.ownGoalX(p.team);
      const ballDist = Math.abs(this.ball.x - gx);
      const advance = atKickoff ? 24 : clamp(58 - ballDist * 0.055, 18, 46);
      return {
        x: gx + dir * advance,
        y: PITCH.cy + clamp((this.ball.y - PITCH.cy) * 0.66, -82, 82),
      };
    }
    let x = dir > 0 ? PITCH.left + p.u * PITCH.width : PITCH.right - p.u * PITCH.width;
    let y = PITCH.cy + p.v * (PITCH.height / 2) * 0.88;
    if (!atKickoff) {
      const ownerTeam = this.ball.owner ? this.ball.owner.team : -1;
      const push = ownerTeam === p.team ? 34 : ownerTeam === 1 - p.team ? -46 : 0;
      x += (this.ball.x - PITCH.cx) * 0.2 + dir * push;
      y += (this.ball.y - PITCH.cy) * 0.15;
    }
    return {
      x: clamp(x, PITCH.left + 26, PITCH.right - 26),
      y: clamp(y, PITCH.top + 24, PITCH.bottom - 24),
    };
  }

  nearestOutfield(team, x, y, exclude = null) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.outfield(team)) {
      if (p === exclude) continue;
      const d = dist(p.x, p.y, x, y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  update(rawDt) {
    this.handleInputEvents();
    if (this.paused) return;
    let remaining = Math.min(rawDt, 0.12) * this.speed;
    while (remaining > 0) {
      const dt = Math.min(remaining, 1 / 60);
      this.step(dt);
      remaining -= dt;
    }
  }

  step(dt) {
    this.elapsedTotal += dt;
    this.fx.update(dt);
    if (this.commentaryTimer > 0) this.commentaryTimer -= dt;
    for (const p of this.players) {
      p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
      p.actionTimer = Math.max(0, p.actionTimer - dt);
      p.stumble = Math.max(0, p.stumble - dt);
      p.pressTimer = Math.max(0, p.pressTimer - dt);
      p.diveTimer = Math.max(0, p.diveTimer - dt);
    }
    this.ball.pickupDelay = Math.max(0, this.ball.pickupDelay - dt);

    if (this.phase === 'goal' || this.phase === 'halftime' || this.phase === 'fulltime') {
      this.phaseTimer -= dt;
      this.updateCelebrationMovement(dt);
      this.integratePlayers(dt);
      if (this.phase === 'goal' && this.phaseTimer <= 0) {
        const conceding = 1 - this.lastScorer.team;
        this.resetForKickoff(conceding);
        this.audio.whistle(false);
      } else if (this.phase === 'halftime' && this.phaseTimer <= 0) {
        this.half = 2;
        this.halfElapsed = 0;
        this.resetForKickoff(1);
        this.say('Second half. The teams have swapped ends — watch the attack arrow.', 4);
        this.audio.whistle(false);
      }
      return;
    }

    if (this.phase === 'play') {
      this.halfElapsed += dt;
      if (this.halfElapsed >= this.halfDuration) {
        if (this.half === 1) {
          this.phase = 'halftime';
          this.phaseTimer = 3.2;
          this.charging = false;
          this.say(`Half-time at Lantern Lane: Ember ${this.score[0]}-${this.score[1]} Tide.`, 4);
          this.audio.whistle(true);
        } else {
          this.phase = 'fulltime';
          this.phaseTimer = 9999;
          this.charging = false;
          const result = this.score[0] === this.score[1]
            ? 'Honours even at Lantern Lane.'
            : `${TEAMS[this.score[0] > this.score[1] ? 0 : 1].name} take the Lantern Lane Cup.`;
          this.say(`Full time. ${result}`, 6);
          this.audio.whistle(true);
          this.audio.crowdGoal();
          this.fx.crowdExcitement = 0.8;
        }
        return;
      }
    } else if (this.phase === 'restart') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.phase = 'play';
    }

    this.updateHuman(dt);
    this.updateAI(dt);
    this.integratePlayers(dt);
    this.updateBall(dt);
    this.updateCharge(dt);
  }

  handleInputEvents() {
    for (const event of this.input.drainEvents()) {
      if (event.type === 'keydown') {
        const key = event.key;
        if (key === 'p') {
          this.paused = !this.paused;
        } else if (key === 'm') {
          this.audio.ensureStarted();
          const muted = this.audio.toggleMute();
          this.say(muted ? 'Sound off.' : 'Sound on.', 1.6);
        } else if (key === 'f') {
          this.speedIndex = (this.speedIndex + 1) % SPEEDS.length;
          this.say(`Match speed ${this.speed}x.`, 1.6);
        } else if (key === 'l') {
          const frac = this.halfElapsed / this.halfDuration;
          this.lengthIndex = (this.lengthIndex + 1) % MATCH_LENGTHS.length;
          this.halfElapsed = frac * this.halfDuration;
          this.say(`Match length: ${this.lengthLabel.toLowerCase()}.`, 1.8);
        } else if (key === 'r') {
          this.audio.ensureStarted();
          this.startMatch(true);
        } else if (!this.demo && !this.paused && this.phase === 'play') {
          if (key === 'q' || key === 'tab') this.switchActive();
          if (key === ' ') this.humanPassOrPress();
        }
      } else if (event.type === 'mouseleftdown') {
        if (this.phase === 'fulltime') {
          this.audio.ensureStarted();
          this.startMatch(true);
        } else if (this.ignoreNextLeftClick) {
          this.ignoreNextLeftClick = false;
        } else if (!this.demo && !this.paused && this.phase === 'play') {
          if (this.ball.owner === this.activePlayer) {
            this.charging = true;
            this.chargePower = 0;
            this.chargeOver = 0;
          } else {
            this.humanTackle();
          }
        }
      } else if (event.type === 'mouseleftup') {
        if (this.charging) this.releaseShot();
      } else if (event.type === 'mouserightdown') {
        if (!this.demo && !this.paused && this.phase === 'play') this.humanPassOrPress();
      }
    }
  }

  switchActive() {
    const next = this.nearestOutfield(0, this.ball.x, this.ball.y, this.activePlayer);
    if (next) {
      this.activePlayer = next;
      this.charging = false;
    }
  }

  updateHuman(dt) {
    if (this.demo || !this.activePlayer || this.phase !== 'play') return;
    const p = this.activePlayer;
    const move = this.input.moveVector();
    const sprint = this.input.sprinting && p.stamina > 0.04 && (move.x || move.y);
    let scale = sprint ? 1.32 : 0.92;
    if (this.ball.owner === p) scale *= this.charging ? 0.45 : 0.88;
    if (p.stumble > 0) scale *= 0.35;
    const speed = p.speedBase * scale * (0.74 + 0.26 * p.stamina);
    p.vx += (move.x * speed - p.vx) * Math.min(1, dt * 10);
    p.vy += (move.y * speed - p.vy) * Math.min(1, dt * 10);
    if (move.x || move.y) p.dir = Math.atan2(move.y, move.x);
    else if (this.ball.owner === p) p.dir = Math.atan2(this.input.mouse.y - p.y, this.input.mouse.x - p.x);
    this.applyStamina(p, sprint, Math.hypot(p.vx, p.vy), dt);
    if (sprint && Math.random() < dt * 7) this.fx.grassKick(p.x, p.y + 14, p.dir, 2);
    p.sprintingNow = sprint;
  }

  applyStamina(p, sprinting, speedNow, dt) {
    if (sprinting && speedNow > 120) p.stamina = clamp(p.stamina - dt * 0.15, 0, 1);
    else if (speedNow < 70) p.stamina = clamp(p.stamina + dt * 0.1, 0, 1);
    else p.stamina = clamp(p.stamina + dt * 0.045, 0, 1);
  }

  updateCharge(dt) {
    if (!this.charging) return;
    if (this.ball.owner !== this.activePlayer) {
      this.charging = false;
      return;
    }
    this.chargePower = clamp(this.chargePower + dt / 0.85, 0, 1);
    if (this.chargePower >= 1) this.chargeOver += dt;
  }

  releaseShot() {
    const p = this.activePlayer;
    this.charging = false;
    if (!p || this.ball.owner !== p) return;
    let angle = Math.atan2(this.input.mouse.y - p.y, this.input.mouse.x - p.x);
    if (dist(p.x, p.y, this.input.mouse.x, this.input.mouse.y) < 24) angle = p.dir;
    if (this.chargeOver > 0.08) angle += (Math.random() - 0.5) * 0.24;
    const power = clamp(0.22 + this.chargePower * 0.78, 0, 1) * (0.78 + 0.22 * p.stamina);
    this.shoot(p, angle, power);
  }

  shoot(p, angle, power) {
    const ball = this.ball;
    ball.owner = null;
    ball.intended = null;
    ball.shotBy = p;
    ball.lastTouch = p.team;
    ball.lastPlayer = p;
    ball.noPickup = p;
    ball.pickupDelay = 0.32;
    const speed = 400 + power * 560;
    ball.vx = Math.cos(angle) * speed;
    ball.vy = Math.sin(angle) * speed;
    ball.vz = power < 0.42 ? power * 130 : 70 + (power - 0.42) * 430;
    ball.z = Math.max(ball.z, 2);
    p.dir = angle;
    this.audio.kick(power);
    this.fx.grassKick(ball.x, ball.y + 6, angle, 7);
    const goalX = this.goalXFor(p.team);
    if (Math.abs(goalX - p.x) < 430) {
      this.say(pick([
        `${p.name} lets fly for ${TEAMS[p.team].short}!`,
        `${p.name} strikes it toward the far corner!`,
        `Shot from ${p.name} — the crowd rises!`,
      ]), 2.4);
    }
  }

  passTo(p, receiver, leadSeconds = 0.55) {
    const ball = this.ball;
    const tx = receiver.x + receiver.vx * leadSeconds;
    const ty = receiver.y + receiver.vy * leadSeconds;
    const d = Math.max(40, dist(ball.x, ball.y, tx, ty));
    const speed = clamp(300 + d * 1.15, 340, 640);
    const angle = Math.atan2(ty - ball.y, tx - ball.x);
    ball.owner = null;
    ball.intended = receiver;
    ball.shotBy = null;
    ball.lastTouch = p.team;
    ball.lastPlayer = p;
    ball.noPickup = p;
    ball.pickupDelay = 0.22;
    ball.vx = Math.cos(angle) * speed;
    ball.vy = Math.sin(angle) * speed;
    ball.vz = d > 330 ? 95 : 0;
    ball.z = Math.max(ball.z, d > 330 ? 3 : 0);
    p.dir = angle;
    this.audio.kick(0.32);
  }

  humanPassOrPress() {
    const p = this.activePlayer;
    if (!p) return;
    if (this.ball.owner === p) {
      const aim = Math.atan2(this.input.mouse.y - p.y, this.input.mouse.x - p.x);
      const move = this.input.moveVector();
      const refAngle = dist(p.x, p.y, this.input.mouse.x, this.input.mouse.y) > 40
        ? aim
        : (move.x || move.y ? Math.atan2(move.y, move.x) : p.dir);
      let best = null;
      let bestScore = -Infinity;
      for (const mate of this.outfield(0)) {
        if (mate === p) continue;
        const angle = Math.atan2(mate.y - p.y, mate.x - p.x);
        let diff = Math.abs(angle - refAngle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        const d = dist(p.x, p.y, mate.x, mate.y);
        const score = Math.cos(diff) * 2.2 - d / 520 + this.openness(mate) * 0.5;
        if (score > bestScore) { bestScore = score; best = mate; }
      }
      if (best) this.passTo(p, best);
    } else if (this.ball.owner && this.ball.owner.team === 1) {
      const presser = this.nearestOutfield(0, this.ball.x, this.ball.y, p);
      if (presser && presser.stamina > 0.12) {
        presser.pressTimer = 1.5;
        presser.stamina = clamp(presser.stamina - 0.05, 0, 1);
        this.say(`${presser.name} is sent to press the ball.`, 1.8);
      }
    }
  }

  humanTackle() {
    const p = this.activePlayer;
    if (!p || p.tackleCooldown > 0 || p.stumble > 0) return;
    this.attemptTackle(p, true);
  }

  attemptTackle(p, human = false) {
    const ball = this.ball;
    p.tackleCooldown = human ? 0.75 : 1.5;
    const targetX = ball.owner ? ball.owner.x : ball.x;
    const targetY = ball.owner ? ball.owner.y : ball.y;
    const angle = Math.atan2(targetY - p.y, targetX - p.x);
    p.dir = angle;
    p.vx += Math.cos(angle) * 250;
    p.vy += Math.sin(angle) * 250;
    this.fx.grassKick(p.x, p.y + 14, angle, 9);
    this.audio.tackle();
    const carrier = ball.owner;
    if (carrier && carrier.team !== p.team) {
      const d = dist(p.x, p.y, carrier.x, carrier.y);
      const sprintBonus = carrier.sprintingNow ? 0.16 : 0;
      const chance = clamp(1.15 - d / 62, 0.08, 0.92) + sprintBonus + (human ? 0.08 : 0);
      if (d < 58 && Math.random() < chance) {
        ball.owner = null;
        ball.intended = null;
        ball.shotBy = null;
        ball.lastTouch = p.team;
        ball.lastPlayer = p;
        ball.noPickup = carrier;
        ball.pickupDelay = 0.3;
        const knock = angle + (Math.random() - 0.5) * 0.9;
        ball.vx = Math.cos(knock) * 210;
        ball.vy = Math.sin(knock) * 210;
        ball.vz = 25;
        carrier.stumble = 0.4;
        this.say(pick([
          `${p.name} wins it cleanly for ${TEAMS[p.team].short}!`,
          `Strong challenge from ${p.name} — ball loose!`,
        ]), 2.4);
        return true;
      }
      p.stumble = 0.55;
      this.say(`${p.name} lunges and misses — ${carrier.name} rides the challenge.`, 2.2);
      return false;
    }
    if (!carrier && dist(p.x, p.y, ball.x, ball.y) > 44) p.stumble = 0.4;
    return false;
  }

  openness(p) {
    let nearest = Infinity;
    for (const opp of this.players) {
      if (opp.team === p.team) continue;
      nearest = Math.min(nearest, dist(p.x, p.y, opp.x, opp.y));
    }
    return clamp(nearest / 190, 0, 1);
  }

  laneClearance(from, to) {
    let worst = 1;
    for (const opp of this.players) {
      if (opp.team === from.team) continue;
      const vx = to.x - from.x;
      const vy = to.y - from.y;
      const len2 = vx * vx + vy * vy || 1;
      const t = clamp(((opp.x - from.x) * vx + (opp.y - from.y) * vy) / len2, 0, 1);
      const px = from.x + vx * t;
      const py = from.y + vy * t;
      const d = dist(opp.x, opp.y, px, py);
      worst = Math.min(worst, clamp(d / 74, 0, 1));
    }
    return worst;
  }

  updateAI(dt) {
    const ball = this.ball;
    const owner = ball.owner;
    const pressers = { 0: new Set(), 1: new Set() };
    for (const team of [0, 1]) {
      const sorted = this.outfield(team)
        .slice()
        .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      if (!owner) {
        if (sorted[0]) pressers[team].add(sorted[0]);
        if (sorted[1] && dist(sorted[1].x, sorted[1].y, ball.x, ball.y) < 210) pressers[team].add(sorted[1]);
      } else if (owner.team !== team) {
        if (sorted[0]) pressers[team].add(sorted[0]);
        const ownThird = Math.abs(ball.x - this.ownGoalX(team)) < PITCH.width * 0.36;
        if (sorted[1] && (ownThird || sorted[1].pressTimer > 0)) pressers[team].add(sorted[1]);
      }
      for (const p of sorted) if (p.pressTimer > 0) pressers[team].add(p);
    }

    for (const p of this.players) {
      const humanControlled = !this.demo && p === this.activePlayer && this.phase === 'play';
      if (humanControlled) continue;
      p.decideTimer -= dt;
      if (p.decideTimer <= 0) {
        p.decideTimer = 0.12 + Math.random() * 0.08;
        this.decideFor(p, pressers[p.team].has(p));
      }
      this.steerTowardTarget(p, dt);
    }
  }

  decideFor(p, isPresser) {
    const ball = this.ball;
    const owner = ball.owner;
    const dir = this.attackDir(p.team);
    p.wantSprint = false;
    p.speedScale = 0.62;

    if (this.phase === 'restart') {
      if (owner === p) {
        p.targetX = p.x; p.targetY = p.y; p.speedScale = 0.1;
      } else {
        const anchor = this.anchorFor(p);
        p.targetX = anchor.x; p.targetY = anchor.y;
        p.speedScale = 0.75;
      }
      return;
    }

    if (p.role === 'GK') {
      if (owner === p) {
        p.targetX = p.x; p.targetY = p.y; p.speedScale = 0.1;
        if (p.holdTimer <= 0 && p.actionTimer <= 0) this.distributeFromKeeper(p);
        return;
      }
      const anchor = this.anchorFor(p);
      const looseClose = !owner && dist(p.x, p.y, ball.x, ball.y) < 150
        && Math.abs(ball.x - this.ownGoalX(p.team)) < 190;
      if (looseClose) {
        p.targetX = ball.x; p.targetY = ball.y;
        p.speedScale = 1.05;
        p.wantSprint = true;
      } else {
        p.targetX = anchor.x; p.targetY = anchor.y;
        p.speedScale = 0.95;
      }
      return;
    }

    if (owner === p) {
      this.decideCarrier(p);
      return;
    }

    if (!owner) {
      if (isPresser) {
        const lead = 0.28;
        p.targetX = ball.x + ball.vx * lead;
        p.targetY = ball.y + ball.vy * lead;
        p.speedScale = 1.12;
        p.wantSprint = dist(p.x, p.y, ball.x, ball.y) > 130 && p.stamina > 0.2;
      } else {
        const anchor = this.anchorFor(p);
        p.targetX = anchor.x; p.targetY = anchor.y;
      }
      return;
    }

    if (owner.team === p.team) {
      const anchor = this.anchorFor(p);
      const openSide = p.v >= 0 ? 1 : -1;
      p.targetX = clamp(anchor.x + dir * (p.role === 'FW' ? 62 : 34), PITCH.left + 30, PITCH.right - 30);
      p.targetY = clamp(anchor.y + openSide * 26, PITCH.top + 30, PITCH.bottom - 30);
      if (p.role === 'FW' && Math.abs(owner.x - this.goalXFor(p.team)) < 330) {
        p.targetX = clamp(this.goalXFor(p.team) - dir * 120, PITCH.left + 40, PITCH.right - 40);
        p.targetY = PITCH.cy + openSide * 62;
        p.speedScale = 0.95;
        p.wantSprint = p.stamina > 0.3;
      }
      return;
    }

    if (isPresser && p.stamina > 0.06) {
      const carrier = owner;
      const d = dist(p.x, p.y, carrier.x, carrier.y);
      if (d < 42 && p.tackleCooldown <= 0 && p.actionTimer <= 0) {
        p.actionTimer = 0.5;
        if (Math.random() < 0.78) {
          this.attemptTackle(p, false);
          return;
        }
      }
      const goalSideX = carrier.x + (this.ownGoalX(p.team) > carrier.x ? 30 : -30);
      if (d < 52) {
        p.targetX = goalSideX;
        p.targetY = carrier.y + clamp(p.y - carrier.y, -26, 26);
        p.speedScale = 0.82;
      } else {
        p.targetX = carrier.x + carrier.vx * 0.22;
        p.targetY = carrier.y + carrier.vy * 0.22;
        p.speedScale = 1.14;
        p.wantSprint = d > 120 && p.stamina > 0.18;
      }
      return;
    }

    const anchor = this.anchorFor(p);
    let markX = anchor.x;
    let markY = anchor.y;
    let nearestOpp = null;
    let nearestD = Infinity;
    for (const opp of this.outfield(1 - p.team)) {
      const d = dist(p.x, p.y, opp.x, opp.y);
      if (d < nearestD) { nearestD = d; nearestOpp = opp; }
    }
    if (nearestOpp && nearestD < 240) {
      markX = (anchor.x + nearestOpp.x + (this.ownGoalX(p.team) > nearestOpp.x ? 34 : -34)) / 2;
      markY = (anchor.y + nearestOpp.y) / 2;
    }
    p.targetX = markX;
    p.targetY = markY;
    p.speedScale = 0.68;
  }

  decideCarrier(p) {
    const dir = this.attackDir(p.team);
    const goalX = this.goalXFor(p.team);
    const distGoal = dist(p.x, p.y, goalX, PITCH.cy);
    let nearestOpp = null;
    let pressure = Infinity;
    for (const opp of this.outfield(1 - p.team)) {
      const d = dist(p.x, p.y, opp.x, opp.y);
      if (d < pressure) { pressure = d; nearestOpp = opp; }
    }

    if (p.actionTimer <= 0) {
      const angleToGoal = Math.abs(Math.atan2(PITCH.cy - p.y, goalX - p.x));
      const shootingAngleOk = Math.cos(angleToGoal) > 0.55 || distGoal < 190;
      const shootChance = distGoal < 180 ? 0.5 : distGoal < 265 ? 0.26 : distGoal < 340 ? 0.1 : 0;
      if (shootingAngleOk && Math.random() < shootChance) {
        const corner = (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 20);
        const aimY = PITCH.cy + corner;
        let angle = Math.atan2(aimY - p.y, goalX - p.x);
        const error = (Math.random() - 0.5) * (0.095 + (pressure < 70 ? 0.09 : 0) + (1 - p.stamina) * 0.05);
        angle += error;
        const power = clamp(0.42 + distGoal / 620 + Math.random() * 0.16, 0.45, 0.94)
          * (0.8 + 0.2 * p.stamina);
        p.actionTimer = 0.8;
        this.shoot(p, angle, power);
        return;
      }
      const wideNearGoal = Math.abs(goalX - p.x) < 190 && Math.abs(p.y - PITCH.cy) > 150;
      const shouldPass = pressure < 72 || wideNearGoal || Math.random() < 0.22;
      if (shouldPass) {
        const receiver = this.bestPassOption(p, wideNearGoal);
        if (receiver) {
          p.actionTimer = 0.55;
          this.passTo(p, receiver, wideNearGoal ? 0.35 : 0.55);
          return;
        }
      }
      p.actionTimer = 0.48;
    }

    let targetX = goalX - dir * 30;
    let targetY = PITCH.cy + clamp((p.y - PITCH.cy) * 0.45, -120, 120);
    if (nearestOpp && pressure < 120) {
      const awayY = p.y < nearestOpp.y ? -1 : 1;
      targetY = clamp(p.y + awayY * 130, PITCH.top + 42, PITCH.bottom - 42);
      targetX = p.x + dir * 190;
    }
    p.targetX = targetX;
    p.targetY = targetY;
    p.speedScale = 1.02;
    p.wantSprint = pressure > 105 && p.stamina > 0.24 && distGoal > 220;
    p.sprintingNow = p.wantSprint;
  }

  bestPassOption(p, cross = false) {
    const dir = this.attackDir(p.team);
    let best = null;
    let bestScore = -Infinity;
    for (const mate of this.outfield(p.team)) {
      if (mate === p) continue;
      const d = dist(p.x, p.y, mate.x, mate.y);
      if (d < 55) continue;
      const forward = (mate.x - p.x) * dir;
      let score = forward / 240 + this.openness(mate) * 1.15
        + this.laneClearance(p, mate) * 0.9 - d / 760;
      if (cross && mate.role === 'FW') score += 1.1;
      if (mate.role === 'DF' && forward < -60) score -= 0.35;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    return bestScore > -0.4 ? best : null;
  }

  distributeFromKeeper(p) {
    const mates = this.outfield(p.team).filter((m) => m.role !== 'FW' || Math.random() < 0.3);
    let best = null;
    let bestScore = -Infinity;
    for (const mate of mates) {
      const score = this.openness(mate) * 1.4 + this.laneClearance(p, mate) - dist(p.x, p.y, mate.x, mate.y) / 900;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    if (best) {
      p.actionTimer = 0.8;
      this.passTo(p, best, 0.5);
      this.say(`${p.name} rolls it out to ${best.name}.`, 2.2);
    }
  }

  steerTowardTarget(p, dt) {
    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const d = Math.hypot(dx, dy);
    const sprint = p.wantSprint && p.stamina > 0.05 && d > 46;
    let scale = p.speedScale * (sprint ? 1.3 : 1);
    if (this.ball.owner === p) scale *= 0.9;
    if (p.stumble > 0) scale *= 0.32;
    const arrive = clamp(d / 70, 0.12, 1);
    const speed = p.speedBase * scale * arrive * (0.74 + 0.26 * p.stamina);
    const desiredVx = d > 2 ? (dx / d) * speed : 0;
    const desiredVy = d > 2 ? (dy / d) * speed : 0;
    const blend = Math.min(1, dt * (p.role === 'GK' ? 9 : 6.5));
    p.vx += (desiredVx - p.vx) * blend;
    p.vy += (desiredVy - p.vy) * blend;
    if (Math.hypot(p.vx, p.vy) > 26) p.dir = Math.atan2(p.vy, p.vx);
    this.applyStamina(p, sprint, Math.hypot(p.vx, p.vy), dt);
    p.sprintingNow = sprint;
    if (sprint && Math.random() < dt * 6) this.fx.grassKick(p.x, p.y + 14, p.dir, 2);
  }

  updateCelebrationMovement(dt) {
    for (const p of this.players) {
      if (this.phase === 'goal' && p.celebrating) {
        const cornerX = this.goalXFor(p.team) - this.attackDir(p.team) * 70;
        const cornerY = p.v >= 0 ? PITCH.bottom - 52 : PITCH.top + 52;
        p.targetX = cornerX + (p.number % 4) * 22 - 30;
        p.targetY = cornerY + ((p.number * 3) % 3) * 18 - 16;
        p.speedScale = 1.05;
        p.wantSprint = false;
        this.steerTowardTarget(p, dt);
      } else if (this.phase === 'halftime') {
        const anchor = this.anchorFor(p, true);
        p.targetX = anchor.x; p.targetY = anchor.y;
        p.speedScale = 0.55;
        p.wantSprint = false;
        this.steerTowardTarget(p, dt);
      } else {
        p.vx *= 1 - dt * 3;
        p.vy *= 1 - dt * 3;
      }
    }
    if (this.ball.owner) {
      this.ball.x = this.ball.owner.x;
      this.ball.y = this.ball.owner.y + 12;
    }
  }

  integratePlayers(dt) {
    for (const p of this.players) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += Math.hypot(p.vx, p.vy) * dt * 0.055;
      p.x = clamp(p.x, PITCH.left + 12, PITCH.right - 12);
      p.y = clamp(p.y, PITCH.top + 12, PITCH.bottom - 12);
    }
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01 && d < 21) {
          const push = (21 - d) / 2;
          const ux = dx / d;
          const uy = dy / d;
          a.x -= ux * push; a.y -= uy * push;
          b.x += ux * push; b.y += uy * push;
        }
      }
    }
  }

  updateBall(dt) {
    const ball = this.ball;
    if (ball.owner) {
      const owner = ball.owner;
      if (owner.role === 'GK') owner.holdTimer = Math.max(0, owner.holdTimer - dt);
      const touch = owner.sprintingNow ? 27 : 17;
      const tx = clamp(owner.x + Math.cos(owner.dir) * touch, PITCH.left + 7, PITCH.right - 7);
      const ty = clamp(owner.y + Math.sin(owner.dir) * touch + 8, PITCH.top + 7, PITCH.bottom - 7);
      const blend = Math.min(1, dt * 16);
      ball.x += (tx - ball.x) * blend;
      ball.y += (ty - ball.y) * blend;
      ball.z = Math.max(0, ball.z - dt * 160);
      ball.vx = owner.vx;
      ball.vy = owner.vy;
      ball.vz = 0;
      ball.trail = [];
      return;
    }

    const prevX = ball.x;
    const prevY = ball.y;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.z > 0 || ball.vz > 0) {
      ball.z += ball.vz * dt;
      ball.vz -= 920 * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        if (ball.vz < -130) {
          ball.vz = -ball.vz * 0.42;
          ball.vx *= 0.86;
          ball.vy *= 0.86;
        } else {
          ball.vz = 0;
        }
      }
    }
    const speed = Math.hypot(ball.vx, ball.vy);
    if (ball.z === 0 && speed > 0) {
      const next = Math.max(0, speed - (210 + speed * 0.34) * dt);
      ball.vx *= next / speed;
      ball.vy *= next / speed;
    } else {
      ball.vx *= 1 - dt * 0.08;
      ball.vy *= 1 - dt * 0.08;
    }

    if (speed > 360) {
      ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
      if (ball.trail.length > 9) ball.trail.pop();
    } else if (ball.trail.length) {
      ball.trail.pop();
    }

    if (this.checkPosts(prevX, prevY)) return;
    if (this.checkGoalOrOut(prevX)) return;
    this.checkPickup();
  }

  checkPosts(prevX, prevY) {
    const ball = this.ball;
    const posts = [
      { x: PITCH.left, y: PITCH.cy - GOAL_HALF },
      { x: PITCH.left, y: PITCH.cy + GOAL_HALF },
      { x: PITCH.right, y: PITCH.cy - GOAL_HALF },
      { x: PITCH.right, y: PITCH.cy + GOAL_HALF },
    ];
    for (const post of posts) {
      const d = dist(ball.x, ball.y, post.x, post.y);
      if (d < 11 && ball.z < CROSSBAR_Z + 8) {
        const nx = (ball.x - post.x) / (d || 1);
        const ny = (ball.y - post.y) / (d || 1);
        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx = (ball.vx - 2 * dot * nx) * 0.72;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.72;
        ball.x = prevX;
        ball.y = prevY;
        ball.shotBy = null;
        this.audio.postPing();
        this.audio.crowdOoh();
        this.fx.postShake();
        this.say('Off the post! The lanterns sway with the gasp.', 2.8);
        return false;
      }
    }
    return false;
  }

  checkGoalOrOut(prevX) {
    const ball = this.ball;
    const inMouth = Math.abs(ball.y - PITCH.cy) < GOAL_HALF;
    const crossedLeft = prevX >= PITCH.left && ball.x < PITCH.left;
    const crossedRight = prevX <= PITCH.right && ball.x > PITCH.right;
    if ((crossedLeft || crossedRight) && inMouth && ball.z < CROSSBAR_Z) {
      const scoringTeam = crossedRight
        ? (this.attackDir(0) > 0 ? 0 : 1)
        : (this.attackDir(0) > 0 ? 1 : 0);
      this.onGoal(scoringTeam, crossedRight ? PITCH.right : PITCH.left);
      return true;
    }
    if (ball.y < PITCH.top - 4 || ball.y > PITCH.bottom + 4) {
      const awarded = 1 - ball.lastTouch;
      const spotX = clamp(ball.x, PITCH.left + 36, PITCH.right - 36);
      const spotY = ball.y < PITCH.top ? PITCH.top + 16 : PITCH.bottom - 16;
      const taker = this.nearestOutfield(awarded, spotX, spotY);
      this.setRestart(`THROW-IN — ${TEAMS[awarded].short}`, awarded, spotX, spotY, taker);
      this.say(`Out of play. Throw-in to ${TEAMS[awarded].name}.`, 2.2);
      return true;
    }
    if (ball.x < PITCH.left - 4 || ball.x > PITCH.right + 4) {
      const defendingTeam = ball.x < PITCH.left
        ? (this.attackDir(0) > 0 ? 0 : 1)
        : (this.attackDir(0) > 0 ? 1 : 0);
      const attackingTeam = 1 - defendingTeam;
      if (ball.lastTouch === attackingTeam) {
        const keeper = this.teamPlayers(defendingTeam).find((p) => p.role === 'GK');
        const spotX = this.ownGoalX(defendingTeam) + this.attackDir(defendingTeam) * 58;
        this.setRestart(`GOAL KICK — ${TEAMS[defendingTeam].short}`, defendingTeam, spotX, PITCH.cy, keeper);
        this.say(inMouth && ball.z >= CROSSBAR_Z
          ? 'Over the bar! Goal kick.'
          : `Behind for a goal kick to ${TEAMS[defendingTeam].name}.`, 2.4);
        this.audio.crowdOoh();
      } else {
        const cornerX = ball.x < PITCH.left ? PITCH.left + 20 : PITCH.right - 20;
        const cornerY = ball.y < PITCH.cy ? PITCH.top + 20 : PITCH.bottom - 20;
        const taker = this.nearestOutfield(attackingTeam, cornerX, cornerY);
        this.setRestart(`CORNER — ${TEAMS[attackingTeam].short}`, attackingTeam, cornerX, cornerY, taker);
        this.say(`Corner to ${TEAMS[attackingTeam].name}. Lantern Lane holds its breath.`, 2.6);
      }
      return true;
    }
    return false;
  }

  setRestart(label, team, spotX, spotY, taker) {
    const ball = this.ball;
    this.phase = 'restart';
    this.phaseTimer = 0.75;
    this.restartLabel = label;
    this.charging = false;
    taker.x = clamp(spotX - this.attackDir(team) * 18, PITCH.left + 14, PITCH.right - 14);
    taker.y = clamp(spotY, PITCH.top + 14, PITCH.bottom - 14);
    taker.vx = 0; taker.vy = 0;
    taker.dir = Math.atan2(PITCH.cy - taker.y, PITCH.cx - taker.x);
    if (taker.role === 'GK') taker.holdTimer = 0.55;
    ball.x = spotX;
    ball.y = spotY;
    ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.owner = taker;
    ball.intended = null;
    ball.shotBy = null;
    ball.lastTouch = team;
    ball.lastPlayer = taker;
    ball.trail = [];
    if (!this.demo) {
      this.activePlayer = team === 0 && taker.role !== 'GK'
        ? taker
        : this.nearestOutfield(0, ball.x, ball.y);
    }
    this.audio.whistle(false);
  }

  onGoal(team, goalX) {
    const ball = this.ball;
    const scorer = ball.shotBy && ball.shotBy.team === team
      ? ball.shotBy
      : ball.lastPlayer && ball.lastPlayer.team === team
        ? ball.lastPlayer
        : this.teamPlayers(team).find((p) => p.role === 'FW');
    this.score[team] += 1;
    const minute = Math.max(1, Math.ceil(this.clockMinutes));
    this.scorers.push({ team, name: scorer.name, minute });
    this.lastScorer = { team, name: scorer.name, minute };
    this.phase = 'goal';
    this.phaseTimer = 2.9;
    this.charging = false;
    ball.owner = null;
    ball.vx *= 0.22;
    ball.vy *= 0.22;
    ball.vz = 0;
    ball.z = 0;
    for (const p of this.players) p.celebrating = p.team === team && p.role !== 'GK';
    this.fx.goalCelebration(goalX);
    this.audio.crowdGoal();
    this.audio.whistle(false);
    this.say(`GOAL! ${scorer.name} scores for ${TEAMS[team].name} in the ${minute}th minute!`, 4);
  }

  checkPickup() {
    const ball = this.ball;
    const speed = Math.hypot(ball.vx, ball.vy);
    let candidate = null;
    let candidateD = Infinity;
    for (const p of this.players) {
      if (p.stumble > 0.18) continue;
      if (ball.pickupDelay > 0 && p === ball.noPickup) continue;
      const reach = p.role === 'GK' ? 35 : ball.intended === p ? 22 : 17;
      const maxZ = p.role === 'GK' ? 46 : 28;
      if (ball.z > maxZ) continue;
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < reach && d < candidateD) {
        candidate = p;
        candidateD = d;
      }
    }
    if (!candidate) return;
    const p = candidate;

    if (p.role === 'GK' && ball.shotBy && ball.shotBy.team !== p.team && speed > 300) {
      const catchChance = clamp(1.5 - speed / 720 - candidateD / 110, 0.2, 0.93);
      p.diveTimer = 0.55;
      p.vx += clamp(ball.x - p.x, -1, 1) * 130;
      p.vy += clamp(ball.y - p.y, -1, 1) * 190;
      if (Math.random() < catchChance) {
        this.gainPossession(p, true);
        this.say(`Held by ${p.name}! The keeper reads it all the way.`, 2.6);
        this.audio.saveCheer();
      } else {
        const away = p.y < PITCH.cy ? -1 : 1;
        ball.vx = this.attackDir(p.team) * (150 + Math.random() * 130);
        ball.vy = away * (190 + Math.random() * 150);
        ball.vz = 70;
        ball.lastTouch = p.team;
        ball.lastPlayer = p;
        ball.shotBy = null;
        ball.intended = null;
        ball.noPickup = p;
        ball.pickupDelay = 0.45;
        this.say(`Parried away by ${p.name}! What a stop.`, 2.8);
        this.audio.saveCheer();
        this.fx.grassKick(ball.x, ball.y + 8, Math.atan2(ball.vy, ball.vx), 8);
      }
      return;
    }

    if (speed > 620 && p.role !== 'GK') {
      if (candidateD < 12) {
        const angle = Math.atan2(ball.vy, ball.vx) + Math.PI + (Math.random() - 0.5) * 1.2;
        ball.vx = Math.cos(angle) * speed * 0.34;
        ball.vy = Math.sin(angle) * speed * 0.34;
        ball.lastTouch = p.team;
        ball.lastPlayer = p;
        ball.shotBy = null;
        this.say(`Blocked by ${p.name}!`, 1.8);
      }
      return;
    }

    const wasIntendedForOther = ball.intended && ball.intended.team !== p.team;
    const wasShot = Boolean(ball.shotBy && ball.shotBy.team !== p.team);
    this.gainPossession(p, p.role === 'GK');
    if (wasIntendedForOther) {
      this.say(`Cut out by ${p.name} — ${TEAMS[p.team].short} turn it over.`, 2.2);
    } else if (wasShot && p.role === 'GK') {
      this.say(`${p.name} gathers it safely.`, 2.2);
    }
  }

  gainPossession(p, keeperHold = false) {
    const ball = this.ball;
    ball.owner = p;
    ball.intended = null;
    ball.shotBy = null;
    ball.lastTouch = p.team;
    ball.lastPlayer = p;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.z = 0;
    ball.trail = [];
    p.actionTimer = Math.max(p.actionTimer, 0.18);
    if (p.role === 'GK') p.holdTimer = keeperHold ? 0.9 : 0.55;
    if (!this.demo) {
      this.activePlayer = p.team === 0 && p.role !== 'GK'
        ? p
        : this.nearestOutfield(0, ball.x, ball.y);
    }
  }

  snapshot() {
    const speed = Math.hypot(this.ball.vx, this.ball.vy);
    return {
      phase: this.phase,
      demo: this.demo,
      paused: this.paused,
      score: [...this.score],
      half: this.half,
      clock: this.clockText,
      clockMinutes: Math.round(this.clockMinutes * 10) / 10,
      speed: this.speed,
      length: this.lengthLabel,
      ball: {
        x: Math.round(this.ball.x),
        y: Math.round(this.ball.y),
        z: Math.round(this.ball.z),
        speed: Math.round(speed),
        vx: Math.round(this.ball.vx),
        vy: Math.round(this.ball.vy),
      },
      ownerTeam: this.ball.owner ? this.ball.owner.team : -1,
      ownerName: this.ball.owner ? this.ball.owner.name : '',
      activeName: this.activePlayer ? this.activePlayer.name : '',
      charging: this.charging,
      chargePower: Math.round(this.chargePower * 100) / 100,
      lastScorer: this.lastScorer ? this.lastScorer.name : '',
      shotByName: this.ball.shotBy ? this.ball.shotBy.name : '',
      commentary: this.commentary,
    };
  }
}
