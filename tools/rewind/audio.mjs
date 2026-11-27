const RATE = 44100;

export function composeSoundtrack(seconds) {
  const length = Math.ceil(seconds * RATE);
  const out = new Float32Array(length);
  let seed = 2027;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 2147483648) - 1;
  const hz = (semitone) => 261.63 * 2 ** (semitone / 12);

  const add = (start, duration, fn) => {
    const from = Math.max(0, Math.floor(start * RATE));
    const to = Math.min(length, Math.floor((start + duration) * RATE));
    for (let i = from; i < to; i++) out[i] += fn((i - from) / RATE, duration);
  };

  const kick = (time, gain = .9) => add(time, .3, (t) => Math.sin(2 * Math.PI * (48 * t + 34 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 13) * gain);
  const snare = (time, gain = .32) => add(time, .18, (t) => (rand() * .8 + Math.sin(2 * Math.PI * 190 * t) * .4) * Math.exp(-t * 26) * gain);
  const hat = (time, gain = .1) => add(time, .05, (t) => rand() * Math.exp(-t * 90) * gain);
  const pluck = (time, semitone, gain = .22, decay = 6) => {
    const f = hz(semitone);
    add(time, 1.1, (t) => (Math.sin(2 * Math.PI * f * t) + .45 * Math.sin(4 * Math.PI * f * t) + .2 * Math.sin(6 * Math.PI * f * t)) * Math.exp(-t * decay) * Math.min(1, t * 400) * gain);
  };
  const bass = (time, semitone, duration, gain = .26) => {
    const f = hz(semitone - 24);
    add(time, duration, (t, d) => Math.tanh(Math.sin(2 * Math.PI * f * t) * 2.2) * Math.min(1, t * 80) * Math.min(1, (d - t) * 30) * gain);
  };
  const impact = (time, gain = .9) => {
    add(time, .7, (t) => Math.sin(2 * Math.PI * (38 * t + 60 * (1 - Math.exp(-t * 9)) / 9 * 9)) * Math.exp(-t * 6) * gain);
    add(time, .25, (t) => rand() * Math.exp(-t * 22) * gain * .5);
  };
  const ding = (time, semitone, gain = .25) => {
    const f = hz(semitone);
    add(time, 1.4, (t) => (Math.sin(2 * Math.PI * f * t) + .5 * Math.sin(2 * Math.PI * f * 2.76 * t)) * Math.exp(-t * 4.5) * gain);
  };
  const noiseSweep = (time, duration, gain, rising) => {
    let low = 0;
    add(time, duration, (t, d) => {
      const k = rising ? t / d : 1 - t / d;
      low += (rand() - low) * (.02 + k * .5);
      return low * k * k * gain;
    });
  };
  const firecracker = (time) => {
    add(time, .5, (t) => Math.sin(2 * Math.PI * 70 * t) * Math.exp(-t * 10) * .5);
    for (let i = 0; i < 22; i++) {
      const offset = .05 + Math.abs(rand()) * .9;
      add(time + offset, .03, (t) => rand() * Math.exp(-t * 160) * .22);
    }
  };
  const pad = (time, duration, semitones, gain = .06) => {
    semitones.forEach((semitone, index) => {
      const f = hz(semitone);
      add(time, duration, (t, d) => (Math.sin(2 * Math.PI * f * t) + .5 * Math.sin(2 * Math.PI * f * 1.003 * t + index)) * Math.min(1, t / 1.2) * Math.min(1, (d - t) / 1.5) * gain);
    });
  };

  add(0, 3, (t) => rand() * .012 + Math.sin(2 * Math.PI * 55 * t) * .05 * Math.min(1, t));
  impact(1.85, .7);
  impact(2.05, .8);
  snare(2.4, .4);
  noiseSweep(2.3, .7, .5, true);

  const BEAT = .5;
  const roots = [0, 0, -3, -3, 5, 5, 7, 7];
  const motif = [
    [12, 9, 7, 9, 12, 14, 12, null],
    [16, 14, 12, 9, 12, null, 9, 7],
    [9, 12, 14, 12, 16, 14, 12, null],
    [19, 16, 14, 12, 14, 12, 9, null],
    [17, 14, 12, 14, 17, 19, 17, null],
    [21, 19, 17, 14, 17, null, 14, 12],
    [14, 16, 19, 16, 21, 19, 16, null],
    [19, 21, 19, 16, 14, 12, 14, 16]
  ];
  for (let beat = 0; beat < 58; beat++) {
    const time = 3 + beat * BEAT;
    const bar = Math.floor(beat / 4);
    const build = bar < 2 ? .7 : 1;
    kick(time, .85);
    if (beat % 4 === 1 || beat % 4 === 3) snare(time, .3 * build);
    hat(time + BEAT / 2, .12);
    if (bar >= 2) hat(time + BEAT / 4, .05), hat(time + BEAT * .75, .05);
    const root = roots[bar % roots.length];
    bass(time, root, BEAT * .45);
    bass(time + BEAT / 2, root + (beat % 2 ? 7 : 12), BEAT * .3, .18);
    const phrase = motif[bar % motif.length];
    for (let step = 0; step < 2; step++) {
      const note = phrase[(beat % 4) * 2 + step];
      if (note !== null) pluck(time + step * BEAT / 2, note, .2 * build);
    }
  }

  impact(5, .8);
  [4.2, 4.35, 4.5].forEach((time) => snare(time, .35));
  ding(13.6, 24, .16);
  ding(14.2, 28, .16);
  impact(18.2, 1);
  ding(22.95, 31, .3);
  ding(23.1, 36, .25);
  impact(29.9, .7);

  for (let i = 0; i < 8; i++) {
    const time = 32.1 + i * .32;
    add(time, .3, (t) => Math.sign(Math.sin(2 * Math.PI * (880 - i * 90 - t * 900) * t)) * Math.exp(-t * 9) * .12);
    add(time, .12, (t) => rand() * Math.exp(-t * 30) * .25);
  }
  add(32, 2.7, (t, d) => Math.sin(2 * Math.PI * (700 * t - 115 * t * t) + Math.sin(2 * Math.PI * 17 * t) * 3) * .07 * Math.min(1, (d - t) * 4));
  noiseSweep(34.2, .8, .7, true);

  add(35, 6, (t) => (Math.sin(2 * Math.PI * 98 * t) + .5 * Math.sin(2 * Math.PI * 98 * 2.4 * t) + .25 * Math.sin(2 * Math.PI * 98 * 5.1 * t)) * Math.exp(-t * 1.1) * .5);
  pad(35, 8.4, [0, 7, 12, 16, 26], .05);
  [12, 16, 19, 24, 21, 19, 16, 19, 24, 28, 24, 31].forEach((note, index) => pluck(36 + index * .5, note, .16, 3.5));
  [3.0, 3.7, 4.3, 5.0, 5.6, 6.2, 6.8].forEach((offset) => firecracker(35 + offset));

  const fadeFrom = (seconds - 1.4) * RATE;
  const pcm = new Int16Array(length);
  for (let i = 0; i < length; i++) {
    const fade = i > fadeFrom ? Math.max(0, 1 - (i - fadeFrom) / (1.4 * RATE)) : 1;
    pcm[i] = Math.round(Math.tanh(out[i] * 1.15) * fade * 30000);
  }

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.byteLength, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.byteLength, 40);
  return Buffer.concat([header, Buffer.from(pcm.buffer)]);
}
