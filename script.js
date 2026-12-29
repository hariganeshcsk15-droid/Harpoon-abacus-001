/* ==========================================================================
   G1689 · HARPOON ABACUS
   Single-screen 2D HTML5 Canvas maritime Soroban-harpoon arcade game
   ========================================================================== */

(() => {
  'use strict';

  // ---------- DOM References ----------
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const hud = document.getElementById('hud');
  const scoreVal = document.getElementById('scoreVal');
  const bestVal = document.getElementById('bestVal');
  const comboBadge = document.getElementById('comboBadge');
  const comboVal = document.getElementById('comboVal');
  const modeTag = document.getElementById('modeTag');
  const waveLabel = document.getElementById('waveLabel');
  const targetManifest = document.getElementById('targetManifest');
  const tideFill = document.getElementById('tideFill');
  const tideText = document.getElementById('tideText');
  const livesRack = document.getElementById('livesRack');
  const rivets = Array.from(livesRack.querySelectorAll('.rivet'));
  const controlsBar = document.getElementById('controlsBar');

  const muteBtn = document.getElementById('muteBtn');
  const soundWave1 = document.getElementById('soundWave1');
  const soundWave2 = document.getElementById('soundWave2');
  const soundMute = document.getElementById('soundMute');
  const pauseBtn = document.getElementById('pauseBtn');

  const titleOverlay = document.getElementById('titleOverlay');
  const modeVoyageBtn = document.getElementById('modeVoyageBtn');
  const modeBlitzBtn = document.getElementById('modeBlitzBtn');
  const playBtn = document.getElementById('playBtn');
  const titleBestVal = document.getElementById('titleBestVal');

  const pauseOverlay = document.getElementById('pauseOverlay');
  const resumeBtn = document.getElementById('resumeBtn');
  const restartFromPauseBtn = document.getElementById('restartFromPauseBtn');
  const menuFromPauseBtn = document.getElementById('menuFromPauseBtn');

  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const goBadge = document.getElementById('goBadge');
  const goHeading = document.getElementById('goHeading');
  const newBestBanner = document.getElementById('newBestBanner');
  const goScore = document.getElementById('goScore');
  const goBest = document.getElementById('goBest');
  const goWave = document.getElementById('goWave');
  const goCombo = document.getElementById('goCombo');
  const retryBtn = document.getElementById('retryBtn');
  const menuFromGoBtn = document.getElementById('menuFromGoBtn');

  // ---------- Constants ----------
  const NUM_RODS = 5;
  const EARTH_COUNT = 4;
  const STORAGE_KEYS = {
    voyage: 'g1689_harpoon_abacus_best_voyage',
    blitz: 'g1689_harpoon_abacus_best_blitz',
    muted: 'g1689_harpoon_abacus_muted',
  };

  // Virtual stage dimensions (abacus frame + rail)
  const STAGE_W = 860;
  const STAGE_H = 540;

  // Abacus geometry inside stage
  const FRAME_X = 68;
  const FRAME_Y = 74;
  const FRAME_W = STAGE_W - FRAME_X * 2; // 724
  const FRAME_H = 346;
  const FRAME_PAD_X = 48;

  const ROD_SPACING = (FRAME_W - FRAME_PAD_X * 2) / (NUM_RODS - 1);
  const ROD_XS = Array.from({ length: NUM_RODS }, (_, i) => FRAME_X + FRAME_PAD_X + i * ROD_SPACING);

  const HEAVEN_TOP = FRAME_Y + 14;
  const BEAM_H = 28;
  const BEAM_Y = FRAME_Y + 124;
  const BEAM_BOTTOM = BEAM_Y + BEAM_H;
  const EARTH_BOTTOM = FRAME_Y + FRAME_H - 20;

  const BEAD_RX = 39;
  const BEAD_RY_EARTH = 18;
  const BEAD_RY_HEAVEN = 22;
  const EARTH_STEP = 38;

  const MEDALLION_Y = FRAME_Y - 34;
  const RAIL_Y = FRAME_Y + FRAME_H + 80;

  // Pentatonic chime scale (Hz) for ascending rod-lock combos
  const CHIME_FREQS = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77];

  // ---------- Audio Synthesizer (Procedural Web Audio) ----------
  const AudioEngine = {
    ctx: null,
    muted: localStorage.getItem(STORAGE_KEYS.muted) === '1',

    ensure() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem(STORAGE_KEYS.muted, this.muted ? '1' : '0');
      } catch (_) {}
      updateMuteUI();
      if (!this.muted) this.playTick(540);
    },

    playTone({ freq = 440, endFreq = null, type = 'triangle', gain = 0.14, dur = 0.12, delay = 0 }) {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
      }
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gain, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(env);
      env.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },

    playNoise({ freq = 900, q = 1.5, gain = 0.09, dur = 0.08, delay = 0 }) {
      if (this.muted || !this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = q;
      const env = this.ctx.createGain();
      const t = this.ctx.currentTime + delay;
      env.gain.setValueAtTime(gain, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.ctx.destination);
      src.start(t);
    },

    playTick(freq = 300) {
      this.playTone({ freq, endFreq: freq * 0.85, type: 'sine', gain: 0.03, dur: 0.035 });
    },

    playLaunch(overdrive = false) {
      this.playNoise({ freq: overdrive ? 1500 : 1050, q: 1.4, gain: 0.08, dur: 0.09 });
      this.playTone({
        freq: overdrive ? 320 : 210,
        endFreq: overdrive ? 760 : 480,
        type: 'sawtooth',
        gain: 0.045,
        dur: 0.075,
      });
    },

    playEarthClack(count = 1) {
      const pitch = 290 + count * 38;
      this.playTone({ freq: pitch, endFreq: pitch * 0.55, type: 'triangle', gain: 0.16, dur: 0.075 });
      this.playNoise({ freq: 1450 + count * 120, q: 3.2, gain: 0.09, dur: 0.045 });
    },

    playHeavenSlam() {
      this.playTone({ freq: 205, endFreq: 96, type: 'triangle', gain: 0.22, dur: 0.13 });
      this.playTone({ freq: 620, endFreq: 495, type: 'sine', gain: 0.09, dur: 0.18, delay: 0.01 });
      this.playNoise({ freq: 920, q: 2.5, gain: 0.11, dur: 0.065 });
    },

    playReelBack() {
      this.playTone({ freq: 440, endFreq: 210, type: 'triangle', gain: 0.1, dur: 0.08 });
      this.playNoise({ freq: 1850, q: 4, gain: 0.055, dur: 0.05 });
    },

    playLockChime(comboIdx) {
      const f = CHIME_FREQS[Math.min(CHIME_FREQS.length - 1, Math.max(0, comboIdx))];
      this.playTone({ freq: f, type: 'triangle', gain: 0.16, dur: 0.34 });
      this.playTone({ freq: f * 2, type: 'sine', gain: 0.09, dur: 0.28, delay: 0.02 });
      this.playTone({ freq: f * 1.5, type: 'sine', gain: 0.06, dur: 0.24, delay: 0.04 });
    },

    playGrandReckoning() {
      const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((f, i) => {
        this.playTone({ freq: f, type: 'triangle', gain: 0.13, dur: 0.45, delay: i * 0.065 });
        this.playTone({ freq: f * 2, type: 'sine', gain: 0.05, dur: 0.35, delay: i * 0.065 + 0.015 });
      });
      this.playNoise({ freq: 720, q: 0.9, gain: 0.06, dur: 0.35, delay: 0.05 });
    },

    playCrabHit() {
      this.playTone({ freq: 520, endFreq: 180, type: 'square', gain: 0.09, dur: 0.11 });
      this.playNoise({ freq: 2100, q: 2.2, gain: 0.11, dur: 0.08 });
    },

    playPearlHit() {
      [660, 880, 1174.66].forEach((f, i) => {
        this.playTone({ freq: f, type: 'sine', gain: 0.11, dur: 0.25, delay: i * 0.045 });
      });
    },

    playBumpError() {
      this.playTone({ freq: 145, endFreq: 72, type: 'sawtooth', gain: 0.14, dur: 0.24 });
      this.playNoise({ freq: 380, q: 1.3, gain: 0.12, dur: 0.18 });
    },

    playTideBell() {
      this.playTone({ freq: 220, type: 'sine', gain: 0.14, dur: 0.55 });
      this.playTone({ freq: 440, type: 'triangle', gain: 0.05, dur: 0.38 });
    },
  };

  // ---------- Game State ----------
  const state = {
    mode: 'voyage', // 'voyage' | 'blitz'
    phase: 'menu',  // 'menu' | 'playing' | 'paused' | 'wave_clear' | 'gameover'
    time: 0,
    score: 0,
    best: 0,
    wave: 1,
    lives: 3,
    combo: 0,
    maxCombo: 1,
    comboTimer: 0,
    tideTime: 45,
    tideMax: 45,
    lastDangerTick: 0,
    waveClearTimer: 0,
    waveMistakes: 0,
    surgeRod: -1,
    tutorialHintActive: true,
    hitstop: 0,
    shakeMag: 0,
    flashAlpha: 0,
    flashColor: '#ffe8a3',
    overdriveTimer: 0,
    spawnCrabTimer: 6.5,
    spawnPearlTimer: 10.5,
    selectedRod: 2,
    carriageX: ROD_XS[2],
    carriageVel: 0,
    carriageRecoil: 0,
    pointerStage: { x: ROD_XS[2], y: RAIL_Y, inside: false },
    hoverTarget: null, // { type: 'heaven'|'earth'|'crab'|'pearl'|'rod', rod, index? }
    rods: [],
    harpoon: null,
    crabs: [],
    pearls: [],
    particles: [],
    bubbles: [],
    popups: [],
    rings: [],
  };

  // Viewport transform
  const view = {
    cw: 1280,
    ch: 720,
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  };

  // ---------- Helpers ----------
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function loadBest(mode) {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS[mode]);
      return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBest(mode, val) {
    try {
      localStorage.setItem(STORAGE_KEYS[mode], String(Math.floor(val)));
    } catch (_) {}
  }

  function updateMuteUI() {
    soundWave1.classList.toggle('hidden', AudioEngine.muted);
    soundWave2.classList.toggle('hidden', AudioEngine.muted);
    soundMute.classList.toggle('hidden', !AudioEngine.muted);
  }

  function earthRestY(index, isCounted) {
    if (isCounted) {
      return BEAM_BOTTOM + BEAD_RY_EARTH + 5 + index * EARTH_STEP;
    }
    const slotFromBottom = EARTH_COUNT - 1 - index;
    return EARTH_BOTTOM - BEAD_RY_EARTH - slotFromBottom * EARTH_STEP;
  }

  function heavenRestY(isCounted) {
    return isCounted ? BEAM_Y - BEAD_RY_HEAVEN - 4 : HEAVEN_TOP + BEAD_RY_HEAVEN;
  }

  function rodValue(rod) {
    return (rod.heavenActive ? 5 : 0) + rod.earthActive;
  }

  function createRod(index, target) {
    const rod = {
      index,
      x: ROD_XS[index],
      target,
      heavenActive: false,
      heavenY: heavenRestY(false),
      heavenVel: 0,
      heavenSquash: 0,
      earthActive: 0,
      earthY: Array.from({ length: EARTH_COUNT }, (_, i) => earthRestY(i, false)),
      earthVel: Array(EARTH_COUNT).fill(0),
      earthSquash: Array(EARTH_COUNT).fill(0),
      locked: false,
      lockFlash: 0,
      lockTime: 0,
      jamFlash: 0,
    };
    return rod;
  }

  function snapBeadPositions(rod) {
    rod.heavenY = heavenRestY(rod.heavenActive);
    for (let i = 0; i < EARTH_COUNT; i++) {
      rod.earthY[i] = earthRestY(i, i < rod.earthActive);
    }
  }

  function generateWaveTargets(wave) {
    const targets = [];
    const maxVal = wave === 1 ? 7 : 9;
    const minVal = wave <= 2 ? 1 : 2;
    for (let i = 0; i < NUM_RODS; i++) {
      targets.push(minVal + Math.floor(Math.random() * (maxVal - minVal + 1)));
    }
    // Ensure at least two targets use the Heaven 5-bead so core Soroban rhythm shines
    const fives = targets.filter((t) => t >= 5).length;
    if (fives < 2) {
      const idxs = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
      for (let k = 0; k < 2 - fives; k++) {
        targets[idxs[k]] = 5 + Math.floor(Math.random() * (maxVal - 4));
      }
    }
    // Ensure not all rods share the exact same number
    if (targets.every((t) => t === targets[0])) {
      targets[2] = targets[2] >= 6 ? targets[2] - 2 : targets[2] + 2;
    }
    return targets;
  }

  function setupWave(wave, preserveScore = true) {
    state.wave = wave;
    state.waveMistakes = 0;
    state.crabs = [];
    state.pearls = [];
    state.harpoon = null;

    const targets = generateWaveTargets(wave);
    state.rods = targets.map((t, i) => createRod(i, t));

    // From Wave 3 onward in Voyage mode, pre-scramble 1-2 rods so Reel-Back shines!
    if (state.mode === 'voyage' && wave >= 3) {
      const scrambleCount = wave >= 6 ? 2 : 1;
      const indices = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, scrambleCount);
      for (const idx of indices) {
        const rod = state.rods[idx];
        const presetH = Math.random() < 0.6;
        const presetE = Math.floor(Math.random() * 4);
        if ((presetH ? 5 : 0) + presetE !== rod.target && (presetH || presetE > 0)) {
          rod.heavenActive = presetH;
          rod.earthActive = presetE;
          snapBeadPositions(rod);
        }
      }
    }

    // Surge bonus rod from Wave 2+
    state.surgeRod = wave >= 2 ? Math.floor(Math.random() * NUM_RODS) : -1;

    if (state.mode === 'voyage') {
      state.tideMax = Math.max(24, 46 - (wave - 1) * 2.4);
      state.tideTime = state.tideMax;
      state.lastDangerTick = 0;
    } else if (!preserveScore) {
      state.tideMax = 60;
      state.tideTime = 60;
      state.lastDangerTick = 0;
    }

    state.spawnCrabTimer = Math.max(3.6, 8.2 - wave * 0.55);
    state.spawnPearlTimer = 7 + Math.random() * 4;
    updateHUD();
  }

  function startNewGame(mode = state.mode) {
    AudioEngine.ensure();
    state.mode = mode;
    state.best = loadBest(mode);
    state.phase = 'playing';
    state.score = 0;
    state.wave = 1;
    state.lives = 3;
    state.combo = 0;
    state.maxCombo = 1;
    state.comboTimer = 0;
    state.overdriveTimer = 0;
    state.tutorialHintActive = true;
    state.particles = [];
    state.popups = [];
    state.rings = [];
    state.selectedRod = 2;
    state.carriageX = ROD_XS[2];
    state.carriageVel = 0;
    state.carriageRecoil = 0;
    state.shakeMag = 0;
    state.flashAlpha = 0;
    state.tideMax = 60;
    state.tideTime = 60;

    setupWave(1, false);
    if (state.mode === 'blitz') {
      state.tideMax = 60;
      state.tideTime = 60;
    }

    titleOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    controlsBar.classList.remove('hidden');
    updateHUD();
    AudioEngine.playTideBell();
  }

  function returnToMenu() {
    state.phase = 'menu';
    state.crabs = [];
    state.pearls = [];
    state.harpoon = null;
    setupMenuPreview();
    titleOverlay.classList.remove('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    hud.classList.add('hidden');
    controlsBar.classList.add('hidden');
    titleBestVal.textContent = loadBest(state.mode).toLocaleString();
  }

  function setupMenuPreview() {
    const demoTargets = [6, 3, 8, 5, 4];
    state.rods = demoTargets.map((t, i) => {
      const r = createRod(i, t);
      if (i === 0) { r.heavenActive = true; r.earthActive = 1; r.locked = true; }
      if (i === 2) { r.heavenActive = true; r.earthActive = 2; }
      if (i === 3) { r.heavenActive = true; r.earthActive = 0; r.locked = true; }
      snapBeadPositions(r);
      return r;
    });
    state.surgeRod = -1;
    state.selectedRod = 2;
    state.carriageX = ROD_XS[2];
  }

  function togglePause() {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
      pauseOverlay.classList.add('hidden');
    }
  }

  function triggerGameOver(reason = 'TIDE OVERRUN') {
    state.phase = 'gameover';
    state.harpoon = null;
    const prevBest = loadBest(state.mode);
    const isNewBest = state.score > prevBest;
    if (isNewBest) {
      saveBest(state.mode, state.score);
      state.best = state.score;
    }

    goBadge.textContent = state.mode === 'blitz' ? 'BLITZ COMPLETE' : 'VOYAGE ENDED';
    goHeading.textContent = reason;
    goScore.textContent = state.score.toLocaleString();
    goBest.textContent = state.best.toLocaleString();
    goWave.textContent = String(state.wave);
    goCombo.textContent = `×${state.maxCombo}`;
    newBestBanner.classList.toggle('hidden', !isNewBest);
    titleBestVal.textContent = state.best.toLocaleString();

    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.remove('hidden');
    AudioEngine.playTideBell();
  }

  // ---------- HUD Synchronization ----------
  const hudCache = {};
  function setTextCached(key, el, val) {
    if (hudCache[key] !== val) {
      hudCache[key] = val;
      el.textContent = val;
    }
  }

  function updateHUD() {
    setTextCached('score', scoreVal, state.score.toLocaleString());
    setTextCached('best', bestVal, Math.max(state.best, state.score).toLocaleString());
    setTextCached('mode', modeTag, state.mode === 'blitz' ? 'BLITZ' : 'VOYAGE');
    setTextCached('wave', waveLabel, `WAVE ${state.wave}`);
    setTextCached('manifest', targetManifest, state.rods.map((r) => (r.locked ? '•' : r.target)).join(''));

    const ratio = state.tideMax > 0 ? clamp(state.tideTime / state.tideMax, 0, 1) : 0;
    const widthStr = `${(ratio * 100).toFixed(1)}%`;
    if (hudCache.tideWidth !== widthStr) {
      hudCache.tideWidth = widthStr;
      tideFill.style.width = widthStr;
    }
    tideFill.classList.toggle('warn', ratio <= 0.42 && ratio > 0.22);
    tideFill.classList.toggle('danger', ratio <= 0.22);
    setTextCached('tideText', tideText, `${Math.max(0, state.tideTime).toFixed(1)}s`);

    const showCombo = state.combo >= 2;
    comboBadge.classList.toggle('hidden', !showCombo);
    if (showCombo) {
      setTextCached('combo', comboVal, state.overdriveTimer > 0 ? `×${state.combo} ★` : `×${state.combo}`);
    }

    livesRack.classList.toggle('hidden', state.mode === 'blitz');
    rivets.forEach((el, i) => {
      el.classList.toggle('lost', i >= state.lives);
    });
  }

  // ---------- Particles, Popups & Effects ----------
  function spawnParticles(x, y, count, color, speed = 170, spread = Math.PI * 2, baseAngle = -Math.PI / 2, size = 3.6) {
    for (let i = 0; i < count; i++) {
      const ang = baseAngle + (Math.random() - 0.5) * spread;
      const spd = speed * (0.4 + Math.random() * 0.85);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.36 + Math.random() * 0.32,
        maxLife: 0.68,
        size: size * (0.55 + Math.random() * 0.85),
        color,
        gravity: 340,
      });
    }
  }

  function spawnPopup(x, y, text, color = '#ffe59c', size = 20) {
    state.popups.push({
      x,
      y,
      vy: -56,
      text,
      color,
      size,
      life: 0.92,
      maxLife: 0.92,
    });
  }

  function spawnRing(x, y, color = '#ffe59c', maxR = 68) {
    state.rings.push({
      x,
      y,
      r: 12,
      maxR,
      color,
      life: 0.42,
      maxLife: 0.42,
    });
  }

  function initBubbles() {
    state.bubbles = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.8 + Math.random() * 4.5,
      spd: 0.015 + Math.random() * 0.035,
      wobble: Math.random() * Math.PI * 2,
      alpha: 0.08 + Math.random() * 0.2,
    }));
  }

  // ---------- Harpoon & Bead Actions ----------
  function flushPendingHarpoon() {
    if (!state.harpoon) return;
    if (state.harpoon.phase === 'extend' && !state.harpoon.resolved) {
      resolveHarpoonAction(state.harpoon);
    }
    state.harpoon = null;
  }

  function fireHarpoon(action) {
    if (state.phase !== 'playing') return;
    AudioEngine.ensure();

    // Immediately resolve any prior in-flight strike so rapid arcade input never drops!
    flushPendingHarpoon();

    state.selectedRod = action.rod;
    const isCrab = action.type === 'crab';
    const isPearl = action.type === 'pearl';
    const targetX = isCrab ? action.x : isPearl ? action.x : ROD_XS[action.rod];

    let targetY = BEAM_BOTTOM + 6;
    if (action.type === 'heaven_toggle') {
      const rod = state.rods[action.rod];
      targetY = rod.heavenY;
    } else if (action.type === 'earth_set') {
      const rod = state.rods[action.rod];
      const idx = clamp(action.index, 0, EARTH_COUNT - 1);
      targetY = rod.earthY[idx];
    } else if (action.type === 'earth_up') {
      const rod = state.rods[action.rod];
      const idx = Math.min(EARTH_COUNT - 1, rod.earthActive);
      targetY = rod.earthY[idx];
    } else if (action.type === 'earth_down') {
      const rod = state.rods[action.rod];
      const idx = Math.max(0, rod.earthActive - 1);
      targetY = rod.earthY[idx];
    } else if (action.type === 'clear') {
      targetY = BEAM_Y + BEAM_H * 0.5;
    } else if (isCrab || isPearl) {
      targetY = action.y;
    }

    const overdrive = state.overdriveTimer > 0;
    state.harpoon = {
      ...action,
      startX: lerp(state.carriageX, targetX, 0.35),
      startY: RAIL_Y - 26,
      x: lerp(state.carriageX, targetX, 0.35),
      y: RAIL_Y - 26,
      targetX,
      targetY,
      phase: 'extend',
      speed: overdrive ? 3400 : 2550,
      resolved: false,
      retractSpeed: overdrive ? 3600 : 2450,
      isOverdrive: overdrive,
    };

    state.carriageRecoil = 11;
    AudioEngine.playLaunch(overdrive);
    spawnParticles(targetX, RAIL_Y - 22, 6, overdrive ? '#ffd978' : '#7fe6d6', 110, 1.3, -Math.PI / 2, 2.6);
  }

  function resolveHarpoonAction(hp) {
    hp.resolved = true;

    // Interception: Barnacle Crab
    if (hp.type === 'crab') {
      const idx = state.crabs.findIndex((c) => c.id === hp.entityId);
      if (idx !== -1) {
        const crab = state.crabs[idx];
        state.crabs.splice(idx, 1);
        const pts = 200 + state.wave * 25;
        state.score += pts;
        state.combo = Math.min(12, state.combo + 1);
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.comboTimer = 5.0;
        state.hitstop = 0.04;
        state.shakeMag = Math.max(state.shakeMag, 6.5);
        AudioEngine.playCrabHit();
        spawnParticles(crab.x, crab.y, 18, '#ff7d5e', 240, Math.PI * 2, 0, 4);
        spawnParticles(crab.x, crab.y, 8, '#ffd480', 180, Math.PI * 2, 0, 3);
        spawnRing(crab.x, crab.y, '#ff8d6b', 58);
        spawnPopup(crab.x, crab.y - 16, `CRAB +${pts}`, '#ffad87', 19);
        updateHUD();
      }
      return;
    }

    // Interception: Golden Nautilus Pearl
    if (hp.type === 'pearl') {
      const idx = state.pearls.findIndex((p) => p.id === hp.entityId);
      if (idx !== -1) {
        const pearl = state.pearls[idx];
        state.pearls.splice(idx, 1);
        const timeGain = state.mode === 'blitz' ? 6 : 5;
        state.tideTime = Math.min(state.tideMax, state.tideTime + timeGain);
        state.overdriveTimer = Math.max(state.overdriveTimer, 6.5);
        const pts = 300;
        state.score += pts;
        state.hitstop = 0.04;
        state.flashAlpha = 0.2;
        state.flashColor = '#ffe899';
        AudioEngine.playPearlHit();
        spawnParticles(pearl.x, pearl.y, 22, '#fff0b3', 250, Math.PI * 2, 0, 4);
        spawnRing(pearl.x, pearl.y, '#ffe899', 82);
        spawnPopup(pearl.x, pearl.y - 18, `+${timeGain}s · GOLD TIDE!`, '#fff0a8', 20);
        updateHUD();
      }
      return;
    }

    // Rod bead manipulation
    const rod = state.rods[hp.rod];
    if (!rod) return;

    if (rod.locked) {
      // Soft feedback ping so locked rods feel solid and protected
      AudioEngine.playTick(680);
      spawnRing(rod.x, BEAM_Y + BEAM_H * 0.5, '#72f0c2', 36);
      return;
    }

    let changed = false;
    let effectY = BEAM_Y + BEAM_H * 0.5;

    if (hp.type === 'heaven_toggle') {
      rod.heavenActive = !rod.heavenActive;
      rod.heavenVel = rod.heavenActive ? 420 : -420;
      rod.heavenSquash = 0.28;
      effectY = heavenRestY(rod.heavenActive);
      changed = true;
      if (rod.heavenActive) {
        AudioEngine.playHeavenSlam();
        state.shakeMag = Math.max(state.shakeMag, 4.5);
        state.hitstop = 0.025;
        spawnParticles(rod.x, BEAM_Y, 14, '#f7b25a', 190, Math.PI, -Math.PI / 2, 3.6);
      } else {
        AudioEngine.playReelBack();
        spawnParticles(rod.x, effectY, 8, '#f0c682', 120, Math.PI * 2, 0, 2.8);
      }
    } else if (hp.type === 'earth_set') {
      const targetCount = clamp(hp.newCount, 0, EARTH_COUNT);
      const diff = targetCount - rod.earthActive;
      if (diff !== 0) {
        const prev = rod.earthActive;
        rod.earthActive = targetCount;
        effectY = earthRestY(Math.max(0, targetCount - 1), targetCount > 0);
        changed = true;
        if (diff > 0) {
          for (let i = prev; i < targetCount; i++) {
            rod.earthVel[i] = -390;
            rod.earthSquash[i] = 0.24;
          }
          AudioEngine.playEarthClack(diff);
          spawnParticles(rod.x, BEAM_BOTTOM + 4, 8 + diff * 3, '#64e6d2', 150, Math.PI, Math.PI / 2, 3.2);
        } else {
          for (let i = targetCount; i < prev; i++) {
            rod.earthVel[i] = 280;
            rod.earthSquash[i] = 0.16;
          }
          AudioEngine.playReelBack();
        }
      }
    } else if (hp.type === 'earth_up') {
      if (rod.earthActive < EARTH_COUNT) {
        const idx = rod.earthActive;
        rod.earthActive++;
        rod.earthVel[idx] = -420;
        rod.earthSquash[idx] = 0.25;
        effectY = earthRestY(idx, true);
        changed = true;
        AudioEngine.playEarthClack(1);
        spawnParticles(rod.x, BEAM_BOTTOM + 4, 9, '#64e6d2', 150, Math.PI, Math.PI / 2, 3.2);
      } else {
        AudioEngine.playTick(180);
      }
    } else if (hp.type === 'earth_down') {
      if (rod.earthActive > 0) {
        const idx = rod.earthActive - 1;
        rod.earthActive--;
        rod.earthVel[idx] = 310;
        rod.earthSquash[idx] = 0.18;
        effectY = earthRestY(idx, false);
        changed = true;
        AudioEngine.playReelBack();
        spawnParticles(rod.x, effectY, 6, '#7be8d7', 100, Math.PI * 2, 0, 2.5);
      } else if (rod.heavenActive) {
        rod.heavenActive = false;
        rod.heavenVel = -360;
        rod.heavenSquash = 0.22;
        effectY = heavenRestY(false);
        changed = true;
        AudioEngine.playReelBack();
      } else {
        AudioEngine.playTick(180);
      }
    } else if (hp.type === 'clear') {
      if (rod.heavenActive || rod.earthActive > 0) {
        rod.heavenActive = false;
        rod.heavenVel = -340;
        for (let i = 0; i < rod.earthActive; i++) {
          rod.earthVel[i] = 300;
          rod.earthSquash[i] = 0.18;
        }
        rod.earthActive = 0;
        changed = true;
        AudioEngine.playReelBack();
        spawnParticles(rod.x, BEAM_Y + BEAM_H * 0.5, 10, '#f5d896', 140, Math.PI * 2, 0, 2.6);
      }
    }

    if (changed) {
      checkRodMatch(rod, effectY);
    }
  }

  function checkRodMatch(rod, effectY) {
    const val = rodValue(rod);
    if (val !== rod.target) {
      // Soft track when player overshoots target
      if (val > rod.target) {
        state.waveMistakes++;
        spawnPopup(rod.x, MEDALLION_Y + 46, 'OVER!', '#ff9d7a', 14);
      }
      return;
    }

    // EXACT MATCH — LOCK ROD!
    rod.locked = true;
    rod.lockFlash = 1.0;
    rod.lockTime = 0;
    state.tutorialHintActive = false;

    state.combo = Math.min(12, state.combo + 1);
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    state.comboTimer = 5.4;

    const isSurge = rod.index === state.surgeRod;
    const mult = (state.overdriveTimer > 0 ? 2 : 1) * (isSurge ? 2 : 1);
    const basePts = 100 + rod.target * 15;
    const pts = basePts * state.combo * mult;
    state.score += pts;

    if (state.combo >= 3) {
      state.overdriveTimer = Math.max(state.overdriveTimer, 4.2);
    }

    // Move surge bonus to another unlocked rod if available
    if (isSurge) {
      const open = state.rods.filter((r) => !r.locked).map((r) => r.index);
      state.surgeRod = open.length ? open[Math.floor(Math.random() * open.length)] : -1;
    }

    state.hitstop = 0.036;
    state.shakeMag = Math.max(state.shakeMag, 5.5);
    AudioEngine.playLockChime(state.combo - 1);

    spawnParticles(rod.x, MEDALLION_Y, 16, '#ffe59c', 220, Math.PI * 2, 0, 3.8);
    spawnParticles(rod.x, BEAM_Y + BEAM_H * 0.5, 14, '#5df0c3', 190, Math.PI * 2, 0, 3.4);
    spawnRing(rod.x, MEDALLION_Y, isSurge ? '#ffe280' : '#5ef0c1', 64);

    const tag = isSurge ? `SURGE +${pts}` : `+${pts}`;
    spawnPopup(rod.x, MEDALLION_Y - 12, tag, isSurge ? '#ffe685' : '#80ffd4', isSurge ? 21 : 19);

    updateHUD();

    // Check Grand Reckoning (all 5 rods locked!)
    if (state.rods.every((r) => r.locked)) {
      triggerGrandReckoning();
    }
  }

  function triggerGrandReckoning() {
    state.phase = 'wave_clear';
    state.waveClearTimer = 1.45;
    state.crabs = [];

    const perfectBonus = state.waveMistakes === 0 ? 350 + state.wave * 75 : 0;
    const tideBonus = Math.round(state.tideTime * 12);
    const waveBonus = 250 * state.wave + perfectBonus + (state.mode === 'voyage' ? tideBonus : 0);
    state.score += waveBonus;

    if (state.mode === 'blitz') {
      state.tideTime = Math.min(state.tideMax, state.tideTime + 4.5);
    }

    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.mode, state.best);
    }

    state.flashAlpha = 0.32;
    state.flashColor = '#ffe8a3';
    state.shakeMag = Math.max(state.shakeMag, 9);
    AudioEngine.playGrandReckoning();

    const cx = STAGE_W * 0.5;
    const cy = BEAM_Y + BEAM_H * 0.5;
    spawnRing(cx, cy, '#ffe59c', 260);
    spawnParticles(cx, cy, 42, '#ffe082', 340, Math.PI * 2, 0, 4.5);
    spawnParticles(cx, cy, 24, '#5ef0c1', 270, Math.PI * 2, 0, 3.8);
    spawnPopup(cx, BEAM_Y - 36, `GRAND RECKONING! +${waveBonus}`, '#fff1b5', 26);
    if (perfectBonus > 0) {
      spawnPopup(cx, BEAM_Y - 6, `CLEAN SWEEP +${perfectBonus}`, '#78ffd6', 17);
    }
    updateHUD();
  }

  // ---------- Spawners ----------
  let entitySeq = 1;

  function spawnCrab() {
    if (state.mode !== 'voyage' || state.wave < 2) return;
    if (state.crabs.length >= Math.min(3, 1 + Math.floor(state.wave / 3))) return;

    // Prefer a rod that isn't already targeted by a crab
    const occupied = new Set(state.crabs.map((c) => c.rod));
    const candidates = state.rods
      .filter((r) => !occupied.has(r.index))
      .sort((a, b) => Number(b.locked) - Number(a.locked));
    if (!candidates.length) return;

    const rod = candidates[Math.floor(Math.random() * Math.min(3, candidates.length))];
    const fromTop = Math.random() < 0.45;
    state.crabs.push({
      id: entitySeq++,
      rod: rod.index,
      x: rod.x,
      y: fromTop ? FRAME_Y - 12 : EARTH_BOTTOM + 36,
      dir: fromTop ? 1 : -1,
      speed: 24 + Math.min(34, state.wave * 3.8),
      phase: Math.random() * Math.PI * 2,
      hp: 1,
    });
  }

  function spawnPearl() {
    if (state.pearls.length >= 1) return;
    const fromLeft = Math.random() < 0.5;
    state.pearls.push({
      id: entitySeq++,
      x: fromLeft ? FRAME_X - 30 : FRAME_X + FRAME_W + 30,
      y: BEAM_BOTTOM + 60 + Math.random() * 80,
      baseY: BEAM_BOTTOM + 60 + Math.random() * 75,
      vx: fromLeft ? 74 : -74,
      phase: Math.random() * Math.PI * 2,
      r: 20,
    });
  }

  // ---------- Hit Detection & Input ----------
  function clientToStage(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    return {
      x: (px - view.offsetX) / view.scale,
      y: (py - view.offsetY) / view.scale,
    };
  }

  function findNearestRod(sx) {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < NUM_RODS; i++) {
      const d = Math.abs(sx - ROD_XS[i]);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  function getHoverTarget(sx, sy) {
    // 1. Check pearls first (generous hitbox)
    for (const p of state.pearls) {
      if (Math.hypot(sx - p.x, sy - p.y) <= p.r + 18) {
        return { type: 'pearl', entityId: p.id, x: p.x, y: p.y, rod: findNearestRod(p.x) };
      }
    }

    // 2. Check crabs (generous hitbox)
    for (const c of state.crabs) {
      if (Math.hypot(sx - c.x, sy - c.y) <= 28) {
        return { type: 'crab', entityId: c.id, x: c.x, y: c.y, rod: c.rod };
      }
    }

    // 3. Check rods & beads
    const rodIdx = findNearestRod(sx);
    const rod = state.rods[rodIdx];
    if (!rod || Math.abs(sx - rod.x) > ROD_SPACING * 0.48) return null;

    // Heaven 5-bead region
    if (sy >= HEAVEN_TOP - 28 && sy <= BEAM_Y + 4) {
      return { type: 'heaven', rod: rodIdx };
    }

    // Earth 1-beads: find exact bead hit
    if (sy >= BEAM_BOTTOM - 4 && sy <= EARTH_BOTTOM + 24) {
      for (let i = 0; i < EARTH_COUNT; i++) {
        if (Math.abs(sy - rod.earthY[i]) <= BEAD_RY_EARTH + 5) {
          return { type: 'earth_bead', rod: rodIdx, index: i };
        }
      }
      return { type: 'rod_earth', rod: rodIdx };
    }

    return { type: 'rod_default', rod: rodIdx };
  }

  function handlePointerAction(sx, sy, isRightClick = false) {
    if (state.phase !== 'playing') return;
    AudioEngine.ensure();

    const rodIdx = findNearestRod(sx);
    state.selectedRod = rodIdx;

    if (isRightClick) {
      fireHarpoon({ type: 'earth_down', rod: rodIdx });
      return;
    }

    const hit = getHoverTarget(sx, sy);
    if (!hit) {
      fireHarpoon({ type: 'earth_up', rod: rodIdx });
      return;
    }

    if (hit.type === 'pearl') {
      fireHarpoon({ type: 'pearl', entityId: hit.entityId, x: hit.x, y: hit.y, rod: hit.rod });
      return;
    }

    if (hit.type === 'crab') {
      fireHarpoon({ type: 'crab', entityId: hit.entityId, x: hit.x, y: hit.y, rod: hit.rod });
      return;
    }

    if (hit.type === 'heaven') {
      fireHarpoon({ type: 'heaven_toggle', rod: hit.rod });
      return;
    }

    if (hit.type === 'earth_bead') {
      const rod = state.rods[hit.rod];
      const idx = hit.index;
      // Clicking a counted bead reels it (& any lower counted beads) back down;
      // clicking an uncounted bead pushes it (& any higher uncounted beads) up!
      const newCount = idx < rod.earthActive ? idx : idx + 1;
      fireHarpoon({ type: 'earth_set', rod: hit.rod, index: idx, newCount });
      return;
    }

    fireHarpoon({ type: 'earth_up', rod: hit.rod });
  }

  canvas.addEventListener('pointermove', (e) => {
    const pt = clientToStage(e.clientX, e.clientY);
    state.pointerStage = { x: pt.x, y: pt.y, inside: true };
    if (state.phase === 'playing') {
      state.hoverTarget = getHoverTarget(pt.x, pt.y);
      const nearest = findNearestRod(pt.x);
      if (Math.abs(pt.x - ROD_XS[nearest]) <= ROD_SPACING * 0.56) {
        if (state.selectedRod !== nearest) {
          state.selectedRod = nearest;
          AudioEngine.playTick(280 + nearest * 24);
        }
      }
    }
  });

  canvas.addEventListener('pointerleave', () => {
    state.pointerStage.inside = false;
    state.hoverTarget = null;
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return;
    const pt = clientToStage(e.clientX, e.clientY);
    handlePointerAction(pt.x, pt.y, false);
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const pt = clientToStage(e.clientX, e.clientY);
    handlePointerAction(pt.x, pt.y, true);
  });

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();

    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) {
      e.preventDefault();
    }

    if (key === 'm') {
      AudioEngine.ensure();
      AudioEngine.toggleMute();
      return;
    }

    if (key === 'p' || key === 'escape') {
      if (state.phase === 'playing' || state.phase === 'paused') togglePause();
      return;
    }

    if (key === 'r' && (state.phase === 'paused' || state.phase === 'gameover')) {
      startNewGame(state.mode);
      return;
    }

    if (state.phase === 'menu' && (key === ' ' || key === 'enter')) {
      startNewGame(state.mode);
      return;
    }

    if (state.phase === 'gameover' && (key === ' ' || key === 'enter')) {
      startNewGame(state.mode);
      return;
    }

    if (state.phase !== 'playing') return;
    AudioEngine.ensure();

    if (key === 'arrowleft' || key === 'a') {
      state.selectedRod = Math.max(0, state.selectedRod - 1);
      AudioEngine.playTick(280 + state.selectedRod * 24);
    } else if (key === 'arrowright' || key === 'd') {
      state.selectedRod = Math.min(NUM_RODS - 1, state.selectedRod + 1);
      AudioEngine.playTick(280 + state.selectedRod * 24);
    } else if (key === ' ' || key === 'enter') {
      // Smart priority: if a crab is crawling on this rod, shoot it first!
      const crab = state.crabs.find((c) => c.rod === state.selectedRod);
      if (crab) {
        fireHarpoon({ type: 'crab', entityId: crab.id, x: crab.x, y: crab.y, rod: crab.rod });
      } else {
        fireHarpoon({ type: 'earth_up', rod: state.selectedRod });
      }
    } else if (key === 'arrowup' || key === 'w') {
      fireHarpoon({ type: 'heaven_toggle', rod: state.selectedRod });
    } else if (key === 'arrowdown' || key === 's') {
      fireHarpoon({ type: 'earth_down', rod: state.selectedRod });
    } else if (key === 'e' || key === 'q') {
      fireHarpoon({ type: 'clear', rod: state.selectedRod });
    } else if (key >= '1' && key <= '5') {
      state.selectedRod = parseInt(key, 10) - 1;
      AudioEngine.playTick(280 + state.selectedRod * 24);
    }
  });

  // UI Buttons
  modeVoyageBtn.addEventListener('click', () => {
    state.mode = 'voyage';
    modeVoyageBtn.classList.add('active');
    modeBlitzBtn.classList.remove('active');
    titleBestVal.textContent = loadBest('voyage').toLocaleString();
  });

  modeBlitzBtn.addEventListener('click', () => {
    state.mode = 'blitz';
    modeBlitzBtn.classList.add('active');
    modeVoyageBtn.classList.remove('active');
    titleBestVal.textContent = loadBest('blitz').toLocaleString();
  });

  playBtn.addEventListener('click', () => startNewGame(state.mode));
  muteBtn.addEventListener('click', () => {
    AudioEngine.ensure();
    AudioEngine.toggleMute();
  });
  pauseBtn.addEventListener('click', togglePause);
  resumeBtn.addEventListener('click', togglePause);
  restartFromPauseBtn.addEventListener('click', () => startNewGame(state.mode));
  menuFromPauseBtn.addEventListener('click', returnToMenu);
  retryBtn.addEventListener('click', () => startNewGame(state.mode));
  menuFromGoBtn.addEventListener('click', returnToMenu);

  // ---------- Resize Handling ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    view.cw = Math.max(320, rect.width || window.innerWidth);
    view.ch = Math.max(320, rect.height || window.innerHeight);
    view.dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.round(view.cw * view.dpr);
    canvas.height = Math.round(view.ch * view.dpr);

    const topSafe = view.cw < 720 ? 86 : 74;
    const botSafe = view.cw < 720 ? 52 : 44;
    const availW = view.cw - 24;
    const availH = view.ch - topSafe - botSafe;

    view.scale = Math.min(availW / STAGE_W, availH / STAGE_H);
    view.offsetX = (view.cw - STAGE_W * view.scale) * 0.5;
    view.offsetY = topSafe + (availH - STAGE_H * view.scale) * 0.5;
  }
  window.addEventListener('resize', resize);

  // ---------- Update Loop ----------
  function update(dt) {
    state.time += dt;

    // Bubbles animate in every phase
    for (const b of state.bubbles) {
      b.y -= b.spd * dt;
      if (b.y < -0.04) {
        b.y = 1.04;
        b.x = Math.random();
      }
    }

    // Decay screen shake & flash
    state.shakeMag = Math.max(0, state.shakeMag - dt * 28);
    state.flashAlpha = Math.max(0, state.flashAlpha - dt * 0.9);
    state.carriageRecoil = Math.max(0, state.carriageRecoil - dt * 52);

    // Smoothly slide harpoon carriage under active rod
    const targetCX = ROD_XS[state.selectedRod];
    const k = 1 - Math.exp(-20 * dt);
    state.carriageX = lerp(state.carriageX, targetCX, k);

    // Update bead spring physics (always smooth, even on menu/wave_clear)
    for (const rod of state.rods) {
      rod.lockFlash = Math.max(0, rod.lockFlash - dt * 1.9);
      rod.jamFlash = Math.max(0, rod.jamFlash - dt * 2.2);
      if (rod.locked) rod.lockTime += dt;

      // Heaven bead spring
      const hGoal = heavenRestY(rod.heavenActive);
      const hForce = (hGoal - rod.heavenY) * 280;
      rod.heavenVel = (rod.heavenVel + hForce * dt) * Math.exp(-15 * dt);
      rod.heavenY += rod.heavenVel * dt;
      if (Math.abs(hGoal - rod.heavenY) < 0.25 && Math.abs(rod.heavenVel) < 2) {
        rod.heavenY = hGoal;
        rod.heavenVel = 0;
      }
      rod.heavenSquash = Math.max(0, rod.heavenSquash - dt * 2.2);

      // Earth bead springs
      for (let i = 0; i < EARTH_COUNT; i++) {
        const goal = earthRestY(i, i < rod.earthActive);
        const force = (goal - rod.earthY[i]) * 310;
        rod.earthVel[i] = (rod.earthVel[i] + force * dt) * Math.exp(-16 * dt);
        rod.earthY[i] += rod.earthVel[i] * dt;
        if (Math.abs(goal - rod.earthY[i]) < 0.25 && Math.abs(rod.earthVel[i]) < 2) {
          rod.earthY[i] = goal;
          rod.earthVel[i] = 0;
        }
        rod.earthSquash[i] = Math.max(0, rod.earthSquash[i] - dt * 2.4);
      }
    }

    // Update particles, popups, rings
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pp = state.popups[i];
      pp.life -= dt;
      if (pp.life <= 0) {
        state.popups.splice(i, 1);
        continue;
      }
      pp.y += pp.vy * dt;
      pp.vy *= Math.exp(-3.5 * dt);
    }

    for (let i = state.rings.length - 1; i >= 0; i--) {
      const rg = state.rings[i];
      rg.life -= dt;
      if (rg.life <= 0) {
        state.rings.splice(i, 1);
        continue;
      }
      const p = 1 - rg.life / rg.maxLife;
      rg.r = lerp(12, rg.maxR, 1 - (1 - p) * (1 - p));
    }

    if (state.phase === 'wave_clear') {
      state.waveClearTimer -= dt;
      if (state.waveClearTimer <= 0) {
        state.phase = 'playing';
        setupWave(state.wave + 1, true);
      }
      return;
    }

    if (state.phase !== 'playing') return;

    // Hitstop micro-freeze for crisp tactile impact
    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return;
    }

    // Combo & Overdrive timers
    if (state.combo > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        updateHUD();
      }
    }
    if (state.overdriveTimer > 0) {
      state.overdriveTimer = Math.max(0, state.overdriveTimer - dt);
    }

    // Tide countdown
    state.tideTime -= dt;
    if (state.tideTime <= 7 && state.tideTime > 0) {
      const sec = Math.ceil(state.tideTime);
      if (sec !== state.lastDangerTick) {
        state.lastDangerTick = sec;
        AudioEngine.playTick(sec <= 3 ? 620 : 470);
      }
    }
    if (state.tideTime <= 0) {
      state.tideTime = 0;
      if (state.mode === 'blitz') {
        triggerGameOver("TIME'S UP!");
      } else {
        state.lives--;
        state.combo = 0;
        state.shakeMag = 11;
        state.flashAlpha = 0.28;
        state.flashColor = '#ff6b52';
        AudioEngine.playBumpError();
        if (state.lives <= 0) {
          triggerGameOver('TIDE OVERRUN');
        } else {
          state.tideTime = state.tideMax;
          state.lastDangerTick = 0;
          spawnPopup(STAGE_W * 0.5, BEAM_Y - 24, 'HULL BREACHED · TIDE RESET!', '#ff9b82', 20);
        }
      }
      updateHUD();
      return;
    }

    // Update Harpoon projectile (with live tracking for moving crabs/pearls)
    if (state.harpoon) {
      const hp = state.harpoon;
      if (hp.phase === 'extend') {
        if (hp.type === 'pearl') {
          const liveP = state.pearls.find((p) => p.id === hp.entityId);
          if (liveP) {
            hp.targetX = liveP.x;
            hp.targetY = liveP.y;
          }
        } else if (hp.type === 'crab') {
          const liveC = state.crabs.find((c) => c.id === hp.entityId);
          if (liveC) {
            hp.targetX = liveC.x;
            hp.targetY = liveC.y;
          }
        }
        const dx = hp.targetX - hp.x;
        const dy = hp.targetY - hp.y;
        const dist = Math.hypot(dx, dy);
        const step = hp.speed * dt;
        if (dist <= step) {
          hp.x = hp.targetX;
          hp.y = hp.targetY;
          resolveHarpoonAction(hp);
          hp.phase = 'retract';
        } else {
          hp.x += (dx / dist) * step;
          hp.y += (dy / dist) * step;
        }
      } else {
        const rx = state.carriageX;
        const ry = RAIL_Y - 26;
        const dx = rx - hp.x;
        const dy = ry - hp.y;
        const dist = Math.hypot(dx, dy);
        const step = hp.retractSpeed * dt;
        if (dist <= step) {
          state.harpoon = null;
        } else {
          hp.x += (dx / dist) * step;
          hp.y += (dy / dist) * step;
        }
      }
    }

    // Spawn & update Barnacle Crabs (Voyage wave 2+)
    if (state.mode === 'voyage' && state.wave >= 2) {
      state.spawnCrabTimer -= dt;
      if (state.spawnCrabTimer <= 0) {
        spawnCrab();
        state.spawnCrabTimer = Math.max(3.6, 8.8 - state.wave * 0.55) + Math.random() * 1.8;
      }
    }

    for (let i = state.crabs.length - 1; i >= 0; i--) {
      const c = state.crabs[i];
      c.phase += dt * 7.5;
      c.y += c.dir * c.speed * dt;

      const beamTarget = BEAM_Y + BEAM_H * 0.5;
      if ((c.dir === 1 && c.y >= beamTarget) || (c.dir === -1 && c.y <= beamTarget)) {
        // Crab jams the reckoning bar!
        const rod = state.rods[c.rod];
        if (rod) {
          rod.jamFlash = 1.0;
          if (rod.locked) {
            rod.locked = false;
          }
          // Nudge one bead loose!
          if (rod.earthActive > 0) {
            rod.earthActive--;
          } else if (rod.heavenActive) {
            rod.heavenActive = false;
          } else {
            rod.earthActive = Math.min(EARTH_COUNT, rod.earthActive + 1);
          }
          state.combo = 0;
          state.waveMistakes++;
          state.shakeMag = Math.max(state.shakeMag, 8);
          AudioEngine.playBumpError();
          spawnParticles(c.x, beamTarget, 16, '#ff6d52', 200, Math.PI * 2, 0, 3.6);
          spawnPopup(c.x, beamTarget - 20, 'JAMMED!', '#ff8d70', 17);
          updateHUD();
        }
        state.crabs.splice(i, 1);
      }
    }

    // Spawn & update Golden Nautilus Pearls
    state.spawnPearlTimer -= dt;
    if (state.spawnPearlTimer <= 0) {
      spawnPearl();
      state.spawnPearlTimer = 11 + Math.random() * 6;
    }

    for (let i = state.pearls.length - 1; i >= 0; i--) {
      const p = state.pearls[i];
      p.phase += dt * 3.4;
      p.x += p.vx * dt;
      p.y = p.baseY + Math.sin(p.phase) * 16;
      if (p.x < FRAME_X - 70 || p.x > FRAME_X + FRAME_W + 70) {
        state.pearls.splice(i, 1);
      }
    }

    updateHUD();
  }

  // ---------- Rendering ----------
  function drawBackground() {
    const { cw, ch } = view;

    // Deep sunlit pelagic gradient
    const bg = ctx.createLinearGradient(0, 0, cw * 0.4, ch);
    bg.addColorStop(0, '#18637a');
    bg.addColorStop(0.35, '#0e4155');
    bg.addColorStop(0.75, '#082836');
    bg.addColorStop(1, '#051923');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle shifting sunbeams from top-left
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(state.time * 0.35 + i * 1.6) * 28;
      const x0 = cw * (0.08 + i * 0.22) + sway;
      const beamW = cw * (0.09 + (i % 2) * 0.04);
      const grad = ctx.createLinearGradient(x0, 0, x0 + cw * 0.14, ch * 0.85);
      grad.addColorStop(0, 'rgba(130, 238, 224, 0.11)');
      grad.addColorStop(0.55, 'rgba(92, 200, 198, 0.04)');
      grad.addColorStop(1, 'rgba(92, 200, 198, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + beamW, 0);
      ctx.lineTo(x0 + beamW + cw * 0.16, ch * 0.9);
      ctx.lineTo(x0 + cw * 0.11, ch * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Soft caustic shimmer lines near upper lagoon
    ctx.save();
    ctx.strokeStyle = 'rgba(135, 244, 232, 0.08)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      const baseY = ch * (0.14 + r * 0.085);
      for (let x = 0; x <= cw; x += 28) {
        const y = baseY + Math.sin(x * 0.01 + state.time * (0.9 + r * 0.2) + r * 2) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Diegetic rising waterline (reflects remaining Tide ratio in Voyage/Blitz!)
    const ratio = state.phase === 'menu' ? 0.88 : clamp(state.tideTime / Math.max(1, state.tideMax), 0, 1);
    const tideLevel = ch * lerp(0.8, 0.94, ratio);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, ch);
    for (let x = 0; x <= cw; x += 20) {
      const wave =
        Math.sin(x * 0.014 + state.time * 2.1) * 5.5 +
        Math.cos(x * 0.029 - state.time * 1.4) * 2.5;
      ctx.lineTo(x, tideLevel + wave);
    }
    ctx.lineTo(cw, ch);
    ctx.closePath();
    const wGrad = ctx.createLinearGradient(0, tideLevel, 0, ch);
    wGrad.addColorStop(0, ratio < 0.25 ? 'rgba(220, 96, 68, 0.22)' : 'rgba(65, 198, 189, 0.2)');
    wGrad.addColorStop(1, 'rgba(3, 15, 22, 0.5)');
    ctx.fillStyle = wGrad;
    ctx.fill();
    ctx.strokeStyle = ratio < 0.25 ? 'rgba(255, 160, 120, 0.45)' : 'rgba(155, 248, 238, 0.32)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Rising ambient bubbles
    for (const b of state.bubbles) {
      const bx = b.x * cw + Math.sin(state.time * 1.4 + b.wobble) * 10;
      const by = b.y * ch;
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(170, 248, 242, ${b.alpha})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(225, 255, 252, ${b.alpha * 1.2})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Overdrive warm golden vignette
    if (state.overdriveTimer > 0) {
      const pulse = 0.14 + Math.sin(state.time * 8) * 0.04;
      const vGrad = ctx.createRadialGradient(cw * 0.5, ch * 0.5, ch * 0.28, cw * 0.5, ch * 0.5, cw * 0.65);
      vGrad.addColorStop(0, 'rgba(255, 210, 100, 0)');
      vGrad.addColorStop(1, `rgba(255, 196, 78, ${pulse})`);
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  function roundRectPath(x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawAbacusFrame() {
    // Support rope lashings rising off top of frame
    ctx.save();
    ctx.strokeStyle = '#7e5d38';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(FRAME_X + 54, FRAME_Y);
    ctx.lineTo(FRAME_X + 54, -90);
    ctx.moveTo(FRAME_X + FRAME_W - 54, FRAME_Y);
    ctx.lineTo(FRAME_X + FRAME_W - 54, -90);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(235, 198, 132, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Inner recessed pelagic slate backing
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 18;
    roundRectPath(FRAME_X - 18, FRAME_Y - 18, FRAME_W + 36, FRAME_H + 36, 22);
    const woodOuter = ctx.createLinearGradient(0, FRAME_Y - 18, 0, FRAME_Y + FRAME_H + 18);
    woodOuter.addColorStop(0, '#723e1f');
    woodOuter.addColorStop(0.5, '#4c2611');
    woodOuter.addColorStop(1, '#2b1408');
    ctx.fillStyle = woodOuter;
    ctx.fill();
    ctx.restore();

    // Brass rim trim
    roundRectPath(FRAME_X - 18, FRAME_Y - 18, FRAME_W + 36, FRAME_H + 36, 22);
    ctx.strokeStyle = state.overdriveTimer > 0 ? '#ffe696' : '#c99642';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner abyssal teak-glass cavity
    roundRectPath(FRAME_X, FRAME_Y, FRAME_W, FRAME_H, 12);
    const cavity = ctx.createLinearGradient(0, FRAME_Y, 0, FRAME_Y + FRAME_H);
    cavity.addColorStop(0, 'rgba(11, 39, 52, 0.92)');
    cavity.addColorStop(0.35, 'rgba(8, 29, 40, 0.9)');
    cavity.addColorStop(1, 'rgba(6, 22, 31, 0.94)');
    ctx.fillStyle = cavity;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Corner brass rivets
    const corners = [
      [FRAME_X - 4, FRAME_Y - 4],
      [FRAME_X + FRAME_W + 4, FRAME_Y - 4],
      [FRAME_X - 4, FRAME_Y + FRAME_H + 4],
      [FRAME_X + FRAME_W + 4, FRAME_Y + FRAME_H + 4],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      const rg = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 7);
      rg.addColorStop(0, '#fff0c0');
      rg.addColorStop(0.55, '#c9933c');
      rg.addColorStop(1, '#6b4214');
      ctx.fillStyle = rg;
      ctx.fill();
    }

    // Active rod luminous guide column
    const activeRod = state.rods[state.selectedRod];
    if (activeRod && state.phase === 'playing') {
      const gx = activeRod.x;
      const colGrad = ctx.createLinearGradient(gx - 46, 0, gx + 46, 0);
      colGrad.addColorStop(0, 'rgba(110, 240, 220, 0)');
      colGrad.addColorStop(0.5, state.overdriveTimer > 0 ? 'rgba(255, 222, 118, 0.14)' : 'rgba(110, 240, 220, 0.1)');
      colGrad.addColorStop(1, 'rgba(110, 240, 220, 0)');
      ctx.fillStyle = colGrad;
      ctx.fillRect(gx - 46, FRAME_Y + 2, 92, FRAME_H - 4);
    }

    // Vertical brass rods
    for (let i = 0; i < NUM_RODS; i++) {
      const rx = ROD_XS[i];
      const rod = state.rods[i];
      const isActive = i === state.selectedRod && state.phase === 'playing';

      const rGrad = ctx.createLinearGradient(rx - 6, 0, rx + 6, 0);
      if (rod.locked) {
        rGrad.addColorStop(0, '#3a8c72');
        rGrad.addColorStop(0.45, '#b6ffe2');
        rGrad.addColorStop(1, '#225e4b');
      } else if (isActive) {
        rGrad.addColorStop(0, '#9e7029');
        rGrad.addColorStop(0.45, '#fff0c2');
        rGrad.addColorStop(1, '#6d4714');
      } else {
        rGrad.addColorStop(0, '#6e4a1b');
        rGrad.addColorStop(0.45, '#e8c274');
        rGrad.addColorStop(1, '#543510');
      }
      ctx.fillStyle = rGrad;
      ctx.fillRect(rx - 5, FRAME_Y + 1, 10, FRAME_H - 2);

      // Jam flash glow
      if (rod.jamFlash > 0) {
        ctx.fillStyle = `rgba(255, 92, 68, ${rod.jamFlash * 0.28})`;
        ctx.fillRect(rx - 44, FRAME_Y + 2, 88, FRAME_H - 4);
      }
    }

    // Horizontal Golden Reckoning Bar
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    const beamGrad = ctx.createLinearGradient(0, BEAM_Y, 0, BEAM_BOTTOM);
    beamGrad.addColorStop(0, '#f7dd9d');
    beamGrad.addColorStop(0.28, '#c8923c');
    beamGrad.addColorStop(0.72, '#734416');
    beamGrad.addColorStop(1, '#3d2009');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(FRAME_X - 6, BEAM_Y, FRAME_W + 12, BEAM_H);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 238, 188, 0.52)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(FRAME_X - 4, BEAM_Y + 1.5);
    ctx.lineTo(FRAME_X + FRAME_W + 4, BEAM_Y + 1.5);
    ctx.stroke();

    // Brass center reckoning dot indicators & live count badges per rod
    for (let i = 0; i < NUM_RODS; i++) {
      const rod = state.rods[i];
      const val = rodValue(rod);
      const isMatch = val === rod.target;

      // Recessed counter badge centered on reckoning bar
      const bw = 42;
      const bh = 22;
      roundRectPath(rod.x - bw * 0.5, BEAM_Y + 3, bw, bh, 11);
      ctx.fillStyle = rod.locked
        ? '#145947'
        : isMatch
        ? '#1c6b53'
        : val > rod.target
        ? '#69251b'
        : '#18242b';
      ctx.fill();
      ctx.strokeStyle = rod.locked
        ? '#7effcf'
        : val > rod.target
        ? '#ff8e70'
        : '#e8c474';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = rod.locked ? '#d9fff0' : val > rod.target ? '#ffc3b3' : '#fff3d4';
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(val), rod.x, BEAM_Y + 14.5);
    }
  }

  function drawMedallions() {
    for (let i = 0; i < NUM_RODS; i++) {
      const rod = state.rods[i];
      const mx = rod.x;
      const my = MEDALLION_Y;
      const isSurge = i === state.surgeRod && !rod.locked;
      const isSelected = i === state.selectedRod && state.phase === 'playing';
      const r = isSelected ? 27 : 25;

      // Mounting neck connecting medallion to frame
      ctx.fillStyle = '#996b27';
      ctx.fillRect(mx - 6, my + 12, 12, FRAME_Y - my - 10);

      // Surge / lock halo
      if (isSurge) {
        const pulse = 0.5 + 0.3 * Math.sin(state.time * 7);
        ctx.beginPath();
        ctx.arc(mx, my, r + 9, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 224, 110, ${pulse * 0.42})`;
        ctx.fill();
      } else if (rod.lockFlash > 0) {
        ctx.beginPath();
        ctx.arc(mx, my, r + 10 * (1 - rod.lockFlash * 0.3), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(98, 255, 198, ${rod.lockFlash * 0.5})`;
        ctx.fill();
      }

      // Outer brass bezel
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      const bezel = ctx.createRadialGradient(mx - 7, my - 8, 3, mx, my, r);
      if (rod.locked) {
        bezel.addColorStop(0, '#9dffd8');
        bezel.addColorStop(0.55, '#2fa880');
        bezel.addColorStop(1, '#14523d');
      } else if (isSurge) {
        bezel.addColorStop(0, '#fff7c7');
        bezel.addColorStop(0.55, '#f0b843');
        bezel.addColorStop(1, '#8c5612');
      } else {
        bezel.addColorStop(0, '#fff0c4');
        bezel.addColorStop(0.55, '#c9933c');
        bezel.addColorStop(1, '#6b4114');
      }
      ctx.fillStyle = bezel;
      ctx.fill();
      ctx.restore();

      // Inner ivory dial
      ctx.beginPath();
      ctx.arc(mx, my, r - 4.5, 0, Math.PI * 2);
      ctx.fillStyle = rod.locked ? '#104938' : '#f8eed9';
      ctx.fill();

      // Target numeral or checkmark
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (rod.locked) {
        ctx.strokeStyle = '#b9ffe2';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(mx - 8, my + 1);
        ctx.lineTo(mx - 2, my + 7);
        ctx.lineTo(mx + 9, my - 6);
        ctx.stroke();
      } else {
        ctx.fillStyle = isSurge ? '#7a3d00' : '#2c1709';
        ctx.font = '800 22px Georgia, "Palatino Linotype", serif';
        ctx.fillText(String(rod.target), mx, my + 1);
      }

      if (isSurge) {
        ctx.fillStyle = '#ffe994';
        ctx.font = '900 10px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('×2', mx, my - r - 8);
      }
    }
  }

  function drawSorobanBead(x, y, rx, ry, kind, isActive, isHovered, isLocked, squash = 0) {
    const sx = 1 + squash * 0.14;
    const sy = 1 - squash * 0.18;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);

    // Subtle drop shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = isActive ? 10 : 6;
    ctx.shadowOffsetY = 4;

    // Classic beveled biconical Soroban bead silhouette
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.lineTo(-rx * 0.56, -ry);
    ctx.lineTo(rx * 0.56, -ry);
    ctx.lineTo(rx, 0);
    ctx.lineTo(rx * 0.56, ry);
    ctx.lineTo(-rx * 0.56, ry);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -ry, 0, ry);
    if (isLocked) {
      grad.addColorStop(0, kind === 'heaven' ? '#fff2b8' : '#b7ffe4');
      grad.addColorStop(0.45, kind === 'heaven' ? '#e6ad49' : '#3ac99d');
      grad.addColorStop(1, kind === 'heaven' ? '#8c5a18' : '#16634d');
    } else if (kind === 'heaven') {
      grad.addColorStop(0, isActive ? '#ffe29c' : '#f7ba6d');
      grad.addColorStop(0.45, isActive ? '#ef9234' : '#c96f24');
      grad.addColorStop(1, isActive ? '#9c450d' : '#73350d');
    } else {
      grad.addColorStop(0, isActive ? '#8ef5e4' : '#53cfc0');
      grad.addColorStop(0.45, isActive ? '#2cbda9' : '#218c81');
      grad.addColorStop(1, isActive ? '#126960' : '#0f4c49');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowColor = 'transparent';

    // Crisp facet rim
    ctx.strokeStyle = isHovered
      ? '#fff7d4'
      : isActive
      ? 'rgba(255, 245, 210, 0.72)'
      : 'rgba(255, 245, 210, 0.34)';
    ctx.lineWidth = isHovered ? 2.6 : 1.5;
    ctx.stroke();

    // Horizontal ridge sheen
    ctx.beginPath();
    ctx.moveTo(-rx * 0.74, -ry * 0.14);
    ctx.lineTo(rx * 0.74, -ry * 0.14);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Carved numeral
    ctx.fillStyle = isActive ? '#fffdf5' : 'rgba(255, 250, 238, 0.85)';
    ctx.font = kind === 'heaven'
      ? '900 16px "Segoe UI", system-ui, sans-serif'
      : '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(kind === 'heaven' ? '5' : '1', 0, 1);

    ctx.restore();
  }

  function drawBeads() {
    for (let i = 0; i < NUM_RODS; i++) {
      const rod = state.rods[i];
      const hovHeaven =
        state.hoverTarget &&
        state.hoverTarget.type === 'heaven' &&
        state.hoverTarget.rod === i;

      // Heaven 5-bead
      drawSorobanBead(
        rod.x,
        rod.heavenY,
        BEAD_RX + 4,
        BEAD_RY_HEAVEN,
        'heaven',
        rod.heavenActive,
        hovHeaven,
        rod.locked,
        rod.heavenSquash
      );

      // Earth 1-beads
      for (let b = 0; b < EARTH_COUNT; b++) {
        const isActive = b < rod.earthActive;
        const hovEarth =
          state.hoverTarget &&
          state.hoverTarget.type === 'earth_bead' &&
          state.hoverTarget.rod === i &&
          state.hoverTarget.index === b;

        drawSorobanBead(
          rod.x,
          rod.earthY[b],
          BEAD_RX,
          BEAD_RY_EARTH,
          'earth',
          isActive,
          hovEarth,
          rod.locked,
          rod.earthSquash[b]
        );
      }
    }

    // First-time diegetic nudge cue on the first unsolved rod (fades after first match!)
    if (state.phase === 'playing' && state.tutorialHintActive) {
      const r = state.rods.find((rd) => !rd.locked);
      if (r) {
        const val = rodValue(r);
        const needHeaven = r.target >= 5 && !r.heavenActive;
        const needReel = val > r.target;
        const bob = Math.sin(state.time * 6) * 4;
        const earthIdx = needReel
          ? Math.max(0, r.earthActive - 1)
          : Math.min(EARTH_COUNT - 1, r.earthActive);
        const cx = r.x + BEAD_RX + 22;
        const cy = needHeaven ? r.heavenY + bob : r.earthY[earthIdx] + bob;
        ctx.save();
        ctx.fillStyle = needReel ? '#ffad87' : '#ffe694';
        ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(needHeaven ? '↓ 5' : needReel ? '↓ -1' : '↑ 1', cx - 6, cy);
        ctx.restore();
      }
    }
  }

  function drawCrabsAndPearls() {
    // Golden Nautilus Pearls
    for (const p of state.pearls) {
      ctx.save();
      ctx.translate(p.x, p.y);
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, p.r + 16);
      glow.addColorStop(0, 'rgba(255, 240, 165, 0.72)');
      glow.addColorStop(1, 'rgba(255, 240, 165, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 16, 0, Math.PI * 2);
      ctx.fill();

      const shell = ctx.createRadialGradient(-5, -6, 2, 0, 0, p.r);
      shell.addColorStop(0, '#fffdf2');
      shell.addColorStop(0.55, '#ffe082');
      shell.addColorStop(1, '#c98820');
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff5cf';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#472508';
      ctx.font = '900 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+5s', 0, 1);
      ctx.restore();
    }

    // Clockwork Barnacle Crabs
    for (const c of state.crabs) {
      ctx.save();
      ctx.translate(c.x, c.y);

      const wiggle = Math.sin(c.phase) * 0.14;
      ctx.rotate(wiggle);

      // Telegraph danger line toward reckoning bar
      ctx.save();
      ctx.rotate(-wiggle);
      ctx.strokeStyle = 'rgba(255, 110, 82, 0.42)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, BEAM_Y + BEAM_H * 0.5 - c.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Crab legs
      ctx.strokeStyle = '#c43b2a';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        for (let l = -1; l <= 1; l++) {
          const swing = Math.sin(c.phase + l * 1.4) * 4;
          ctx.beginPath();
          ctx.moveTo(side * 12, l * 5);
          ctx.lineTo(side * 24, l * 8 + swing);
          ctx.stroke();
        }
      }

      // Armored shell
      const cg = ctx.createRadialGradient(-4, -5, 2, 0, 0, 17);
      cg.addColorStop(0, '#ff9878');
      cg.addColorStop(0.55, '#d94832');
      cg.addColorStop(1, '#751c12');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd5a8';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Glowing brass eyes
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.arc(-5, -3 * -c.dir, 2.6, 0, Math.PI * 2);
      ctx.arc(5, -3 * -c.dir, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHarpoonAndRail() {
    // Bottom mahogany track rail
    const railW = FRAME_W + 24;
    const railX = FRAME_X - 12;
    roundRectPath(railX, RAIL_Y - 6, railW, 12, 6);
    const rg = ctx.createLinearGradient(0, RAIL_Y - 6, 0, RAIL_Y + 6);
    rg.addColorStop(0, '#d8aa58');
    rg.addColorStop(0.5, '#7a4d1a');
    rg.addColorStop(1, '#3d2109');
    ctx.fillStyle = rg;
    ctx.fill();

    // Brass detent stops beneath each rod
    for (let i = 0; i < NUM_RODS; i++) {
      ctx.beginPath();
      ctx.arc(ROD_XS[i], RAIL_Y, 5, 0, Math.PI * 2);
      ctx.fillStyle = i === state.selectedRod ? '#fff2bd' : '#a87830';
      ctx.fill();
    }

    const cx = state.carriageX;
    const cy = RAIL_Y + state.carriageRecoil * 0.45;
    const aimTargetX = state.harpoon ? state.harpoon.x : ROD_XS[state.selectedRod];
    const aimTargetY = state.harpoon ? state.harpoon.y : BEAM_Y + 14;
    const aimAngle = Math.atan2(aimTargetY - (cy - 24), aimTargetX - cx) + Math.PI * 0.5;
    const barrelAngle = state.harpoon ? aimAngle * 0.65 : 0;

    // Tethered rope line when harpoon is airborne
    if (state.harpoon) {
      const hp = state.harpoon;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 22);
      const midX = (cx + hp.x) * 0.5 + (hp.phase === 'retract' ? Math.sin(state.time * 45) * 9 : 0);
      const midY = (cy - 22 + hp.y) * 0.5;
      ctx.quadraticCurveTo(midX, midY, hp.x, hp.y);
      ctx.strokeStyle = hp.isOverdrive ? '#ffe585' : '#e8d0a0';
      ctx.lineWidth = hp.isOverdrive ? 3.5 : 2.6;
      ctx.stroke();

      // Barbed brass harpoon head
      const hAng = Math.atan2(hp.y - (cy - 22), hp.x - cx) + Math.PI * 0.5;
      ctx.translate(hp.x, hp.y);
      ctx.rotate(hAng);
      ctx.fillStyle = hp.isOverdrive ? '#fff0a3' : '#f5d896';
      ctx.strokeStyle = '#6e4516';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(10, 6);
      ctx.lineTo(3, 2);
      ctx.lineTo(3, 12);
      ctx.lineTo(-3, 12);
      ctx.lineTo(-3, 2);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Brass Harpoon Skiff / Winch Carriage
    ctx.save();
    ctx.translate(cx, cy);

    // Base hull
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.moveTo(-40, -6);
    ctx.lineTo(40, -6);
    ctx.lineTo(30, 14);
    ctx.lineTo(-30, 14);
    ctx.closePath();
    const hullGrad = ctx.createLinearGradient(0, -6, 0, 14);
    hullGrad.addColorStop(0, '#78401e');
    hullGrad.addColorStop(1, '#361a0a');
    ctx.fillStyle = hullGrad;
    ctx.fill();
    ctx.strokeStyle = state.overdriveTimer > 0 ? '#ffe994' : '#d6a44e';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    // Turret brass dome
    ctx.beginPath();
    ctx.arc(0, -6, 17, Math.PI, 0);
    const dome = ctx.createRadialGradient(-5, -15, 2, 0, -6, 18);
    dome.addColorStop(0, '#fff2c4');
    dome.addColorStop(0.55, '#d49a3d');
    dome.addColorStop(1, '#6b4214');
    ctx.fillStyle = dome;
    ctx.fill();

    // Barrel + resting spearhead when loaded
    ctx.save();
    ctx.translate(0, -14);
    ctx.rotate(barrelAngle);
    ctx.fillStyle = '#472811';
    ctx.fillRect(-5, -22, 10, 22);
    ctx.strokeStyle = '#e3b868';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-5, -22, 10, 22);

    if (!state.harpoon) {
      ctx.fillStyle = state.overdriveTimer > 0 ? '#fff0a3' : '#f5d896';
      ctx.strokeStyle = '#6e4516';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.lineTo(9, -18);
      ctx.lineTo(0, -23);
      ctx.lineTo(-9, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Center winch coil jewel
    ctx.beginPath();
    ctx.arc(0, -4, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = state.overdriveTimer > 0 ? '#ffe680' : '#44e3cf';
    ctx.fill();
    ctx.strokeStyle = '#fff5d4';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  function drawEffects() {
    // Expanding brass rings
    for (const rg of state.rings) {
      const a = Math.max(0, rg.life / rg.maxLife);
      ctx.save();
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.strokeStyle = rg.color;
      ctx.globalAlpha = a * 0.78;
      ctx.lineWidth = 3 * a + 1;
      ctx.stroke();
      ctx.restore();
    }

    // Spark particles
    for (const p of state.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score / status popups
    for (const pp of state.popups) {
      const a = clamp(pp.life / (pp.maxLife * 0.65), 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${pp.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(10, 24, 32, 0.85)';
      ctx.lineWidth = 4;
      ctx.strokeText(pp.text, pp.x, pp.y);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);

    drawBackground();

    // Screen-shake offset
    const sx = state.shakeMag > 0 ? (Math.random() - 0.5) * 2 * state.shakeMag : 0;
    const sy = state.shakeMag > 0 ? (Math.random() - 0.5) * 2 * state.shakeMag : 0;

    ctx.save();
    ctx.translate(view.offsetX + sx, view.offsetY + sy);
    ctx.scale(view.scale, view.scale);

    drawAbacusFrame();
    drawMedallions();
    drawBeads();
    drawCrabsAndPearls();
    drawHarpoonAndRail();
    drawEffects();

    ctx.restore();

    // Subtle celebration / hit screen flash
    if (state.flashAlpha > 0) {
      ctx.fillStyle = state.flashColor;
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillRect(0, 0, view.cw, view.ch);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  // ---------- Main Loop ----------
  let lastTime = 0;
  function frame(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, (now - lastTime) * 0.001);
    lastTime = now;

    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  // ---------- Boot ----------
  initBubbles();
  updateMuteUI();
  state.best = loadBest('voyage');
  titleBestVal.textContent = state.best.toLocaleString();
  setupMenuPreview();
  resize();
  requestAnimationFrame(frame);
})();
