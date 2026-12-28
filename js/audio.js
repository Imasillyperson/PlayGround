'use strict';

/* ============================================================
   Sound — fully synthesized score & combat SFX (Web Audio)
   ============================================================ */
const Sound = (() => {
  let ac = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let noiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem('mk-vault-muted') === '1'; } catch (e) { /* ignore */ }

  let musicTimer = null;
  let droneNodes = [];
  let stepIdx = 0;
  let nextStepTime = 0;
  let intensity = 0;
  let barCount = 0;
  const BPM = 100;
  const STEP = 60 / BPM / 4;

  function init() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.86;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.2;
      master.connect(comp);
      comp.connect(ac.destination);
      musicBus = ac.createGain();
      musicBus.gain.value = 0.58;
      musicBus.connect(master);
      sfxBus = ac.createGain();
      sfxBus.gain.value = 0.8;
      sfxBus.connect(master);

      const len = Math.floor(ac.sampleRate * 1.6);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch (e) {
      ac = null;
    }
    return ac;
  }

  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem('mk-vault-muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
    if (master && ac) master.gain.setTargetAtTime(muted ? 0 : 0.86, ac.currentTime, 0.03);
    document.body.classList.toggle('muted', muted);
  }
  function toggleMute() {
    init();
    setMuted(!muted);
    if (!muted) play('ui');
    return muted;
  }

  /* ---------- low level synths ---------- */
  function tone(o) {
    if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, o.f0), t0);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + o.dur);
    const vol = Math.max(0.0002, o.vol || 0.2);
    const a = o.attack == null ? 0.006 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + a);
    if (o.hold) g.gain.setValueAtTime(vol, t0 + a + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    let last = osc;
    if (o.lp) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(o.lp, t0);
      if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, t0 + o.dur);
      last.connect(f);
      f.connect(g);
    } else {
      last.connect(g);
    }
    g.connect(o.bus || sfxBus);
    osc.start(t0);
    osc.stop(t0 + o.dur + 0.05);
  }

  function noise(o) {
    if (!ac || !noiseBuf) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    if (o.rate) src.playbackRate.value = o.rate;
    const f = ac.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(Math.max(30, o.f0 || 1000), t0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1), t0 + o.dur);
    f.Q.value = o.q == null ? 1 : o.q;
    const g = ac.createGain();
    const vol = Math.max(0.0002, o.vol || 0.25);
    const a = o.attack == null ? 0.004 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + a);
    if (o.hold) g.gain.setValueAtTime(vol, t0 + a + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(t0, Math.random() * 1.2);
    src.stop(t0 + o.dur + 0.06);
  }

  function metalRing(base, vol, delay, dur) {
    [1, 1.51, 2.02, 2.74].forEach((m, i) => {
      tone({ f0: base * m, f1: base * m * 0.985, dur: (dur || 0.5) * (1 - i * 0.12), type: 'sine', vol: vol / (i + 1.4), delay: (delay || 0) + i * 0.004 });
    });
  }

  /* ---------- music ---------- */
  function startDrone() {
    if (!ac || droneNodes.length) return;
    const g = ac.createGain();
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.15, ac.currentTime + 2.2);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 220;
    lp.Q.value = 2;
    const lfo = ac.createOscillator();
    const lfoG = ac.createGain();
    lfo.frequency.value = 0.07;
    lfoG.gain.value = 90;
    lfo.connect(lfoG); lfoG.connect(lp.frequency);
    lfo.start();
    const freqs = [36.71, 73.42, 110.0, 146.83];
    const types = ['sine', 'sawtooth', 'triangle', 'sawtooth'];
    const gains = [0.55, 0.4, 0.28, 0.12];
    freqs.forEach((f, i) => {
      const osc = ac.createOscillator();
      osc.type = types[i];
      osc.frequency.value = f;
      osc.detune.value = i % 2 ? 6 : -5;
      const og = ac.createGain();
      og.gain.value = gains[i];
      osc.connect(og); og.connect(lp);
      osc.start();
      droneNodes.push(osc);
    });
    lp.connect(g); g.connect(musicBus);
    droneNodes.push(lfo, lp, g);
  }

  function drum(low, vol, time) {
    if (!ac) return;
    const t0 = time != null ? time : ac.currentTime;
    // membrane
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(low ? 118 : 168, t0);
    osc.frequency.exponentialRampToValueAtTime(low ? 39 : 62, t0 + (low ? 0.3 : 0.16));
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (low ? 0.4 : 0.22));
    osc.connect(g); g.connect(musicBus);
    osc.start(t0); osc.stop(t0 + 0.45);
    // skin / noise
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = low ? 190 : 520; f.Q.value = 0.8;
    const ng = ac.createGain();
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.exponentialRampToValueAtTime(vol * 0.55, t0 + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    src.connect(f); f.connect(ng); ng.connect(musicBus);
    src.start(t0, Math.random()); src.stop(t0 + 0.16);
  }

  function hat(vol, time) {
    if (!ac) return;
    const t0 = time != null ? time : ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 6500;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
    src.connect(f); f.connect(g); g.connect(musicBus);
    src.start(t0, Math.random()); src.stop(t0 + 0.07);
  }

  function pluck(freq, time, vol, dur, bus, type) {
    if (!ac) return;
    const t0 = time != null ? time : ac.currentTime;
    const osc = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    osc.type = type || 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    osc2.frequency.setValueAtTime(freq * 1.003, t0);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(freq * 6, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(160, freq * 1.4), t0 + (dur || 0.5));
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.5));
    osc.connect(f); osc2.connect(f); f.connect(g); g.connect(bus || musicBus);
    osc.start(t0); osc2.start(t0);
    osc.stop(t0 + (dur || 0.5) + 0.05); osc2.stop(t0 + (dur || 0.5) + 0.05);
  }

  function choir(freq, time, vol, dur) {
    if (!ac) return;
    const t0 = time != null ? time : ac.currentTime;
    const g = ac.createGain();
    const f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.5);
    g.gain.setValueAtTime(vol, t0 + Math.max(0.55, dur - 0.7));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    [0, -7, 5, 1200].forEach((cents, i) => {
      const o = ac.createOscillator();
      o.type = i === 3 ? 'triangle' : 'sawtooth';
      o.frequency.value = freq * (i === 3 ? 2 : 1);
      o.detune.value = cents;
      const og = ac.createGain();
      og.gain.value = i === 3 ? 0.22 : 0.34;
      o.connect(og); og.connect(f);
      o.start(t0); o.stop(t0 + dur + 0.1);
    });
    f.connect(g); g.connect(musicBus);
  }

  function scheduleStep(step, time) {
    const s = step % 16;
    const level = intensity;
    if (level <= 0) {
      // brooding menu pulse
      if (s === 0) drum(true, 0.34, time);
      if (s === 10) drum(false, 0.15, time);
      if (s === 0 && barCount % 2 === 0) metalRing(110, 0.06, 0.6, 1.2 + time - ac.currentTime);
      return;
    }
    const heavy = [
      [0, true, 0.52], [3, false, 0.3], [6, true, 0.4], [8, true, 0.5], [10, false, 0.28], [11, true, 0.34], [14, true, 0.42],
    ];
    const boss = [
      [0, true, 0.6], [1, false, 0.26], [3, true, 0.38], [4, false, 0.34], [6, true, 0.5], [7, false, 0.28],
      [8, true, 0.6], [10, false, 0.3], [11, true, 0.4], [12, false, 0.36], [14, true, 0.5], [15, true, 0.3],
    ];
    const pat = level >= 2 ? boss : heavy;
    for (const [st, low, vol] of pat) {
      if (st === s) drum(low, vol, time);
    }
    if (s === 4 || s === 12) {
      if (level >= 2) drum(false, 0.5, time);
    }
    if (level >= 2 && (s % 2 === 0)) hat(s % 4 === 0 ? 0.13 : 0.075, time);
    if (level === 1 && s % 4 === 2) hat(0.045, time);

    // sparse ominous motif at bar boundaries (every 2 bars)
    if (s === 0) {
      barCount++;
      if (barCount % 2 === 0) {
        const motifs = [
          [146.83, 174.61, 138.59, 146.83],
          [146.83, 196.0, 174.61, 130.81],
          [220.0, 174.61, 146.83, 164.81],
          [146.83, 155.56, 138.59, 110.0],
        ];
        const phrase = motifs[(barCount / 2 - 1 + 4) % 4];
        phrase.forEach((f, i) => pluck(f, time + i * STEP * 2, 0.11, 0.55, musicBus, 'sawtooth'));
      }
      if (barCount % 4 === 0) {
        choir(level >= 2 ? 73.42 : 110.0, time, 0.075, STEP * 16 * 1.6);
      }
      if (barCount % 8 === 5) {
        // distant bell
        metalRing(196, 0.07, 0, 1.8);
      }
    }
  }

  function tick() {
    if (!ac || !musicTimer) return;
    while (nextStepTime < ac.currentTime + 0.22) {
      scheduleStep(stepIdx, nextStepTime);
      stepIdx++;
      nextStepTime += STEP;
    }
  }

  function startMusic(level) {
    if (!init()) return;
    intensity = level == null ? 0 : level;
    if (musicTimer) { tick(); return; }
    startDrone();
    stepIdx = 0;
    barCount = 0;
    nextStepTime = ac.currentTime + 0.12;
    musicTimer = setInterval(tick, 70);
    tick();
  }
  function setIntensity(level) {
    intensity = level;
    if (ac && musicBus) {
      musicBus.gain.setTargetAtTime(level >= 2 ? 0.68 : 0.58, ac.currentTime, 0.3);
    }
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    intensity = 0;
  }

  /* ---------- sound effects ---------- */
  const sfx = {
    ui() {
      tone({ f0: 480, f1: 300, dur: 0.07, type: 'triangle', vol: 0.16 });
      tone({ f0: 960, f1: 720, dur: 0.05, type: 'sine', vol: 0.06, delay: 0.02 });
    },
    select() {
      tone({ f0: 392, f1: 587, dur: 0.14, type: 'triangle', vol: 0.18 });
      metalRing(784, 0.07, 0.04, 0.4);
    },
    deny() {
      tone({ f0: 150, f1: 110, dur: 0.13, type: 'square', vol: 0.1 });
      tone({ f0: 120, f1: 90, dur: 0.14, type: 'square', vol: 0.09, delay: 0.1 });
    },
    slash1() {
      noise({ dur: 0.15, vol: 0.34, filter: 'bandpass', f0: 1500, f1: 3800, q: 1.4 });
      tone({ f0: 2400, f1: 900, dur: 0.07, type: 'sine', vol: 0.07 });
    },
    slash2() {
      noise({ dur: 0.16, vol: 0.34, filter: 'bandpass', f0: 1100, f1: 4400, q: 1.6 });
      tone({ f0: 1800, f1: 700, dur: 0.08, type: 'sine', vol: 0.07 });
    },
    slash3() {
      noise({ dur: 0.24, vol: 0.44, filter: 'bandpass', f0: 700, f1: 5200, q: 1.2 });
      tone({ f0: 1300, f1: 420, dur: 0.18, type: 'sawtooth', vol: 0.1 });
      metalRing(1150, 0.06, 0.02, 0.28);
    },
    heavy() {
      noise({ dur: 0.34, vol: 0.48, filter: 'bandpass', f0: 380, f1: 2600, q: 1 });
      tone({ f0: 170, f1: 48, dur: 0.26, type: 'triangle', vol: 0.28 });
    },
    hit1() {
      noise({ dur: 0.12, vol: 0.55, filter: 'lowpass', f0: 2400, f1: 280, q: 0.7 });
      tone({ f0: 165, f1: 55, dur: 0.14, type: 'sine', vol: 0.42 });
    },
    hit2() {
      noise({ dur: 0.1, vol: 0.52, filter: 'bandpass', f0: 1600, f1: 240, q: 0.8 });
      tone({ f0: 195, f1: 62, dur: 0.12, type: 'triangle', vol: 0.36 });
    },
    hit3() {
      noise({ dur: 0.22, vol: 0.62, filter: 'lowpass', f0: 2800, f1: 160, q: 0.7 });
      tone({ f0: 130, f1: 38, dur: 0.28, type: 'sine', vol: 0.55 });
      noise({ dur: 0.08, vol: 0.3, filter: 'highpass', f0: 2400 });
    },
    enemyHurt() {
      tone({ f0: 170, f1: 80, dur: 0.13, type: 'sawtooth', vol: 0.12, lp: 700 });
    },
    enemyDie() {
      tone({ f0: 150, f1: 38, dur: 0.46, type: 'sawtooth', vol: 0.18, lp: 650 });
      noise({ dur: 0.3, vol: 0.25, filter: 'lowpass', f0: 900, f1: 140 });
    },
    playerHurt() {
      tone({ f0: 220, f1: 68, dur: 0.24, type: 'sawtooth', vol: 0.25, lp: 800 });
      noise({ dur: 0.18, vol: 0.35, filter: 'lowpass', f0: 1600, f1: 180 });
    },
    dash() {
      noise({ dur: 0.22, vol: 0.28, filter: 'bandpass', f0: 420, f1: 2900, q: 1.5 });
      tone({ f0: 300, f1: 760, dur: 0.14, type: 'sine', vol: 0.06 });
    },
    fireCast() {
      noise({ dur: 0.34, vol: 0.36, filter: 'bandpass', f0: 320, f1: 1900, q: 0.9 });
      tone({ f0: 90, f1: 280, dur: 0.26, type: 'sawtooth', vol: 0.16, lp: 900 });
    },
    spearHit() {
      noise({ dur: 0.28, vol: 0.55, filter: 'lowpass', f0: 2600, f1: 200, q: 0.8 });
      tone({ f0: 190, f1: 44, dur: 0.28, type: 'sawtooth', vol: 0.32, lp: 700 });
      noise({ dur: 0.5, vol: 0.22, filter: 'bandpass', f0: 900, f1: 300, q: 0.7, delay: 0.04 });
    },
    iceCast() {
      tone({ f0: 1500, f1: 380, dur: 0.3, type: 'sine', vol: 0.18 });
      noise({ dur: 0.24, vol: 0.22, filter: 'highpass', f0: 3600 });
      metalRing(1568, 0.08, 0.03, 0.42);
    },
    freeze() {
      metalRing(1976, 0.11, 0, 0.55);
      noise({ dur: 0.3, vol: 0.18, filter: 'highpass', f0: 4200 });
    },
    shatter() {
      noise({ dur: 0.38, vol: 0.55, filter: 'highpass', f0: 3200 });
      tone({ f0: 130, f1: 42, dur: 0.26, type: 'sine', vol: 0.42 });
      metalRing(2637, 0.08, 0.01, 0.35);
      metalRing(3136, 0.06, 0.05, 0.3);
    },
    fanThrow() {
      noise({ dur: 0.22, vol: 0.32, filter: 'bandpass', f0: 2600, f1: 1100, q: 2 });
      metalRing(1320, 0.06, 0.02, 0.25);
    },
    fanHit() {
      noise({ dur: 0.12, vol: 0.32, filter: 'highpass', f0: 2400 });
      metalRing(1760, 0.07, 0, 0.26);
      tone({ f0: 150, f1: 60, dur: 0.11, type: 'sine', vol: 0.28 });
    },
    cast() {
      tone({ f0: 210, f1: 480, dur: 0.32, type: 'sawtooth', vol: 0.15, lp: 1300 });
      noise({ dur: 0.3, vol: 0.14, filter: 'bandpass', f0: 500, f1: 1500, q: 1.4 });
    },
    orbHit() {
      noise({ dur: 0.16, vol: 0.32, filter: 'lowpass', f0: 1400, f1: 220 });
      tone({ f0: 240, f1: 80, dur: 0.18, type: 'triangle', vol: 0.22 });
    },
    portal() {
      noise({ dur: 0.46, vol: 0.16, filter: 'lowpass', f0: 160, f1: 540, q: 2 });
      tone({ f0: 60, f1: 100, dur: 0.4, type: 'sine', vol: 0.18 });
    },
    slam() {
      tone({ f0: 96, f1: 28, dur: 0.55, type: 'sine', vol: 0.62 });
      noise({ dur: 0.5, vol: 0.55, filter: 'lowpass', f0: 1300, f1: 90, q: 0.7 });
      noise({ dur: 0.2, vol: 0.25, filter: 'bandpass', f0: 2000, f1: 500 });
    },
    gore() {
      noise({ dur: 0.2, vol: 0.46, filter: 'bandpass', f0: 900, f1: 240, q: 1.1 });
      tone({ f0: 140, f1: 48, dur: 0.2, type: 'sawtooth', vol: 0.22, lp: 600 });
    },
    finishStinger() {
      noise({ dur: 0.7, vol: 0.3, filter: 'bandpass', f0: 180, f1: 2400, q: 1.4 });
      tone({ f0: 73.42, f1: 73.42, dur: 1.6, type: 'sawtooth', vol: 0.24, lp: 600, attack: 0.08 });
      tone({ f0: 110, f1: 110, dur: 1.5, type: 'sawtooth', vol: 0.16, lp: 700, attack: 0.1, delay: 0.03 });
      tone({ f0: 146.83, f1: 110, dur: 1.2, type: 'triangle', vol: 0.16, attack: 0.1, delay: 0.05 });
    },
    fatality() {
      tone({ f0: 110, f1: 26, dur: 1.1, type: 'sine', vol: 0.78 });
      noise({ dur: 0.9, vol: 0.62, filter: 'lowpass', f0: 3600, f1: 110, q: 0.6 });
      noise({ dur: 0.35, vol: 0.42, filter: 'bandpass', f0: 1100, f1: 260, q: 1 });
      metalRing(98, 0.2, 0.02, 2.2);
      choir(73.42, ac ? ac.currentTime + 0.05 : 0, 0.12, 1.7);
      tone({ f0: 58, f1: 55, dur: 1.8, type: 'sawtooth', vol: 0.2, lp: 400, attack: 0.04, delay: 0.04 });
    },
    fireBurst() {
      noise({ dur: 0.7, vol: 0.46, filter: 'bandpass', f0: 260, f1: 2200, q: 0.7 });
      tone({ f0: 70, f1: 34, dur: 0.7, type: 'sine', vol: 0.46 });
    },
    reward() {
      [293.66, 349.23, 440.0, 587.33].forEach((f, i) => {
        pluck(f, (ac ? ac.currentTime : 0) + i * 0.09, 0.18, 0.7, sfxBus, 'triangle');
        metalRing(f * 2, 0.05, i * 0.09, 0.6);
      });
    },
    victory() {
      if (!ac) return;
      const t = ac.currentTime;
      [[146.83, 0], [174.61, 0.18], [220.0, 0.36], [293.66, 0.54], [349.23, 0.8], [440.0, 0.96], [587.33, 1.14]].forEach(([f, d]) => {
        pluck(f, t + d, 0.2, 1.4, sfxBus, 'sawtooth');
        pluck(f / 2, t + d, 0.16, 1.5, sfxBus, 'triangle');
      });
      choir(146.83, t + 0.84, 0.14, 2.6);
      drum(true, 0.5, t + 1.14);
    },
    gameover() {
      if (!ac) return;
      const t = ac.currentTime;
      [[220.0, 0], [174.61, 0.3], [146.83, 0.6], [110.0, 0.95], [73.42, 1.4]].forEach(([f, d]) => {
        pluck(f, t + d, 0.2, 1.6, sfxBus, 'sawtooth');
        pluck(f * 0.5, t + d, 0.18, 1.8, sfxBus, 'triangle');
      });
      tone({ f0: 60, f1: 28, dur: 1.6, type: 'sine', vol: 0.5, delay: 1.4 });
    },
    chamberClear() {
      [220.0, 293.66, 369.99, 440.0].forEach((f, i) => pluck(f, (ac ? ac.currentTime : 0) + i * 0.11, 0.16, 1.0, sfxBus, 'sawtooth'));
    },
  };

  function play(name, opt) {
    if (!ac || muted) return;
    const fn = sfx[name];
    if (!fn) return;
    try { fn(opt); } catch (e) { /* keep the game running no matter what */ }
  }

  // set initial mute icon state once DOM exists
  function syncUI() {
    document.body.classList.toggle('muted', muted);
  }

  return { init, play, startMusic, setIntensity, stopMusic, toggleMute, setMuted, syncUI, get muted() { return muted; }, get ready() { return !!ac; } };
})();
