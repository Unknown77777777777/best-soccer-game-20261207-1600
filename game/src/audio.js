export class StadiumAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambienceGain = null;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(this.ctx.destination);
    this.startAmbience();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.8;
    return this.muted;
  }

  noiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, Math.floor(rate * seconds), rate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last * 1.6;
    }
    return buffer;
  }

  startAmbience() {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer(3);
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.035;
    source.connect(filter).connect(this.ambienceGain).connect(this.master);
    source.start();
  }

  tone(freqA, freqB, seconds, type, volume, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noiseBurst(seconds, filterFreq, volume, type = 'bandpass') {
    if (!this.ctx) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer(seconds);
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    const t0 = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + Math.min(0.18, seconds * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
  }

  whistle(long = false) {
    if (!this.ctx) return;
    const bursts = long ? [0, 0.22, 0.46] : [0];
    for (const delay of bursts) {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      lfo.frequency.value = 42;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain).connect(osc.frequency);
      const dur = long && delay > 0.4 ? 0.5 : 0.16;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.055, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(this.master);
      osc.start(t0);
      lfo.start(t0);
      osc.stop(t0 + dur + 0.02);
      lfo.stop(t0 + dur + 0.02);
    }
  }

  kick(power = 0.5) {
    this.tone(150 + power * 60, 48, 0.14, 'sine', 0.16 + power * 0.2);
    this.noiseBurst(0.06, 900, 0.05 + power * 0.06);
  }

  postPing() {
    this.tone(1560, 1490, 0.55, 'triangle', 0.14);
    this.tone(2340, 2260, 0.34, 'sine', 0.07);
  }

  tackle() {
    this.noiseBurst(0.16, 420, 0.12, 'lowpass');
    this.tone(110, 55, 0.16, 'sine', 0.1);
  }

  crowdGoal() {
    this.noiseBurst(2.4, 950, 0.34);
    this.noiseBurst(1.8, 1500, 0.18);
    if (this.ambienceGain && this.ctx) {
      const t0 = this.ctx.currentTime;
      this.ambienceGain.gain.cancelScheduledValues(t0);
      this.ambienceGain.gain.setValueAtTime(0.12, t0);
      this.ambienceGain.gain.exponentialRampToValueAtTime(0.035, t0 + 3);
    }
  }

  crowdOoh() {
    this.noiseBurst(0.9, 700, 0.13);
    this.tone(420, 260, 0.55, 'sine', 0.035);
  }

  saveCheer() {
    this.noiseBurst(0.8, 1100, 0.16);
  }
}
