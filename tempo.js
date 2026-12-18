'use strict';

function inRange(value, min, max, fallback) {
  return Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}

class TapTempo {
  stamps = [];

  tap(ms) {
    const gap = ms - this.stamps.at(-1);
    if (gap < 150) return;
    if (gap > 3100) this.reset();
    this.stamps.push(ms);
    if (this.stamps.length > 6) this.stamps.shift();
    if (this.stamps.length < 2) return;
    const bpm = 60000 * (this.stamps.length - 1) / (ms - this.stamps[0]);
    return Math.max(20, Math.min(300, Math.round(bpm)));
  }

  reset() { this.stamps = []; }
}

// Times are in seconds on the audio clock. The next deadline is anchored
// to the previous beat, independent of the interval that fills the queue.
class BeatClock {
  constructor(bpm, beats, now) {
    this.period = 60 / bpm;
    this.beats = beats;
    this.index = 0;
    this.next = now;
  }

  setTempo(bpm, now) {
    const remaining = Math.max(0, (this.next - now) / this.period);
    this.period = 60 / bpm;
    this.next = now + remaining * this.period;
  }

  take(now) {
    if (this.next > now + 0.09) return;
    if (this.next < now - 0.035) {
      const missed = Math.ceil((now - 0.035 - this.next) / this.period);
      this.index = (this.index + missed) % this.beats;
      this.next += missed * this.period;
      if (this.next > now + 0.09) return;
    }
    const event = { time:this.next, index:this.index };
    this.next += this.period;
    this.index = (this.index + 1) % this.beats;
    return event;
  }
}

function clickSound(context, time, accent) {
  const tone = context.createOscillator();
  const level = context.createGain();
  const start = Math.max(context.currentTime, time);
  tone.frequency.value = accent ? 1480 : 990;
  level.gain.setValueAtTime(0, start);
  level.gain.linearRampToValueAtTime(accent ? 0.52 : 0.38, start + 0.002);
  level.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
  tone.connect(level).connect(context.destination);
  tone.start(start);
  tone.stop(start + 0.06);
  return tone;
}

if (typeof module !== 'undefined') module.exports = { TapTempo, BeatClock, clickSound, inRange };
