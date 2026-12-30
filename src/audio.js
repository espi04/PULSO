import { eventsInWindow, positionAt } from './timeline.js';
import { BackingTrack } from './backing.js';
export class DrumAudio {
  constructor() { this.context = null; this.voices = new Set(); this.volume = .65; this.backing=new BackingTrack(this); }
  prepare() {
    if (!this.context) {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) throw Error('Este navegador no permite audio. Abre Pulso en Safari actualizado.');
      this.context = new Audio({ latencyHint: 'interactive' });
      this.master = this.context.createGain(); this.master.gain.value = this.volume;
      const limiter = this.context.createDynamicsCompressor();
      this.backingOutput=limiter;
      limiter.threshold.value = -10; limiter.ratio.value = 12;
      this.master.connect(limiter); limiter.connect(this.context.destination);
      this.noise = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
  }
  async unlock() {
    this.prepare();
    await this.context.resume();
    if (this.context.state !== 'running') throw Error('Toca Reproducir para activar el sonido.');
  }
  setVolume(value) { this.volume = value; if (this.master) this.master.gain.setTargetAtTime(value, this.context.currentTime, .02); }
  hit(instrument, at, velocity = 100, note = 0) {
    if (!this.context || this.context.state !== 'running') return;
    const ctx = this.context, level = Math.max(.05, velocity / 127);
    const gain = ctx.createGain(); gain.connect(this.master);
    let source, filter, duration;
    if (instrument === 'kick' || instrument.startsWith('tom') || instrument === 'floor' || instrument === 'click') {
      source = ctx.createOscillator();
      const freq = { kick: 135, tom1: 245, tom2: 180, floor: 125, click: 1100 }[instrument];
      duration = instrument === 'click' ? .045 : .30;
      source.frequency.setValueAtTime(freq, at);
      source.frequency.exponentialRampToValueAtTime(instrument === 'click' ? 850 : freq * .35, at + duration);
      source.connect(gain); gain.gain.setValueAtTime(level * .7, at);
    } else {
      source = ctx.createBufferSource(); source.buffer = this.noise;
      filter = ctx.createBiquadFilter(); filter.type = instrument === 'snare' ? 'bandpass' : 'highpass';
      filter.frequency.value = instrument === 'snare' ? 1700 : 6500;
      filter.Q.value = .6;
      duration = { snare: .16, hihat: note === 46 ? .32 : .055, crash: .65, ride: .28 }[instrument] || .12;
      source.connect(filter); filter.connect(gain); gain.gain.setValueAtTime(level * (instrument === 'snare' ? .6 : .24), at);
    }
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    this.voices.add(source);
    source.onended = () => { this.voices.delete(source); source.disconnect(); filter?.disconnect(); gain.disconnect(); };
    source.start(at); source.stop(at + duration + .01);
  }
  cancel() { this.backing.cancel(); for (const voice of this.voices) { try { voice.stop(); } catch { /* already stopped */ } } this.voices.clear(); }
}
export class Transport {
  constructor(audio, onEnd = () => {}, onAdvance = () => {}) {
    this.audio = audio; this.onEnd = onEnd; this.onAdvance=onAdvance; this.session = null; this.timer = null;
    this.offset = 0; this.enabled = new Set(); this.events = []; this.revision = 0;
  }
  async play({ events, start, end, rate, loop, countIn, beatSeconds, enabled }) {
    const revision = ++this.revision;
    await this.audio.unlock();
    if (revision !== this.revision) return false;
    this.events = events; this.enabled = new Set(enabled);
    const now = this.audio.context.currentTime;
    const countLength = countIn ? 4 * beatSeconds / rate : 0;
    this.session = { start, end, rate, loop, offset: Math.min(this.offset, end - start - 1e-6), anchor: now + .08 + countLength };
    this.scheduledThrough = now; this.countClicks = [];
    if (countIn) for (let i = 0; i < 4; i++) this.countClicks.push({ at: now + .08 + i * beatSeconds / rate, number: 4 - i });
    this.audio.backing?.begin();
    this.tick(); this.timer = setInterval(() => this.tick(), 25);
    return true;
  }
  tick() {
    if (!this.session || this.audio.context.state !== 'running') return;
    const now = this.audio.context.currentTime, from = Math.max(now, this.scheduledThrough), to = now + .12;
    this.onAdvance(now,this.session);
    this.audio.backing?.schedule(this.session,now,to);
    for (const click of this.countClicks) if (click.at >= from && click.at < to) this.audio.hit('click', click.at, 75);
    for (const e of eventsInWindow(this.events, this.session, from, to)) {
      if (this.enabled.has(e.instrument)) this.audio.hit(e.instrument, e.at, e.velocity, e.note);
    }
    this.scheduledThrough = Math.max(to, this.scheduledThrough);
    if (positionAt(now, this.session).ended) { this.stop(); this.onEnd(); }
  }
  pause() {
    this.revision++;
    if (this.session) this.offset = positionAt(this.audio.context.currentTime, this.session).position - this.session.start;
    clearInterval(this.timer); this.timer = null; this.session = null; this.audio.cancel();
  }
  stop() { this.pause(); this.offset = 0; }
  upcoming(seconds) {
    if (!this.session) return [];
    const now = this.audio.context.currentTime;
    return eventsInWindow(this.events, this.session, now - .13, now + seconds).filter(e => this.enabled.has(e.instrument));
  }
  get state() { return this.session ? positionAt(this.audio.context.currentTime, this.session) : null; }
}
