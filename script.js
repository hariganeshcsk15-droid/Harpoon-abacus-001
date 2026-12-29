/* ==========================================================================
   G1689 · HARPOON ABACUS — Sky-Whale Cloud Dock & Elevated Harbour
   Single-screen 2D HTML5 Canvas maritime-sky Soroban-harpoon puzzle game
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
  const balancedCountVal = document.getElementById('balancedCountVal');
  const tokensLeftVal = document.getElementById('tokensLeftVal');
  const totalSumVal = document.getElementById('totalSumVal');
  const targetTotalVal = document.getElementById('targetTotalVal');
  const targetManifest = document.getElementById('targetManifest');
  const windHudBadge = document.getElementById('windHudBadge');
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
  const levelsOverlay = document.getElementById('levelsOverlay');
  const instructionsOverlay = document.getElementById('instructionsOverlay');
  const settingsOverlay = document.getElementById('settingsOverlay');
  const selectedModePill = document.getElementById('selectedModePill');
  const openLevelsBtn = document.getElementById('openLevelsBtn');
  const openInstructionsBtn = document.getElementById('openInstructionsBtn');
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const levelsBackBtn = document.getElementById('levelsBackBtn');
  const levelsPlayBtn = document.getElementById('levelsPlayBtn');
  const instructionsBackBtn = document.getElementById('instructionsBackBtn');
  const settingsBackBtn = document.getElementById('settingsBackBtn');
  const settingSoundBtn = document.getElementById('settingSoundBtn');
  const settingSoundState = document.getElementById('settingSoundState');
  const settingShakeBtn = document.getElementById('settingShakeBtn');
  const settingShakeState = document.getElementById('settingShakeState');
  const settingResetBtn = document.getElementById('settingResetBtn');
  const settingResetState = document.getElementById('settingResetState');
  const levelGrid = document.getElementById('levelGrid');
  const levelCards = levelGrid ? Array.from(levelGrid.querySelectorAll('.level-card')) : [];
  const levelsProgressText = document.getElementById('levelsProgressText');
  const nextLevelBtn = document.getElementById('nextLevelBtn');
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
  let NUM_RODS = 5;
  const EARTH_COUNT = 4;
  const ROMAN_COLS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const STORAGE_KEYS = {
    training: 'g1689_harpoon_abacus_best_training',
    voyage: 'g1689_harpoon_abacus_best_voyage',
    storm: 'g1689_harpoon_abacus_best_storm',
    blitz: 'g1689_harpoon_abacus_best_blitz',
    progress: 'g1689_harpoon_abacus_progress_v1',
    muted: 'g1689_harpoon_abacus_muted',
  };

  // Five-Level Sequential Campaign Definitions (Easy -> Medium -> Hard)
  const LEVELS = [
    { id: 1, name: 'Calm Harbour', diff: 'EASY', cols: 5, targets: [1, 2, 5, 3, 4], time: 90, scramble: 0, mode: 'training', gust: 'calm', crabs: false, unstable: false },
    { id: 2, name: 'Trade Winds', diff: 'EASY', cols: 5, targets: [3, 5, 4, 6, 2], time: 72, scramble: 0, mode: 'voyage', gust: 'light', crabs: false, unstable: false },
    { id: 3, name: 'Reef Crossing', diff: 'MEDIUM', cols: 5, targets: [6, 4, 7, 5, 8], time: 62, scramble: 1, mode: 'voyage', gust: 'normal', crabs: true, unstable: true },
    { id: 4, name: 'Gale Bridge', diff: 'MEDIUM', cols: 7, targets: [5, 7, 4, 8, 6, 3, 7], time: 64, scramble: 2, mode: 'storm', gust: 'brisk', crabs: true, unstable: true },
    { id: 5, name: 'Final Ledger', diff: 'HARD', cols: 7, targets: [9, 7, 8, 6, 9, 5, 8], time: 58, scramble: 3, mode: 'storm', gust: 'storm', crabs: true, unstable: true },
  ];

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.progress);
      if (!raw) return { unlocked: 1, completed: [] };
      const parsed = JSON.parse(raw);
      const unlocked = clamp(parseInt(parsed.unlocked, 10) || 1, 1, LEVELS.length);
      const completed = Array.isArray(parsed.completed)
        ? parsed.completed.filter((n) => Number.isInteger(n) && n >= 1 && n <= LEVELS.length)
        : [];
      return { unlocked, completed: Array.from(new Set(completed)).sort((a, b) => a - b) };
    } catch (_) {
      return { unlocked: 1, completed: [] };
    }
  }

  function saveProgress(prog) {
    try {
      localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify({
        unlocked: clamp(prog.unlocked, 1, LEVELS.length),
        completed: Array.from(new Set(prog.completed)).sort((a, b) => a - b),
      }));
    } catch (_) {}
  }

  // Virtual stage dimensions (abacus frame + rail)
  const STAGE_W = 860;
  const STAGE_H = 540;

  // Wooden Abacus geometry inside stage
  const FRAME_X = 72;
  const FRAME_Y = 78;
  const FRAME_W = STAGE_W - FRAME_X * 2; // 716
  const FRAME_H = 344;
  const FRAME_PAD_X = 52;

  let ROD_SPACING = (FRAME_W - FRAME_PAD_X * 2) / (NUM_RODS - 1);
  let ROD_XS = Array.from({ length: NUM_RODS }, (_, i) => FRAME_X + FRAME_PAD_X + i * ROD_SPACING);

  const HEAVEN_TOP = FRAME_Y + 14;
  const BEAM_H = 30;
  const BEAM_Y = FRAME_Y + 122;
  const BEAM_BOTTOM = BEAM_Y + BEAM_H;
  const EARTH_BOTTOM = FRAME_Y + FRAME_H - 20;

  let BEAD_RX = 39;
  const BEAD_RY_EARTH = 18;
  const BEAD_RY_HEAVEN = 22;
  const EARTH_STEP = 38;

  const MEDALLION_Y = FRAME_Y - 34;
  const RAIL_Y = FRAME_Y + FRAME_H + 74;

  function applyColumnLayout(count) {
    NUM_RODS = count;
    ROD_SPACING = (FRAME_W - FRAME_PAD_X * 2) / (NUM_RODS - 1);
    ROD_XS = Array.from({ length: NUM_RODS }, (_, i) => FRAME_X + FRAME_PAD_X + i * ROD_SPACING);
    BEAD_RX = NUM_RODS >= 7 ? 30 : 39;
    state.colPulleyAngles = Array(NUM_RODS).fill(0);
    state.colCableAmp = Array(NUM_RODS).fill(0);
    state.colCablePhase = Array(NUM_RODS).fill(0);
  }

  // Pentatonic chime scale (Hz) for ascending rod-lock combos
  const CHIME_FREQS = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77];

  // Consistent Sky-Whale Harbour Palette
  const PAL = {
    skyZenith: '#285884',
    skyUpper: '#437fae',
    skyMid: '#7cb0cf',
    skyMist: '#bcd9e6',
    skyGold: '#f3d8ad',
    sunCore: '#fff6da',
    walnutDark: '#26140a',
    walnutMid: '#4c2b16',
    cedarMid: '#714021',
    cedarHi: '#9b5c31',
    brassHi: '#fce5ab',
    brassMid: '#d49d46',
    brassLo: '#7e521b',
    parchment: '#f8eed9',
    inkWarm: '#2a180d',
    slateRecess: '#1f2b38',
    slateDeep: '#15202b',
    lanternGlow: '#ffd573',
    windLight: 'rgba(255, 250, 236, 0.34)',
  };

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
        this.ctx.resume().catch(() => { });
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem(STORAGE_KEYS.muted, this.muted ? '1' : '0');
      } catch (_) { }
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
      this.playTone({ freq, endFreq: freq * 0.85, type: 'sine', gain: 0.028, dur: 0.032 });
    },

    playLaunch(overdrive = false) {
      this.playNoise({ freq: overdrive ? 1500 : 1080, q: 1.5, gain: 0.075, dur: 0.09 });
      this.playTone({
        freq: overdrive ? 320 : 215,
        endFreq: overdrive ? 760 : 490,
        type: 'sawtooth',
        gain: 0.04,
        dur: 0.07,
      });
    },

    playEarthClack(count = 1) {
      const pitch = 290 + count * 38;
      this.playTone({ freq: pitch, endFreq: pitch * 0.56, type: 'triangle', gain: 0.16, dur: 0.075 });
      this.playNoise({ freq: 1450 + count * 120, q: 3.3, gain: 0.085, dur: 0.045 });
    },

    playHeavenSlam() {
      this.playTone({ freq: 210, endFreq: 98, type: 'triangle', gain: 0.22, dur: 0.13 });
      this.playTone({ freq: 630, endFreq: 500, type: 'sine', gain: 0.09, dur: 0.18, delay: 0.01 });
      this.playNoise({ freq: 940, q: 2.5, gain: 0.105, dur: 0.065 });
    },

    playReelBack() {
      this.playTone({ freq: 440, endFreq: 210, type: 'triangle', gain: 0.095, dur: 0.08 });
      this.playNoise({ freq: 1850, q: 4, gain: 0.052, dur: 0.05 });
    },

    playLockChime(comboIdx) {
      const f = CHIME_FREQS[Math.min(CHIME_FREQS.length - 1, Math.max(0, comboIdx))];
      this.playTone({ freq: f, type: 'triangle', gain: 0.15, dur: 0.34 });
      this.playTone({ freq: f * 2, type: 'sine', gain: 0.085, dur: 0.28, delay: 0.02 });
      this.playTone({ freq: f * 1.5, type: 'sine', gain: 0.055, dur: 0.24, delay: 0.04 });
    },

    playGrandReckoning() {
      const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((f, i) => {
        this.playTone({ freq: f, type: 'triangle', gain: 0.13, dur: 0.45, delay: i * 0.065 });
        this.playTone({ freq: f * 2, type: 'sine', gain: 0.05, dur: 0.35, delay: i * 0.065 + 0.015 });
      });
      this.playNoise({ freq: 720, q: 0.9, gain: 0.055, dur: 0.34, delay: 0.05 });
    },

    playCrabHit() {
      this.playTone({ freq: 520, endFreq: 180, type: 'square', gain: 0.085, dur: 0.11 });
      this.playNoise({ freq: 2100, q: 2.2, gain: 0.1, dur: 0.08 });
    },

    playPearlHit() {
      [660, 880, 1174.66].forEach((f, i) => {
        this.playTone({ freq: f, type: 'sine', gain: 0.11, dur: 0.25, delay: i * 0.045 });
      });
    },

    playBumpError() {
      this.playTone({ freq: 145, endFreq: 72, type: 'sawtooth', gain: 0.13, dur: 0.24 });
      this.playNoise({ freq: 380, q: 1.3, gain: 0.11, dur: 0.18 });
    },

    playTideBell() {
      this.playTone({ freq: 220, type: 'sine', gain: 0.14, dur: 0.55 });
      this.playTone({ freq: 440, type: 'triangle', gain: 0.05, dur: 0.38 });
    },

    playWinchRatchet(up = true) {
      const f = up ? 520 : 380;
      this.playTone({ freq: f, endFreq: f * 0.65, type: 'square', gain: 0.032, dur: 0.035 });
      this.playTone({ freq: f * 1.18, endFreq: f * 0.8, type: 'triangle', gain: 0.06, dur: 0.045, delay: 0.045 });
      this.playNoise({ freq: up ? 1900 : 1200, q: 3.5, gain: 0.045, dur: 0.035 });
    },

    playCableSnap() {
      // Realistic metallic winch cable twang + sharp snap transient
      this.playNoise({ freq: 2600, q: 2.0, gain: 0.14, dur: 0.055 });
      this.playTone({ freq: 420, endFreq: 112, type: 'sawtooth', gain: 0.12, dur: 0.22 });
      this.playTone({ freq: 680, endFreq: 210, type: 'triangle', gain: 0.09, dur: 0.28, delay: 0.01 });
    },

    playTransfer() {
      this.playTone({ freq: 440, endFreq: 660, type: 'triangle', gain: 0.1, dur: 0.11 });
      this.playTone({ freq: 660, endFreq: 880, type: 'sine', gain: 0.08, dur: 0.16, delay: 0.05 });
    },

    playGustWarning() {
      this.playTone({ freq: 330, endFreq: 495, type: 'sine', gain: 0.07, dur: 0.24 });
      this.playTone({ freq: 495, endFreq: 620, type: 'triangle', gain: 0.05, dur: 0.22, delay: 0.18 });
      this.playNoise({ freq: 680, q: 2.0, gain: 0.055, dur: 0.32 });
    },

    playGustWhoosh() {
      this.playNoise({ freq: 520, q: 0.85, gain: 0.11, dur: 0.95 });
      this.playNoise({ freq: 1120, q: 1.5, gain: 0.055, dur: 0.85, delay: 0.08 });
    },

    playTokenSave() {
      this.playTone({ freq: 587.33, type: 'triangle', gain: 0.11, dur: 0.16 });
      this.playTone({ freq: 880, type: 'sine', gain: 0.09, dur: 0.22, delay: 0.05 });
    },

    playTokenLost() {
      this.playTone({ freq: 340, endFreq: 140, type: 'triangle', gain: 0.1, dur: 0.26 });
      this.playNoise({ freq: 420, q: 1.8, gain: 0.06, dur: 0.18 });
    },
  };

  // ---------- Game State ----------
  const state = {
    mode: 'training',
    selectedLevel: 1,
    progress: loadProgress(),
    phase: 'menu',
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
    shakeEnabled: true,
    flashAlpha: 0,
    flashColor: '#ffe8a3',
    overdriveTimer: 0,
    spawnCrabTimer: 6.5,
    spawnPearlTimer: 10.5,
    selectedRod: 2,
    carriageX: ROD_XS[2],
    prevCarriageX: ROD_XS[2],
    carriageRecoil: 0,
    wheelAngle: 0,
    winchAngle: 0,
    pointerStage: { x: ROD_XS[2], y: RAIL_Y, inside: false },
    hoverTarget: null,
    selectedBead: { kind: 'earth', index: 0 }, // active focused bead on selectedRod
    inspectCol: -1, // -1 hidden, or 0..4 column index being inspected
    drag: null, // { rod, kind: 'heaven'|'earth', index, startX, startY, currX, currY, targetY, moved, targetRod, overStretch }
    colPulleyAngles: Array(NUM_RODS).fill(0),
    colCableAmp: Array(NUM_RODS).fill(0),
    colCablePhase: Array(NUM_RODS).fill(0),
    snapTethers: [], // elastic snapping/recoiling tether animations
    transfers: [],   // visual cross-column value-preserving bead transfer arcs
    rods: [],
    harpoon: null,
    crabs: [],
    pearls: [],
    particles: [],
    popups: [],
    rings: [],
    // Ambient elevated sky-whale harbour systems
    clouds: [],
    windStreaks: [],
    motes: [],
    ambientTokens: [],
    dockTokens: [], // interactive lightweight tokens on floating docks affected by wind gusts
    gust: {
      phase: 'calm', // 'calm' | 'warning' | 'active'
      timer: 6.5,
      duration: 6.5,
      dir: 1, // 1 = eastward (right), -1 = westward (left)
      strength: 0, // smoothed 0..1 visual intensity
    },
    unstableTimerSpawn: 8.5,
    challengeTimer: 11.0,
    repositionChallenge: null,
    whales: [],
    woodGrain: [],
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

  // ---------- Utility Helpers ----------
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
    } catch (_) { }
  }

  function updateMuteUI() {
    soundWave1.classList.toggle('hidden', AudioEngine.muted);
    soundWave2.classList.toggle('hidden', AudioEngine.muted);
    soundMute.classList.toggle('hidden', !AudioEngine.muted);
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

  // ---------- Procedural Atmosphere Generators ----------
  function initAtmosphere() {
    // 3-layer cumulus cloud banks
    state.clouds = [];
    const makeCloud = (layer, idx, total) => {
      const baseScale = layer === 0 ? 1.45 : layer === 1 ? 1.0 : 1.3;
      const lobes = [];
      const count = 4 + (idx % 3);
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        lobes.push({
          ox: (t - 0.5) * 155 * baseScale,
          oy: (Math.sin(t * Math.PI) * -28 + (i % 2 === 0 ? -8 : 6)) * baseScale,
          r: (34 + Math.sin(t * Math.PI) * 32 + (i % 2) * 8) * baseScale,
        });
      }
      return {
        layer,
        x: ((idx + Math.random() * 0.6) / total) * 1.3 - 0.15,
        y: layer === 0 ? 0.28 + Math.random() * 0.34 : layer === 1 ? 0.58 + Math.random() * 0.24 : 0.86 + Math.random() * 0.15,
        spd: layer === 0 ? 0.004 + Math.random() * 0.003 : layer === 1 ? 0.009 + Math.random() * 0.005 : 0.017 + Math.random() * 0.008,
        scale: baseScale * (0.78 + Math.random() * 0.42),
        lobes,
      };
    };

    for (let i = 0; i < 6; i++) state.clouds.push(makeCloud(0, i, 6));
    for (let i = 0; i < 6; i++) state.clouds.push(makeCloud(1, i, 6));
    for (let i = 0; i < 5; i++) state.clouds.push(makeCloud(2, i, 5));

    // Flowing wind ribbons
    state.windStreaks = Array.from({ length: 12 }, () => ({
      x: Math.random() * 1.2 - 0.1,
      y: 0.08 + Math.random() * 0.78,
      len: 85 + Math.random() * 140,
      spd: 0.065 + Math.random() * 0.085,
      amp: 5 + Math.random() * 11,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.12 + Math.random() * 0.22,
      width: 1.2 + Math.random() * 1.5,
    }));

    // Sunlit drifting pollen / sky-lantern motes
    state.motes = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + Math.random() * 2.6,
      vx: 0.012 + Math.random() * 0.025,
      vy: -0.004 - Math.random() * 0.008,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.5,
    }));

    // Ambient floating harbour tokens around the side docks & suspended bridges
    state.ambientTokens = [
      { side: 'left', ox: -165, oy: 128, phase: 0.2, kind: 'diamond', glyph: '✦' },
      { side: 'left', ox: -128, oy: 245, phase: 1.8, kind: 'coin', glyph: '5' },
      { side: 'left', ox: -215, oy: 340, phase: 3.1, kind: 'diamond', glyph: '◆' },
      { side: 'right', ox: 150, oy: 112, phase: 0.9, kind: 'coin', glyph: '1' },
      { side: 'right', ox: 205, oy: 256, phase: 2.5, kind: 'diamond', glyph: '✦' },
      { side: 'right', ox: 132, oy: 356, phase: 4.1, kind: 'coin', glyph: 'V' },
    ];

    // Interactive lightweight tokens resting on the floating cloud docks
    // (guarded rails block them; unguarded ledges let wind gusts push them off!)
    state.dockTokens = [
      { id: 1, dock: 'leftMain', xLocal: 78, homeX: 78, minX: 16, maxX: 156, guardL: true, guardR: false, vx: 0, kind: 'diamond', glyph: '✦', phase: 0.2, tethered: 0, falling: false, fallVy: 0, fallY: 0, fallAlpha: 1, respawn: 0 },
      { id: 2, dock: 'leftMain', xLocal: 112, homeX: 112, minX: 16, maxX: 156, guardL: true, guardR: false, vx: 0, kind: 'coin', glyph: '5', phase: 1.5, tethered: 0, falling: false, fallVy: 0, fallY: 0, fallAlpha: 1, respawn: 0 },
      { id: 3, dock: 'rightMain', xLocal: 34, homeX: 34, minX: -22, maxX: 128, guardL: false, guardR: true, vx: 0, kind: 'coin', glyph: '1', phase: 0.9, tethered: 0, falling: false, fallVy: 0, fallY: 0, fallAlpha: 1, respawn: 0 },
      { id: 4, dock: 'rightMain', xLocal: 66, homeX: 66, minX: -22, maxX: 128, guardL: false, guardR: true, vx: 0, kind: 'diamond', glyph: '◆', phase: 2.3, tethered: 0, falling: false, fallVy: 0, fallY: 0, fallAlpha: 1, respawn: 0 },
      { id: 5, dock: 'subLeft', xLocal: 58, homeX: 58, minX: 4, maxX: 110, guardL: false, guardR: false, vx: 0, kind: 'diamond', glyph: '✦', phase: 3.1, tethered: 0, falling: false, fallVy: 0, fallY: 0, fallAlpha: 1, respawn: 0 },
      { id: 6, dock: 'subRight', xLocal: 58, homeX: 58, minX: 16, maxX: 102, guardL: true, guardR: true, vx: 0, kind: 'coin', glyph: 'V', phase: 4.1, tethered: 0, falling: false, fallVy: 0, fallY: 0, fallAlpha: 1, respawn: 0 },
    ];

    // Two gliding Sky-Whales at different atmospheric depths
    state.whales = [
      {
        depth: 0, // far calf whale
        x: 0.22,
        y: 0.21,
        spd: 0.0085,
        dir: 1,
        scale: 0.52,
        phase: 0.8,
        harness: false,
      },
      {
        depth: 1, // grand harbour sky-whale
        x: 0.78,
        y: 0.71,
        spd: 0.0115,
        dir: -1,
        scale: 0.95,
        phase: 2.4,
        harness: true,
      },
    ];

    // Subtle deterministic wood-grain offsets for timber frame
    state.woodGrain = Array.from({ length: 18 }, (_, i) => ({
      offset: (i / 18),
      wave: Math.sin(i * 1.9) * 3,
      alpha: 0.08 + (i % 3) * 0.035,
    }));
  }

  // ---------- Soroban Rod Logic ----------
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
    return {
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
      balanced: false,
      scoredOnce: false,
      lockFlash: 0,
      lockTime: 0,
      jamFlash: 0,
      unstableTimer: 0,
      cableWear: 0,
      snappedTimer: 0,
    };
  }

  function snapBeadPositions(rod) {
    rod.heavenY = heavenRestY(rod.heavenActive);
    for (let i = 0; i < EARTH_COUNT; i++) {
      rod.earthY[i] = earthRestY(i, i < rod.earthActive);
    }
  }

  function generateWaveTargets(wave) {
    const lvl = LEVELS.find((l) => l.id === state.selectedLevel);
    if (lvl && wave === lvl.id) {
      return lvl.targets.slice();
    }
    // Calm beginner-friendly arrangements for Training and Wave 1!
    if (state.mode === 'training') {
      if (wave === 1) return [1, 2, 5, 3, 4];
      if (wave === 2) return [2, 5, 6, 4, 3];
      return [3, 6, 5, 7, 4];
    }
    if (state.mode === 'storm') {
      // Curated Final Advanced Puzzle on Wave 3 (total Σ = 52 across NODE A & NODE B!)
      if (wave >= 3) {
        return [9, 7, 8, 6, 9, 5, 8];
      }
      const targets = [];
      for (let i = 0; i < NUM_RODS; i++) {
        targets.push(2 + Math.floor(Math.random() * 8)); // 2..9 varied harder values
      }
      // Guarantee at least 3 high Heaven-bead targets (5..9) & distinct neighbors
      let fives = targets.filter((t) => t >= 5).length;
      for (let i = 0; fives < 3 && i < NUM_RODS; i++) {
        if (targets[i] < 5) {
          targets[i] = 5 + ((i * 2 + wave) % 5);
          fives++;
        }
      }
      for (let i = 1; i < NUM_RODS; i++) {
        if (targets[i] === targets[i - 1]) {
          targets[i] = targets[i] >= 8 ? targets[i] - 3 : targets[i] + 1;
        }
      }
      return targets;
    }
    if (state.mode === 'voyage' && wave === 1) {
      return [1, 2, 5, 3, 4];
    }
    const targets = [];
    const maxVal = wave === 1 ? 7 : 9;
    const minVal = wave <= 2 ? 1 : 2;
    for (let i = 0; i < NUM_RODS; i++) {
      targets.push(minVal + Math.floor(Math.random() * (maxVal - minVal + 1)));
    }
    const fives = targets.filter((t) => t >= 5).length;
    if (fives < 2) {
      const idxs = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
      for (let k = 0; k < 2 - fives; k++) {
        targets[idxs[k]] = 5 + Math.floor(Math.random() * (maxVal - 4));
      }
    }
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
    state.drag = null;

    const targets = generateWaveTargets(wave);
    state.rods = targets.map((t, i) => createRod(i, t));

    if ((state.mode === 'voyage' && wave >= 3) || state.mode === 'storm') {
      const scrambleCount = state.mode === 'storm' ? Math.min(3, 1 + Math.floor(wave / 2)) : wave >= 6 ? 2 : 1;
      const indices = Array.from({ length: NUM_RODS }, (_, k) => k).sort(() => Math.random() - 0.5).slice(0, scrambleCount);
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

    state.surgeRod = (state.mode !== 'training' && wave >= 2) ? Math.floor(Math.random() * NUM_RODS) : -1;

    if (state.mode === 'training') {
      state.tideMax = 90;
      state.tideTime = 90;
      state.lastDangerTick = 0;
    } else if (state.mode === 'storm') {
      state.tideMax = Math.max(32, 52 - (wave - 1) * 2.2);
      state.tideTime = state.tideMax;
      state.lastDangerTick = 0;
    } else if (state.mode === 'voyage') {
      state.tideMax = wave === 1 ? 60 : Math.max(24, 46 - (wave - 1) * 2.4);
      state.tideTime = state.tideMax;
      state.lastDangerTick = 0;
    } else if (!preserveScore) {
      state.tideMax = 60;
      state.tideTime = 60;
      state.lastDangerTick = 0;
    }

    // Minimal wind interference on calm beginner levels; brisk gusts on Storm Dock!
    if (state.mode === 'training' || (state.mode === 'voyage' && wave === 1)) {
      state.gust.phase = 'calm';
      state.gust.dir = 1;
      state.gust.duration = state.mode === 'training' ? 28 : 16;
      state.gust.timer = state.gust.duration;
      state.gust.strength = 0;
    } else if (state.mode === 'storm') {
      state.gust.phase = 'warning';
      state.gust.dir = Math.random() < 0.5 ? 1 : -1;
      state.gust.duration = 2.6;
      state.gust.timer = 2.6;
      state.gust.strength = 0.2;
    }

    state.spawnCrabTimer = Math.max(3.6, 8.2 - wave * 0.55);
    state.spawnPearlTimer = 7 + Math.random() * 4;
    state.unstableTimerSpawn = Math.max(5.5, 10.5 - wave * 0.6);
    state.challengeTimer = wave >= 3 ? 7.5 : 14.0;
    state.repositionChallenge = null;
    updateHUD();
  }

  function startNewGame(mode = state.mode) {
    AudioEngine.ensure();
    state.mode = mode;
    applyColumnLayout(mode === 'storm' ? 7 : 5);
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
    state.snapTethers = [];
    state.transfers = [];
    state.colCableAmp = Array(NUM_RODS).fill(0);
    state.gust = {
      phase: 'calm',
      timer: 6.5,
      duration: 6.5,
      dir: Math.random() < 0.5 ? 1 : -1,
      strength: 0,
    };
    resetDockTokens();
    state.selectedRod = 2;
    state.selectedBead = { kind: 'earth', index: 0 };
    state.inspectCol = -1;
    state.carriageX = ROD_XS[2];
    state.prevCarriageX = ROD_XS[2];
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
    levelsOverlay.classList.add('hidden');
    instructionsOverlay.classList.add('hidden');
    settingsOverlay.classList.add('hidden');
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
    state.drag = null;
    setupMenuPreview();
    titleOverlay.classList.remove('hidden');
    levelsOverlay.classList.add('hidden');
    instructionsOverlay.classList.add('hidden');
    settingsOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    hud.classList.add('hidden');
    controlsBar.classList.add('hidden');
    titleBestVal.textContent = loadBest(state.mode).toLocaleString();
  }

  function setupMenuPreview() {
    applyColumnLayout(state.mode === 'storm' ? 7 : 5);
    const demoTargets = NUM_RODS === 7 ? [6, 3, 8, 5, 4, 7, 2] : [6, 3, 8, 5, 4];
    state.rods = demoTargets.map((t, i) => {
      const r = createRod(i, t);
      if (i === 0) { r.heavenActive = true; r.earthActive = 1; r.balanced = true; }
      if (i === 2) { r.heavenActive = true; r.earthActive = 2; }
      if (i === 3) { r.heavenActive = true; r.earthActive = 0; r.balanced = true; }
      snapBeadPositions(r);
      return r;
    });
    state.surgeRod = -1;
    state.selectedRod = 2;
    state.selectedBead = { kind: 'earth', index: 0 };
    state.inspectCol = -1;
    state.carriageX = ROD_XS[2];
    state.prevCarriageX = ROD_XS[2];
  }

  function togglePause() {
    state.drag = null;
    if (state.phase === 'playing') {
      state.phase = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
      pauseOverlay.classList.add('hidden');
    }
  }

  function triggerGameOver(reason = 'WINDS SHIFTED') {
    state.phase = 'gameover';
    state.harpoon = null;
    state.drag = null;
    const prevBest = loadBest(state.mode);
    const isNewBest = state.score > prevBest;
    if (isNewBest) {
      saveBest(state.mode, state.score);
      state.best = state.score;
    }

    goBadge.textContent = state.mode === 'blitz' ? 'BLITZ COMPLETE' : 'DOCK CLOSED';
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

  // ---------- Cached HUD Sync ----------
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
    const activeLvl = LEVELS[state.selectedLevel - 1] || LEVELS[0];
    setTextCached('mode', modeTag, activeLvl.diff);
    setTextCached('wave', waveLabel, `LVL ${activeLvl.id}`);
    const balancedCount = state.rods.filter((r) => rodValue(r) === r.target).length;
    setTextCached('balancedCount', balancedCountVal, `${balancedCount}/${state.rods.length || NUM_RODS}`);
    const tokensTotal = state.dockTokens.length || 6;
    const tokensSafe = state.dockTokens.filter((tk) => !tk.falling && tk.respawn <= 0).length;
    if (tokensLeftVal) {
      setTextCached('tokensLeft', tokensLeftVal, `${tokensSafe}/${tokensTotal}`);
      tokensLeftVal.classList.toggle('warn', tokensSafe <= 3);
    }
    const totalSum = state.rods.reduce((acc, r) => acc + rodValue(r), 0);
    const targetTotal = state.rods.reduce((acc, r) => acc + r.target, 0);
    setTextCached('totalSum', totalSumVal, String(totalSum));
    setTextCached('targetTotal', targetTotalVal, String(targetTotal));
    setTextCached('manifest', targetManifest, state.rods.map((r) => (rodValue(r) === r.target ? '✓' : r.target)).join('-'));
    if (windHudBadge) {
      const dirArrow = state.gust.dir > 0 ? '→' : '←';
      const label = state.gust.phase === 'active'
        ? `GUST ${dirArrow}`
        : state.gust.phase === 'warning'
          ? `⚠ ${dirArrow} ${state.gust.timer.toFixed(0)}s`
          : 'CALM';
      setTextCached('windBadge', windHudBadge, label);
      windHudBadge.classList.toggle('warn', state.gust.phase === 'warning');
      windHudBadge.classList.toggle('active', state.gust.phase === 'active');
    }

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

    livesRack.classList.toggle('hidden', state.mode === 'blitz' || state.mode === 'training');
    rivets.forEach((el, i) => {
      el.classList.toggle('lost', i >= state.lives);
    });
  }

  // ---------- Particles, Popups & Rings ----------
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
        gravity: 320,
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

  function twangColumnCable(rodIdx, amp = 8) {
    if (rodIdx < 0 || rodIdx >= NUM_RODS) return;
    state.colCableAmp[rodIdx] = Math.max(state.colCableAmp[rodIdx] || 0, amp);
    state.colCablePhase[rodIdx] = 0;
  }

  function spawnSnapTether(x1, y1, x2, y2, amp = 24, color = '#ffe694', dur = 0.46) {
    state.snapTethers.push({
      x1,
      y1,
      x2,
      y2,
      amp,
      color,
      life: dur,
      maxLife: dur,
      freq: 38 + Math.random() * 14,
      phase: Math.random() * Math.PI,
    });
  }

  function drawBraidedTether(x1, y1, x2, y2, waveAmp = 0, wavePhase = 0, tension = 1, color = '#e8cf9a', width = 2.8) {
    const segs = 14;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    // Unit normal for transverse standing-wave displacement
    const nx = -dy / len;
    const ny = dx / len;
    // Slight realistic catenary sag when slack (tension < 1)
    const sag = Math.max(0, (1 - tension) * 28);

    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const env = Math.sin(u * Math.PI);
      const disp = env * (waveAmp * Math.sin(u * Math.PI * 2 + wavePhase));
      pts.push({
        x: x1 + dx * u + nx * disp,
        y: y1 + dy * u + ny * disp + env * sag,
      });
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Dark core shadow for weighted depth
    ctx.strokeStyle = 'rgba(34, 22, 10, 0.72)';
    ctx.lineWidth = width + 1.8;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Primary braided cord
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Sunlit twisted strand flecks
    ctx.strokeStyle = 'rgba(255, 250, 226, 0.6)';
    ctx.lineWidth = Math.max(1, width * 0.36);
    ctx.setLineDash([5, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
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
    flushPendingHarpoon();

    state.selectedRod = action.rod;
    const isCrab = action.type === 'crab';
    const isPearl = action.type === 'pearl';
    const targetX = isCrab || isPearl ? action.x : ROD_XS[action.rod];

    let targetY = BEAM_BOTTOM + 6;
    if (action.type === 'heaven_toggle') {
      targetY = state.rods[action.rod].heavenY;
    } else if (action.type === 'earth_set') {
      targetY = state.rods[action.rod].earthY[clamp(action.index, 0, EARTH_COUNT - 1)];
    } else if (action.type === 'earth_up') {
      const rod = state.rods[action.rod];
      targetY = rod.earthY[Math.min(EARTH_COUNT - 1, rod.earthActive)];
    } else if (action.type === 'earth_down') {
      const rod = state.rods[action.rod];
      targetY = rod.earthY[Math.max(0, rod.earthActive - 1)];
    } else if (action.type === 'clear') {
      targetY = BEAM_Y + BEAM_H * 0.5;
    } else if (isCrab || isPearl) {
      targetY = action.y;
    }

    const rod = state.rods[action.rod];
    if (rod && !isCrab && !isPearl && rod.snappedTimer > 0) {
      AudioEngine.playCableSnap();
      twangColumnCable(action.rod, 11);
      spawnPopup(rod.x, BEAM_Y - 10, `SNAPPED ${rod.snappedTimer.toFixed(1)}s`, '#ff9c7d', 13);
      return;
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
    state.colPulleyAngles[action.rod] = (state.colPulleyAngles[action.rod] || 0) + 1.2;
    twangColumnCable(action.rod, 6.5);
    AudioEngine.playLaunch(overdrive);
    spawnParticles(targetX, RAIL_Y - 22, 6, overdrive ? '#ffd978' : '#ffe6b0', 115, 1.3, -Math.PI / 2, 2.5);
  }

  function resolveHarpoonAction(hp) {
    hp.resolved = true;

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
        spawnParticles(crab.x, crab.y, 18, '#ef7b5b', 240, Math.PI * 2, 0, 4);
        spawnParticles(crab.x, crab.y, 8, '#ffe099', 180, Math.PI * 2, 0, 3);
        spawnRing(crab.x, crab.y, '#ff8f6d', 58);
        spawnPopup(crab.x, crab.y - 16, `BEETLE +${pts}`, '#ffb08e', 19);
        updateHUD();
      }
      return;
    }

    if (hp.type === 'pearl') {
      const idx = state.pearls.findIndex((p) => p.id === hp.entityId);
      if (idx !== -1) {
        const pearl = state.pearls[idx];
        state.pearls.splice(idx, 1);
        const timeGain = state.mode === 'blitz' ? 6 : 5;
        state.tideTime = Math.min(state.tideMax, state.tideTime + timeGain);
        state.overdriveTimer = Math.max(state.overdriveTimer, 6.5);
        state.score += 300;
        state.hitstop = 0.04;
        state.flashAlpha = 0.2;
        state.flashColor = '#ffeaa4';
        AudioEngine.playPearlHit();
        spawnParticles(pearl.x, pearl.y, 22, '#fff2bc', 250, Math.PI * 2, 0, 4);
        spawnRing(pearl.x, pearl.y, '#ffe899', 82);
        spawnPopup(pearl.x, pearl.y - 18, `+${timeGain}s · GOLD WIND!`, '#fff2b0', 20);
        updateHUD();
      }
      return;
    }

    const rod = state.rods[hp.rod];
    if (!rod) return;

    if (rod.snappedTimer > 0) {
      AudioEngine.playCableSnap();
      twangColumnCable(rod.index, 10);
      spawnPopup(rod.x, BEAM_Y - 10, 'RE-RIG PULLEY!', '#ffad87', 13);
      return;
    }

    if (rod.locked) {
      AudioEngine.playTick(680);
      spawnRing(rod.x, BEAM_Y + BEAM_H * 0.5, '#7debc2', 36);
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
        twangColumnCable(rod.index, 11);
        state.shakeMag = Math.max(state.shakeMag, 4.5);
        state.hitstop = 0.025;
        spawnParticles(rod.x, BEAM_Y, 14, '#f7b25a', 190, Math.PI, -Math.PI / 2, 3.6);
      } else {
        AudioEngine.playReelBack();
        twangColumnCable(rod.index, 7);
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
          twangColumnCable(rod.index, 6 + diff * 1.5);
          spawnParticles(rod.x, BEAM_BOTTOM + 4, 8 + diff * 3, '#72e3d4', 150, Math.PI, Math.PI / 2, 3.2);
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
        twangColumnCable(rod.index, 7);
        spawnParticles(rod.x, BEAM_BOTTOM + 4, 9, '#72e3d4', 150, Math.PI, Math.PI / 2, 3.2);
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
        twangColumnCable(rod.index, 9);
        spawnSnapTether(rod.x, FRAME_Y - 1, rod.x, BEAM_Y + BEAM_H * 0.5, 16, '#f5d896', 0.36);
        spawnParticles(rod.x, BEAM_Y + BEAM_H * 0.5, 10, '#f5d896', 140, Math.PI * 2, 0, 2.6);
      }
    }

    if (changed) {
      checkRodMatch(rod, effectY);
    }
  }

  function checkRodMatch(rod) {
    if (rod.locked) return;

    const val = rodValue(rod);
    const isBalanced = val === rod.target;
    const wasBalanced = rod.balanced;
    rod.balanced = isBalanced;

    // Column moved OUT of balance before ledger locked
    if (wasBalanced && !isBalanced) {
      if (val > rod.target) {
        state.waveMistakes++;
        spawnPopup(rod.x, MEDALLION_Y + 46, 'OVER!', '#ff9d7a', 14);
      } else {
        spawnPopup(rod.x, MEDALLION_Y + 46, 'UNBALANCED', '#ffd594', 13);
      }
      updateHUD();
      return;
    }

    if (!isBalanced) {
      if (val > rod.target) {
        state.waveMistakes++;
        spawnPopup(rod.x, MEDALLION_Y + 46, 'OVER!', '#ff9d7a', 14);
      }
      return;
    }

    // Ignore duplicate calls if already balanced
    if (wasBalanced) return;

    // IMMEDIATE FEEDBACK: Column is now balanced (stays movable until ENTIRE ledger matches!)
    rod.lockFlash = 1.0;
    rod.lockTime = 0;
    state.tutorialHintActive = false;

    const isSurge = rod.index === state.surgeRod;
    if (!rod.scoredOnce) {
      rod.scoredOnce = true;
      state.combo = Math.min(12, state.combo + 1);
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.comboTimer = 5.4;

      const mult = (state.overdriveTimer > 0 ? 2 : 1) * (isSurge ? 2 : 1);
      const basePts = 100 + rod.target * 15;
      const pts = basePts * state.combo * mult;
      state.score += pts;

      if (state.combo >= 3) {
        state.overdriveTimer = Math.max(state.overdriveTimer, 4.2);
      }

      if (isSurge) {
        const open = state.rods.filter((r) => rodValue(r) !== r.target).map((r) => r.index);
        state.surgeRod = open.length ? open[Math.floor(Math.random() * open.length)] : -1;
      }

      const tag = isSurge ? `SURGE +${pts}` : `BALANCED +${pts}`;
      spawnPopup(rod.x, MEDALLION_Y - 12, tag, isSurge ? '#ffe685' : '#90ffda', isSurge ? 19 : 17);
    } else {
      spawnPopup(rod.x, MEDALLION_Y - 12, 'BALANCED ✓', '#90ffda', 16);
    }

    state.hitstop = 0.032;
    state.shakeMag = Math.max(state.shakeMag, 4.5);
    AudioEngine.playLockChime(Math.max(0, state.combo - 1));

    spawnParticles(rod.x, MEDALLION_Y, 16, '#ffe59c', 220, Math.PI * 2, 0, 3.8);
    spawnParticles(rod.x, BEAM_Y + BEAM_H * 0.5, 14, '#6cf0c6', 190, Math.PI * 2, 0, 3.4);
    spawnRing(rod.x, MEDALLION_Y, isSurge ? '#ffe280' : '#6cf0c6', 64);

    updateHUD();

    // Require EVERY necessary column to match simultaneously before the LEDGER locks!
    if (state.rods.every((r) => rodValue(r) === r.target)) {
      triggerGrandReckoning();
    }
  }

  function startLevel(levelId) {
    const id = clamp(levelId, 1, LEVELS.length);
    if (id > state.progress.unlocked) {
      AudioEngine.playTick(180);
      return;
    }
    const lvl = LEVELS[id - 1];
    state.selectedLevel = id;
    state.mode = lvl.mode;
    applyColumnLayout(lvl.cols);
    startNewGame(lvl.mode);
    state.wave = id;
    state.rods = lvl.targets.map((t, i) => createRod(i, t));
    if (lvl.scramble > 0) {
      const idxs = Array.from({ length: NUM_RODS }, (_, k) => k).sort(() => Math.random() - 0.5).slice(0, lvl.scramble);
      for (const idx of idxs) {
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
    state.tideMax = lvl.time;
    state.tideTime = lvl.time;
    state.gust.phase = lvl.gust === 'storm' ? 'warning' : 'calm';
    state.gust.timer = lvl.gust === 'calm' ? 30 : lvl.gust === 'light' ? 12 : lvl.gust === 'normal' ? 7 : lvl.gust === 'brisk' ? 5 : 2.6;
    state.gust.duration = state.gust.timer;
    state.gust.strength = lvl.gust === 'storm' ? 0.2 : 0;
    state.surgeRod = lvl.id >= 3 ? Math.floor(Math.random() * NUM_RODS) : -1;
    resetDockTokens();
    updateHUD();
  }

  function refreshProgressUI() {
    levelCards.forEach((card) => {
      const id = parseInt(card.dataset.level, 10);
      const isUnlocked = id <= state.progress.unlocked;
      const isDone = state.progress.completed.includes(id);
      const isActive = id === state.selectedLevel;
      card.classList.toggle('locked', !isUnlocked);
      card.classList.toggle('completed', isDone);
      card.classList.toggle('active', isActive && isUnlocked);
      const st = document.getElementById(`lvlStatus${id}`);
      if (st) {
        st.textContent = isDone ? 'COMPLETED ✓' : isUnlocked ? 'UNLOCKED' : 'LOCKED';
      }
    });
    if (levelsProgressText) {
      levelsProgressText.textContent = `${state.progress.completed.length} / ${LEVELS.length} COMPLETED`;
    }
    const sel = LEVELS[state.selectedLevel - 1] || LEVELS[0];
    if (levelsPlayBtn) levelsPlayBtn.textContent = `PLAY LEVEL ${sel.id}`;
    if (selectedModePill) {
      selectedModePill.innerHTML = `SELECTED: <strong>LVL ${sel.id} · ${sel.name.toUpperCase()} (${sel.diff})</strong>`;
    }
    titleBestVal.textContent = loadBest(sel.mode).toLocaleString();
  }

  function triggerLevelComplete() {
    const id = state.selectedLevel;
    const isFinal = id >= LEVELS.length;

    if (!state.progress.completed.includes(id)) {
      state.progress.completed.push(id);
    }
    if (!isFinal && state.progress.unlocked < id + 1) {
      state.progress.unlocked = id + 1;
    }
    saveProgress(state.progress);
    refreshProgressUI();

    state.phase = 'gameover';
    state.harpoon = null;
    state.drag = null;
    const prevBest = loadBest(state.mode);
    const isNewBest = state.score > prevBest;
    if (isNewBest) {
      saveBest(state.mode, state.score);
      state.best = state.score;
    }

    goBadge.textContent = isFinal ? 'CAMPAIGN COMPLETE · VICTORY' : `LEVEL ${id} COMPLETE ✓`;
    goHeading.textContent = isFinal ? 'FINAL LEDGER SEALED!' : `LEVEL ${id + 1} UNLOCKED!`;
    goScore.textContent = state.score.toLocaleString();
    goBest.textContent = state.best.toLocaleString();
    goWave.textContent = `${id}/${LEVELS.length}`;
    goCombo.textContent = `×${state.maxCombo}`;
    newBestBanner.classList.toggle('hidden', !isNewBest);
    if (nextLevelBtn) {
      nextLevelBtn.classList.toggle('hidden', isFinal);
      if (!isFinal) nextLevelBtn.textContent = `PLAY LEVEL ${id + 1} →`;
    }

    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.remove('hidden');
    AudioEngine.playGrandReckoning();
  }

  function triggerVictory() {
    triggerLevelComplete();
  }

  function triggerGrandReckoning() {
    state.phase = 'wave_clear';
    state.waveClearTimer = (state.mode === 'storm' && state.wave >= 3) ? 2.1 : 1.6;
    state.crabs = [];
    state.drag = null;

    // Now lock ALL columns simultaneously as the Target Ledger seals shut!
    for (const r of state.rods) {
      r.locked = true;
      r.balanced = true;
      r.lockFlash = 1.0;
      twangColumnCable(r.index, 11);
      spawnParticles(r.x, MEDALLION_Y, 12, '#ffe899', 180, Math.PI * 2, 0, 3.4);
      spawnRing(r.x, BEAM_Y + BEAM_H * 0.5, '#7effcf', 52);
    }

    const safeTokens = state.dockTokens.filter((tk) => !tk.falling && tk.respawn <= 0).length;
    const perfectBonus = state.waveMistakes === 0 ? 350 + state.wave * 75 : 0;
    const tideBonus = Math.round(state.tideTime * 12);
    const tokenBonus = state.mode === 'storm' ? safeTokens * 100 : 0;
    const finalBonus = (state.mode === 'storm' && state.wave >= 3) ? 1000 : 0;
    const waveBonus = 250 * state.wave + perfectBonus + tokenBonus + finalBonus + (state.mode === 'voyage' || state.mode === 'storm' ? tideBonus : 0);
    state.score += waveBonus;

    if (state.mode === 'blitz') {
      state.tideTime = Math.min(state.tideMax, state.tideTime + 4.5);
    }

    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.mode, state.best);
    }

    state.flashAlpha = 0.34;
    state.flashColor = '#ffebb0';
    state.shakeMag = Math.max(state.shakeMag, 9.5);
    AudioEngine.playGrandReckoning();

    const cx = STAGE_W * 0.5;
    const cy = BEAM_Y + BEAM_H * 0.5;
    spawnRing(cx, cy, '#ffe59c', 290);
    spawnParticles(cx, cy, 54, '#ffe082', 360, Math.PI * 2, 0, 4.6);
    spawnParticles(cx, cy, 32, '#6cf0c6', 280, Math.PI * 2, 0, 3.9);
    const titleMsg = finalBonus > 0 ? `FINAL LEDGER SEALED! +${waveBonus}` : `LEDGER LOCKED! +${waveBonus}`;
    spawnPopup(cx, BEAM_Y - 38, titleMsg, '#fff2bd', 25);
    if (perfectBonus > 0) {
      spawnPopup(cx, BEAM_Y - 6, `CLEAN BALANCE +${perfectBonus}`, '#8affda', 17);
    } else if (tokenBonus > 0) {
      spawnPopup(cx, BEAM_Y - 6, `TOKENS SAFE ×${safeTokens} (+${tokenBonus})`, '#ffe899', 16);
    }
    updateHUD();
  }

  // ---------- Spawners ----------
  let entitySeq = 1;

  function spawnCrab() {
    if (state.mode === 'training' || state.mode === 'blitz' || (state.mode === 'voyage' && state.wave < 2)) return;
    if (state.crabs.length >= Math.min(3, 1 + Math.floor(state.wave / 3))) return;

    const occupied = new Set(state.crabs.map((c) => c.rod));
    const candidates = state.rods
      .filter((r) => !occupied.has(r.index))
      .sort((a, b) => Number(b.balanced) - Number(a.balanced));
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

  // ---------- Input Handling ----------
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

  function getDockLayout(t = state.time) {
    const bobL = Math.sin(t * 0.9) * 6;
    const bobR = Math.sin(t * 0.8 + 1.8) * 6;
    const bobSubL = Math.sin(t * 1.1 + 0.7) * 5;
    const bobSubR = Math.sin(t * 1.05 + 2.9) * 5;
    return {
      leftMain: { x: FRAME_X - 186, y: FRAME_Y + 98 + bobL, w: 138 },
      rightMain: { x: FRAME_X + FRAME_W + 46, y: FRAME_Y + 86 + bobR, w: 144 },
      subLeft: { x: FRAME_X - 240, y: FRAME_Y + 268 + bobSubL, w: 114 },
      subRight: { x: FRAME_X + FRAME_W + 102, y: FRAME_Y + 276 + bobSubR, w: 118 },
    };
  }

  function getDockTokenWorldPos(tk, layout = getDockLayout()) {
    const d = layout[tk.dock];
    const bob = Math.sin(state.time * 2.3 + tk.phase) * 3.5;
    return {
      x: d.x + tk.xLocal,
      y: d.y - 16 + bob + (tk.falling ? tk.fallY : 0),
    };
  }

  function resetDockTokens() {
    const storm = state.mode === 'storm';
    for (const tk of state.dockTokens) {
      tk.xLocal = tk.homeX;
      tk.vx = 0;
      tk.tethered = 0;
      tk.falling = false;
      tk.fallVy = 0;
      tk.fallY = 0;
      tk.fallAlpha = 1;
      tk.respawn = 0;
      // In Storm Dock, lower-right balcony's inner rail opens up & left dock outer edge exposes!
      if (tk.dock === 'subRight') {
        tk.guardL = !storm;
        tk.guardR = true;
      } else if (tk.dock === 'leftMain') {
        tk.guardL = !storm;
        tk.guardR = false;
      }
    }
  }

  function rescueDockToken(tk) {
    if (!tk || tk.falling || tk.respawn > 0) return false;
    const layout = getDockLayout();
    const pos = getDockTokenWorldPos(tk, layout);
    const d = layout[tk.dock];
    const homeWorldX = d.x + tk.homeX;

    // Animated snapping winch tether pulling the token back to safety!
    spawnSnapTether(homeWorldX, d.y - 4, pos.x, pos.y, 18, '#8effd2', 0.45);
    twangColumnCable(tk.dock.includes('left') || tk.dock === 'subLeft' ? 0 : NUM_RODS - 1, 7);

    tk.xLocal = tk.homeX;
    tk.vx = 0;
    tk.tethered = 5.0; // securely tethered through remainder of gust
    state.score += 120;
    state.tideTime = Math.min(state.tideMax, state.tideTime + 2.0);
    AudioEngine.playTokenSave();
    spawnParticles(pos.x, pos.y, 12, '#8effd2', 170, Math.PI * 2, 0, 3.0);
    spawnRing(pos.x, pos.y, '#8effd2', 36);
    spawnPopup(pos.x, pos.y - 18, 'SAVED +120', '#96ffda', 14);
    updateHUD();
    return true;
  }

  function handleTokenLost(tk, dockLayout) {
    tk.falling = true;
    tk.fallVy = -36;
    const pos = getDockTokenWorldPos(tk, dockLayout);
    state.combo = 0;
    state.waveMistakes++;
    state.score = Math.max(0, state.score - 75);
    state.tideTime = Math.max(0.2, state.tideTime - 2.5);
    state.shakeMag = Math.max(state.shakeMag, 4.5);
    state.flashAlpha = Math.max(state.flashAlpha, 0.14);
    state.flashColor = '#ff8b6b';
    AudioEngine.playTokenLost();
    spawnParticles(pos.x, pos.y, 12, '#ff9d7a', 145, Math.PI * 2, 0, 2.8);
    spawnRing(pos.x, pos.y, '#ff8d6b', 34);
    spawnPopup(pos.x, pos.y - 14, 'LOST −75 · −2.5s', '#ff9d80', 14);
    updateHUD();
  }

  function resolveRodBeadConstraints(rod) {
    const hMinY = HEAVEN_TOP + BEAD_RY_HEAVEN;
    const hMaxY = BEAM_Y - BEAD_RY_HEAVEN - 2;
    const eMinY = BEAM_BOTTOM + BEAD_RY_EARTH + 2;
    const eMaxY = EARTH_BOTTOM - BEAD_RY_EARTH;
    const minGap = BEAD_RY_EARTH * 2 + 2; // 38px exact physical bead clearance

    // Heaven bead vs top wooden frame & reckoning beam top edge
    if (rod.heavenY < hMinY) {
      rod.heavenY = hMinY;
      if (rod.heavenVel < -40) rod.heavenSquash = Math.max(rod.heavenSquash, 0.14);
      rod.heavenVel = Math.max(0, -rod.heavenVel * 0.15);
    } else if (rod.heavenY > hMaxY) {
      rod.heavenY = hMaxY;
      if (rod.heavenVel > 40) rod.heavenSquash = Math.max(rod.heavenSquash, 0.18);
      rod.heavenVel = Math.min(0, -rod.heavenVel * 0.15);
    }

    // First pass (top-down): prevent Earth beads from crossing beam bottom or overlapping above neighbor
    for (let i = 0; i < EARTH_COUNT; i++) {
      const floor = i === 0 ? eMinY : rod.earthY[i - 1] + minGap;
      if (rod.earthY[i] < floor) {
        if (Math.abs(rod.earthVel[i]) > 60) rod.earthSquash[i] = Math.max(rod.earthSquash[i], 0.12);
        rod.earthY[i] = floor;
        rod.earthVel[i] = Math.max(0, -rod.earthVel[i] * 0.12);
      }
    }

    // Second pass (bottom-up): prevent Earth beads from crossing frame bottom or overlapping below neighbor
    for (let i = EARTH_COUNT - 1; i >= 0; i--) {
      const ceil = i === EARTH_COUNT - 1 ? eMaxY : rod.earthY[i + 1] - minGap;
      if (rod.earthY[i] > ceil) {
        if (Math.abs(rod.earthVel[i]) > 60) rod.earthSquash[i] = Math.max(rod.earthSquash[i], 0.12);
        rod.earthY[i] = ceil;
        rod.earthVel[i] = Math.min(0, -rod.earthVel[i] * 0.12);
      }
    }
  }

  function rescueMostEndangeredToken() {
    let best = null;
    let bestScore = -1;
    for (const tk of state.dockTokens) {
      if (tk.falling || tk.respawn > 0 || tk.tethered > 0) continue;
      const distEdge = state.gust.dir > 0 ? tk.maxX - tk.xLocal : tk.xLocal - tk.minX;
      const isExposed = state.gust.dir > 0 ? !tk.guardR : !tk.guardL;
      const risk = (isExposed ? 100 : 10) + (180 - Math.max(0, distEdge)) + Math.abs(tk.vx) * 2;
      if (risk > bestScore) {
        bestScore = risk;
        best = tk;
      }
    }
    if (best) return rescueDockToken(best);
    return false;
  }

  function getHoverTarget(sx, sy) {
    // 0. Check lightweight dock tokens first so players can rescue them cleanly!
    const layout = getDockLayout();
    for (const tk of state.dockTokens) {
      if (tk.falling || tk.respawn > 0) continue;
      const pos = getDockTokenWorldPos(tk, layout);
      if (Math.hypot(sx - pos.x, sy - pos.y) <= 22) {
        return { type: 'dock_token', tokenId: tk.id, x: pos.x, y: pos.y };
      }
    }

    // 1. Check interactive Master Left/Right Winch Drums
    const leftMaster = { x: FRAME_X - 18, y: FRAME_Y - 16 };
    if (Math.hypot(sx - leftMaster.x, sy - leftMaster.y) <= 22) {
      return { type: 'master_winch', side: 'left', rod: state.selectedRod };
    }
    const rightMaster = { x: FRAME_X + FRAME_W + 18, y: FRAME_Y - 16 };
    if (Math.hypot(sx - rightMaster.x, sy - rightMaster.y) <= 22) {
      return { type: 'master_winch', side: 'right', rod: state.selectedRod };
    }

    // 2. Check interactive per-column Top Winch Pulley Drums
    for (let i = 0; i < NUM_RODS; i++) {
      if (Math.hypot(sx - ROD_XS[i], sy - (FRAME_Y - 1)) <= 16) {
        return { type: 'col_pulley', rod: i };
      }
    }

    // 3. Clickable inlaid column footer plaques (inspect numerical column!)
    const py = FRAME_Y + FRAME_H + 1;
    for (let i = 0; i < NUM_RODS; i++) {
      if (Math.abs(sx - ROD_XS[i]) <= 39 && sy >= py - 2 && sy <= py + 23) {
        return { type: 'inspect_plaque', rod: i };
      }
    }

    // 4. Collectibles & hazards
    for (const p of state.pearls) {
      if (Math.hypot(sx - p.x, sy - p.y) <= p.r + 18) {
        return { type: 'pearl', entityId: p.id, x: p.x, y: p.y, rod: findNearestRod(p.x) };
      }
    }
    for (const c of state.crabs) {
      if (Math.hypot(sx - c.x, sy - c.y) <= 28) {
        return { type: 'crab', entityId: c.id, x: c.x, y: c.y, rod: c.rod };
      }
    }

    const rodIdx = findNearestRod(sx);
    const rod = state.rods[rodIdx];
    if (!rod || Math.abs(sx - rod.x) > ROD_SPACING * 0.48) return null;

    if (sy >= HEAVEN_TOP - 28 && sy <= BEAM_Y + 4) {
      return { type: 'heaven', rod: rodIdx };
    }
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

    const hit = getHoverTarget(sx, sy);

    // Rescue exposed lightweight dock token directly on click!
    if (hit && hit.type === 'dock_token') {
      const tk = state.dockTokens.find((t) => t.id === hit.tokenId);
      if (tk) rescueDockToken(tk);
      return;
    }

    // Interactive Master Winch Drums (Left = hoist +1 on active col, Right = slack/clear active col)
    if (hit && hit.type === 'master_winch') {
      state.winchAngle += hit.side === 'left' ? 1.8 : -1.8;
      if (hit.side === 'left') {
        AudioEngine.playWinchRatchet(true);
        stepRodValue(state.selectedRod, 1);
      } else {
        AudioEngine.playWinchRatchet(false);
        fireHarpoon({ type: 'clear', rod: state.selectedRod });
      }
      return;
    }

    // Interactive Per-Column Top Winch Pulleys (Click = re-rig/stabilize cable OR hoist +1, R-Click = unwind -1)
    if (hit && hit.type === 'col_pulley') {
      state.selectedRod = hit.rod;
      const rod = state.rods[hit.rod];
      state.colPulleyAngles[hit.rod] += isRightClick ? -1.8 : 1.8;
      twangColumnCable(hit.rod, 8.5);
      if (rod && (rod.snappedTimer > 0 || rod.unstableTimer > 0)) {
        repairColumnCable(hit.rod);
        return;
      }
      AudioEngine.playWinchRatchet(!isRightClick);
      stepRodValue(hit.rod, isRightClick ? -1 : 1);
      return;
    }

    // Interactive Per-Column Footer Plaque (click to inspect numerical column details)
    if (hit && hit.type === 'inspect_plaque') {
      state.selectedRod = hit.rod;
      state.inspectCol = state.inspectCol === hit.rod ? -1 : hit.rod;
      AudioEngine.playTick(state.inspectCol >= 0 ? 520 : 340);
      return;
    }

    const rodIdx = findNearestRod(sx);
    state.selectedRod = rodIdx;

    if (isRightClick) {
      fireHarpoon({ type: 'earth_down', rod: rodIdx });
      return;
    }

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
      const newCount = idx < rod.earthActive ? idx : idx + 1;
      fireHarpoon({ type: 'earth_set', rod: hit.rod, index: idx, newCount });
      return;
    }
    fireHarpoon({ type: 'earth_up', rod: hit.rod });
  }

  function repairColumnCable(rodIdx) {
    const rod = state.rods[rodIdx];
    if (!rod) return false;
    const wasSnapped = rod.snappedTimer > 0;
    const wasUnstable = rod.unstableTimer > 0;
    if (!wasSnapped && !wasUnstable) return false;

    rod.snappedTimer = 0;
    rod.unstableTimer = 0;
    rod.cableWear = 0;
    state.colPulleyAngles[rodIdx] += 2.6;
    twangColumnCable(rodIdx, 10);
    spawnSnapTether(rod.x, FRAME_Y - 1, rod.x, FRAME_Y + FRAME_H - 2, 12, '#8effd2', 0.36);
    AudioEngine.playWinchRatchet(true);
    AudioEngine.playTokenSave();
    state.score += wasSnapped ? 110 : 75;
    spawnPopup(rod.x, FRAME_Y + 26, wasSnapped ? 'RE-RIGGED!' : 'STABILIZED!', '#8effd2', 14);
    updateHUD();
    return true;
  }

  function stepRodValue(rodIdx, delta) {
    const rod = state.rods[rodIdx];
    if (!rod || rod.locked) {
      AudioEngine.playTick(680);
      return;
    }
    if (rod.snappedTimer > 0) {
      AudioEngine.playCableSnap();
      twangColumnCable(rodIdx, 11);
      spawnPopup(rod.x, BEAM_Y - 10, 'CABLE SNAPPED!', '#ff9c7d', 13);
      return;
    }
    const next = clamp(rodValue(rod) + delta, 0, 9);
    if (next === rodValue(rod)) {
      AudioEngine.playTick(180);
      return;
    }
    const nextH = next >= 5;
    const nextE = next % 5;
    const hChanged = nextH !== rod.heavenActive;
    rod.heavenActive = nextH;
    rod.earthActive = nextE;
    if (hChanged) {
      rod.heavenVel = nextH ? 400 : -400;
      rod.heavenSquash = 0.25;
      AudioEngine.playHeavenSlam();
    } else if (delta > 0) {
      rod.earthVel[Math.max(0, nextE - 1)] = -380;
      rod.earthSquash[Math.max(0, nextE - 1)] = 0.22;
      AudioEngine.playEarthClack(1);
    } else {
      rod.earthVel[Math.min(EARTH_COUNT - 1, nextE)] = 300;
      rod.earthSquash[Math.min(EARTH_COUNT - 1, nextE)] = 0.16;
      AudioEngine.playReelBack();
    }
    state.colPulleyAngles[rodIdx] = (state.colPulleyAngles[rodIdx] || 0) + (delta > 0 ? 0.9 : -0.9);
    state.carriageRecoil = 6;
    checkRodMatch(rod);
    updateHUD();
  }

  function triggerCableSnapFeedback(rodIdx, x, y, interrupt = true) {
    const rod = state.rods[rodIdx];
    if (rod && interrupt) {
      rod.snappedTimer = Math.max(rod.snappedTimer, 3.0);
      rod.unstableTimer = 0;
      rod.cableWear = 0;
    }
    AudioEngine.playCableSnap();
    twangColumnCable(rodIdx, 14.5);
    state.shakeMag = Math.max(state.shakeMag, 6.2);
    spawnSnapTether(state.carriageX, RAIL_Y - 22, x, y, 28, '#ffae7d', 0.54);
    spawnSnapTether(x, FRAME_Y - 1, x, y, 18, '#ffe694', 0.44);
    spawnParticles(x, y, 14, '#ffd080', 200, Math.PI * 2, 0, 3.1);
    spawnRing(x, y, '#ffae7d', 46);
    spawnPopup(x, y - 22, interrupt ? 'SNAPPED! REPOSITION' : 'SNAP!', '#ffba8a', 15);
  }

  function canTransferBead(srcIdx, dstIdx, kind) {
    if (srcIdx === dstIdx) return false;
    const src = state.rods[srcIdx];
    const dst = state.rods[dstIdx];
    if (!src || !dst || src.locked || dst.locked) return false;
    if (dst.snappedTimer > 0) return false;
    if (kind === 'heaven') {
      return src.heavenActive && !dst.heavenActive;
    }
    return src.earthActive > 0 && dst.earthActive < EARTH_COUNT;
  }

  function performValueTransfer(srcIdx, dstIdx, kind) {
    const src = state.rods[srcIdx];
    const dst = state.rods[dstIdx];
    if (!canTransferBead(srcIdx, dstIdx, kind)) return false;

    const valMoved = kind === 'heaven' ? 5 : 1;
    let fromY, toY;
    if (kind === 'heaven') {
      src.heavenActive = false;
      src.heavenVel = -340;
      dst.heavenActive = true;
      dst.heavenVel = 420;
      dst.heavenSquash = 0.28;
      fromY = heavenRestY(true);
      toY = heavenRestY(true);
    } else {
      src.earthActive--;
      dst.earthActive++;
      fromY = earthRestY(Math.max(0, src.earthActive), true);
      toY = earthRestY(Math.max(0, dst.earthActive - 1), true);
      dst.earthVel[dst.earthActive - 1] = -390;
      dst.earthSquash[dst.earthActive - 1] = 0.26;
    }

    // Visual arc transferring the exact value-labeled bead across cables!
    state.transfers.push({
      kind,
      x1: src.x,
      y1: fromY,
      x2: dst.x,
      y2: toY,
      life: 0.28,
      maxLife: 0.28,
    });

    spawnSnapTether(src.x, FRAME_Y - 1, dst.x, FRAME_Y - 1, 15, '#ffe588', 0.42);
    twangColumnCable(srcIdx, 9.5);
    twangColumnCable(dstIdx, 11.5);
    state.colPulleyAngles[srcIdx] -= 1.5;
    state.colPulleyAngles[dstIdx] += 1.5;
    AudioEngine.playTransfer();

    const dir = dstIdx > srcIdx ? '→' : '←';
    spawnPopup((src.x + dst.x) * 0.5, fromY - 22, `MOVE ${valMoved} ${dir}`, '#ffe994', 15);

    // Cross-node transfer bonus across the dual-node winch junction in 7-column mode!
    const crossedNodes = NUM_RODS >= 7 && ((srcIdx <= 2 && dstIdx >= 3) || (srcIdx >= 3 && dstIdx <= 2));
    if (crossedNodes) {
      state.score += 180;
      state.winchAngle += 2.2;
      spawnSnapTether((ROD_XS[2] + ROD_XS[3]) * 0.5, FRAME_Y - 8, dst.x, toY, 18, '#8effd2', 0.44);
      spawnPopup((src.x + dst.x) * 0.5, FRAME_Y + 52, 'CROSS-NODE +180!', '#8effd2', 14);
      if (src.snappedTimer > 0) src.snappedTimer = Math.max(0, src.snappedTimer - 2.0);
    }

    const rc = state.repositionChallenge;
    if (rc && rc.src === srcIdx && rc.dst === dstIdx) {
      state.repositionChallenge = null;
      state.score += 250;
      state.tideTime = Math.min(state.tideMax, state.tideTime + 3.0);
      src.unstableTimer = 0; src.cableWear = 0;
      dst.unstableTimer = 0; dst.cableWear = 0;
      spawnParticles((src.x + dst.x) * 0.5, fromY, 18, '#8effd2', 220, Math.PI * 2, 0, 3.4);
      spawnPopup((src.x + dst.x) * 0.5, FRAME_Y + 34, 'REPOSITION +250 · +3s!', '#8effd2', 16);
      AudioEngine.playLockChime(Math.min(7, state.combo + 1));
    } else if (src.snappedTimer > 0) {
      src.snappedTimer = Math.max(0, src.snappedTimer - 1.5);
    }

    checkRodMatch(src);
    checkRodMatch(dst);
    updateHUD();
    return true;
  }

  function applyDragSlide(sx, sy) {
    const d = state.drag;
    if (!d) return;
    const rod = state.rods[d.rod];
    if (!rod || rod.locked) return;

    const prevY = d.currY;
    d.currX = sx;
    d.currY = sy;
    if (Math.hypot(sx - d.startX, sy - d.startY) > 7) {
      d.moved = true;
    }
    if (!d.moved) return;

    // Detect cross-column horizontal reposition (preserving bead's exact value!)
    const hoverRod = findNearestRod(sx);
    d.targetRod = Math.abs(sx - ROD_XS[hoverRod]) <= ROD_SPACING * 0.52 ? hoverRod : d.rod;

    // While snapped, vertical movement is interrupted — players can still reposition sideways!
    if (rod.snappedTimer > 0) {
      d.overStretch = 0;
      return;
    }

    const dy = sy - prevY;
    state.colPulleyAngles[d.rod] = (state.colPulleyAngles[d.rod] || 0) + dy * 0.085;
    state.winchAngle += dy * 0.04;

    if (rod.unstableTimer > 0 && Math.abs(dy) > 0.5) {
      rod.cableWear += Math.abs(dy) * 0.0042;
      if (rod.cableWear >= 1) {
        const snapY = d.kind === 'heaven' ? rod.heavenY : rod.earthY[d.index];
        state.drag = null;
        canvas.style.cursor = 'crosshair';
        triggerCableSnapFeedback(rod.index, rod.x, snapY, true);
        return;
      }
    }

    if (d.kind === 'heaven') {
      const minY = heavenRestY(false);
      const maxY = heavenRestY(true);
      let clampedY = sy;
      let over = 0;
      if (sy < minY) {
        over = minY - sy;
        clampedY = minY - Math.min(28, over * 0.38);
      } else if (sy > maxY) {
        over = sy - maxY;
        clampedY = maxY + Math.min(28, over * 0.38);
      }
      d.overStretch = over;
      d.targetY = clampedY;

      if (over > 62) {
        const snapY = clampedY;
        state.drag = null;
        canvas.style.cursor = 'crosshair';
        triggerCableSnapFeedback(rod.index, rod.x, snapY);
        checkRodMatch(rod);
        updateHUD();
        return;
      }

      if (d.targetRod === d.rod) {
        const midY = (minY + maxY) * 0.5;
        const shouldBeActive = clampedY >= midY;
        if (shouldBeActive !== rod.heavenActive) {
          rod.heavenActive = shouldBeActive;
          rod.heavenSquash = 0.24;
          twangColumnCable(rod.index, shouldBeActive ? 8 : 5.5);
          if (shouldBeActive) {
            AudioEngine.playHeavenSlam();
            spawnParticles(rod.x, BEAM_Y, 10, '#f7b25a', 150, Math.PI, -Math.PI / 2, 3.0);
          } else {
            AudioEngine.playReelBack();
          }
          updateHUD();
        }
      }
    } else if (d.kind === 'earth') {
      const idx = d.index;
      const topLimit = earthRestY(idx, true);
      const botLimit = earthRestY(idx, false);
      let clampedY = sy;
      let over = 0;
      if (sy < topLimit) {
        over = topLimit - sy;
        clampedY = topLimit - Math.min(26, over * 0.38);
      } else if (sy > botLimit) {
        over = sy - botLimit;
        clampedY = botLimit + Math.min(26, over * 0.38);
      }
      d.overStretch = over;
      d.targetY = clampedY;

      if (over > 62) {
        const snapY = clampedY;
        state.drag = null;
        canvas.style.cursor = 'crosshair';
        triggerCableSnapFeedback(rod.index, rod.x, snapY);
        checkRodMatch(rod);
        updateHUD();
        return;
      }

      // Visually push/pull neighboring beads stacked along the same cable
      for (let i = 0; i < idx; i++) {
        const maxAllowed = clampedY - (idx - i) * EARTH_STEP;
        if (rod.earthY[i] > maxAllowed) {
          rod.earthY[i] = Math.max(earthRestY(i, true), maxAllowed);
          rod.earthVel[i] = 0;
        }
      }
      for (let i = idx + 1; i < EARTH_COUNT; i++) {
        const minAllowed = clampedY + (i - idx) * EARTH_STEP;
        if (rod.earthY[i] < minAllowed) {
          rod.earthY[i] = Math.min(earthRestY(i, false), minAllowed);
          rod.earthVel[i] = 0;
        }
      }

      if (d.targetRod === d.rod) {
        const midY = (topLimit + botLimit) * 0.5;
        let newCount = rod.earthActive;
        if (clampedY <= midY && idx >= rod.earthActive) {
          newCount = idx + 1;
        } else if (clampedY > midY && idx < rod.earthActive) {
          newCount = idx;
        }

        if (newCount !== rod.earthActive) {
          const diff = newCount - rod.earthActive;
          rod.earthActive = newCount;
          rod.earthSquash[idx] = 0.2;
          twangColumnCable(rod.index, 6.5);
          if (diff > 0) {
            AudioEngine.playEarthClack(diff);
            spawnParticles(rod.x, BEAM_BOTTOM + 4, 6 + diff * 2, '#72e3d4', 130, Math.PI, Math.PI / 2, 2.8);
          } else {
            AudioEngine.playReelBack();
          }
          updateHUD();
        }
      }
    }
  }

  function finishDrag() {
    const d = state.drag;
    if (!d) return;
    state.drag = null;

    const rod = state.rods[d.rod];
    if (!rod) return;

    if (!d.moved) {
      if (d.kind === 'heaven') {
        fireHarpoon({ type: 'heaven_toggle', rod: d.rod });
      } else {
        const idx = d.index;
        const newCount = idx < rod.earthActive ? idx : idx + 1;
        fireHarpoon({ type: 'earth_set', rod: d.rod, index: idx, newCount });
      }
      return;
    }

    // Attempt value-preserving cross-column transfer if released over another rod!
    if (d.targetRod !== d.rod) {
      if (performValueTransfer(d.rod, d.targetRod, d.kind)) {
        return;
      }
      // Rejected transfer → realistic snapping recoil back onto original cable!
      const ry = d.kind === 'heaven' ? rod.heavenY : rod.earthY[d.index];
      AudioEngine.playCableSnap();
      twangColumnCable(d.rod, 11);
      spawnSnapTether(ROD_XS[d.targetRod], ry, rod.x, ry, 22, '#ffae7d', 0.42);
      spawnPopup((rod.x + ROD_XS[d.targetRod]) * 0.5, ry - 18, 'NO SLOT!', '#ffb394', 13);
      return;
    }

    // Slight elastic twang if released under tension
    if (d.overStretch > 14) {
      const ry = d.kind === 'heaven' ? rod.heavenY : rod.earthY[d.index];
      twangColumnCable(d.rod, Math.min(12, d.overStretch * 0.25));
      spawnSnapTether(state.carriageX, RAIL_Y - 22, rod.x, ry, 14, '#ffe599', 0.34);
      AudioEngine.playCableSnap();
    }

    checkRodMatch(rod);
    updateHUD();
  }

  canvas.addEventListener('pointermove', (e) => {
    const pt = clientToStage(e.clientX, e.clientY);
    state.pointerStage = { x: pt.x, y: pt.y, inside: true };

    if (state.drag) {
      applyDragSlide(pt.x, pt.y);
      return;
    }

    if (state.phase === 'playing') {
      state.hoverTarget = getHoverTarget(pt.x, pt.y);
      const ht = state.hoverTarget;
      if (ht && (ht.type === 'col_pulley' || ht.type === 'master_winch' || ht.type === 'inspect_plaque')) {
        canvas.style.cursor = 'pointer';
      } else if (ht && (ht.type === 'heaven' || ht.type === 'earth_bead')) {
        canvas.style.cursor = 'grab';
      } else {
        canvas.style.cursor = 'crosshair';
      }
      const nearest = findNearestRod(pt.x);
      if (Math.abs(pt.x - ROD_XS[nearest]) <= ROD_SPACING * 0.56) {
        if (state.selectedRod !== nearest) {
          state.selectedRod = nearest;
          if (state.inspectCol >= 0) state.inspectCol = nearest;
          AudioEngine.playTick(280 + nearest * 24);
        }
      }
    }
  });

  canvas.addEventListener('pointerleave', () => {
    state.pointerStage.inside = false;
    if (!state.drag) state.hoverTarget = null;
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return;
    const pt = clientToStage(e.clientX, e.clientY);
    state.pointerStage = { x: pt.x, y: pt.y, inside: true };

    if (state.phase !== 'playing') return;
    AudioEngine.ensure();

    const hit = getHoverTarget(pt.x, pt.y);
    if (hit && (hit.type === 'heaven' || hit.type === 'earth_bead')) {
      const rod = state.rods[hit.rod];
      if (rod && !rod.locked) {
        flushPendingHarpoon();
        state.selectedRod = hit.rod;
        state.selectedBead = {
          kind: hit.type === 'heaven' ? 'heaven' : 'earth',
          index: hit.index ?? 0,
        };
        if (state.inspectCol >= 0) state.inspectCol = hit.rod;
        state.drag = {
          rod: hit.rod,
          kind: hit.type === 'heaven' ? 'heaven' : 'earth',
          index: hit.index ?? 0,
          startX: pt.x,
          startY: pt.y,
          currX: pt.x,
          currY: pt.y,
          targetY: hit.type === 'heaven' ? rod.heavenY : rod.earthY[hit.index ?? 0],
          moved: false,
          targetRod: hit.rod,
          overStretch: 0,
        };
        canvas.style.cursor = 'grabbing';
        return;
      }
    }

    handlePointerAction(pt.x, pt.y, false);
  });

  window.addEventListener('pointerup', () => {
    if (state.drag) {
      canvas.style.cursor = 'crosshair';
      finishDrag();
    }
  });

  window.addEventListener('pointercancel', () => {
    if (state.drag) {
      canvas.style.cursor = 'crosshair';
      state.drag = null;
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const pt = clientToStage(e.clientX, e.clientY);
    handlePointerAction(pt.x, pt.y, true);
  });

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();

    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'tab'].includes(key)) {
      e.preventDefault();
    }

    if (key === 'm') {
      AudioEngine.ensure();
      AudioEngine.toggleMute();
      return;
    }

    if (key === 'escape') {
      if (state.inspectCol >= 0) {
        state.inspectCol = -1;
        AudioEngine.playTick(320);
        return;
      }
      if (state.phase === 'playing' || state.phase === 'paused') togglePause();
      return;
    }

    if (key === 'p') {
      if (state.phase === 'playing' || state.phase === 'paused') togglePause();
      return;
    }

    if (key === 'r' && (state.phase === 'paused' || state.phase === 'gameover')) {
      startNewGame(state.mode);
      return;
    }

    if ((state.phase === 'menu' || state.phase === 'gameover') && (key === ' ' || key === 'enter')) {
      startNewGame(state.mode);
      return;
    }

    if (state.phase !== 'playing') return;
    AudioEngine.ensure();

    // Bead focus order: 0 = heaven(5), 1..4 = earth(0..3)
    const currSlot = state.selectedBead.kind === 'heaven' ? 0 : 1 + state.selectedBead.index;
    const setSlot = (slot) => {
      const clamped = clamp(slot, 0, EARTH_COUNT);
      state.selectedBead = clamped === 0
        ? { kind: 'heaven', index: 0 }
        : { kind: 'earth', index: clamped - 1 };
    };

    if (key === 'arrowleft' || key === 'a') {
      state.selectedRod = Math.max(0, state.selectedRod - 1);
      if (state.inspectCol >= 0) state.inspectCol = state.selectedRod;
      AudioEngine.playTick(280 + state.selectedRod * 24);
    } else if (key === 'arrowright' || key === 'd') {
      state.selectedRod = Math.min(NUM_RODS - 1, state.selectedRod + 1);
      if (state.inspectCol >= 0) state.inspectCol = state.selectedRod;
      AudioEngine.playTick(280 + state.selectedRod * 24);
    } else if (key === 'arrowup' || key === 'w') {
      if (e.shiftKey) {
        fireHarpoon({ type: 'heaven_toggle', rod: state.selectedRod });
      } else {
        setSlot(currSlot - 1);
        AudioEngine.playTick(420 - currSlot * 22);
      }
    } else if (key === 'arrowdown' || key === 's') {
      if (e.shiftKey) {
        fireHarpoon({ type: 'earth_down', rod: state.selectedRod });
      } else {
        setSlot(currSlot + 1);
        AudioEngine.playTick(320 + currSlot * 22);
      }
    } else if (key === ' ' || key === 'enter') {
      const crab = state.crabs.find((c) => c.rod === state.selectedRod);
      if (crab) {
        fireHarpoon({ type: 'crab', entityId: crab.id, x: crab.x, y: crab.y, rod: crab.rod });
      } else if (state.selectedBead.kind === 'heaven') {
        fireHarpoon({ type: 'heaven_toggle', rod: state.selectedRod });
      } else {
        const rod = state.rods[state.selectedRod];
        const idx = state.selectedBead.index;
        const newCount = idx < rod.earthActive ? idx : idx + 1;
        fireHarpoon({ type: 'earth_set', rod: state.selectedRod, index: idx, newCount });
      }
    } else if (key === '[') {
      const dst = Math.max(0, state.selectedRod - 1);
      if (performValueTransfer(state.selectedRod, dst, state.selectedBead.kind)) {
        state.selectedRod = dst;
        if (state.inspectCol >= 0) state.inspectCol = dst;
      } else {
        AudioEngine.playCableSnap();
        twangColumnCable(state.selectedRod, 8);
      }
    } else if (key === ']') {
      const dst = Math.min(NUM_RODS - 1, state.selectedRod + 1);
      if (performValueTransfer(state.selectedRod, dst, state.selectedBead.kind)) {
        state.selectedRod = dst;
        if (state.inspectCol >= 0) state.inspectCol = dst;
      } else {
        AudioEngine.playCableSnap();
        twangColumnCable(state.selectedRod, 8);
      }
    } else if (key === 'h') {
      state.colPulleyAngles[state.selectedRod] += 1.8;
      twangColumnCable(state.selectedRod, 8);
      AudioEngine.playWinchRatchet(true);
      stepRodValue(state.selectedRod, 1);
    } else if (key === 'u') {
      state.colPulleyAngles[state.selectedRod] -= 1.8;
      twangColumnCable(state.selectedRod, 8);
      AudioEngine.playWinchRatchet(false);
      stepRodValue(state.selectedRod, -1);
    } else if (key === 'i' || key === 'tab') {
      state.inspectCol = state.inspectCol === state.selectedRod ? -1 : state.selectedRod;
      AudioEngine.playTick(state.inspectCol >= 0 ? 520 : 340);
    } else if (key === 'g') {
      if (!rescueMostEndangeredToken()) AudioEngine.playTick(220);
    } else if (key === 'e' || key === 'q') {
      fireHarpoon({ type: 'clear', rod: state.selectedRod });
    } else if (key === '+' || key === '=') {
      stepRodValue(state.selectedRod, 1);
    } else if (key === '-' || key === '_') {
      stepRodValue(state.selectedRod, -1);
    } else if (key >= '1' && key <= '7') {
      const idx = parseInt(key, 10) - 1;
      if (idx < NUM_RODS) {
        state.selectedRod = idx;
        if (state.inspectCol >= 0) state.inspectCol = state.selectedRod;
        AudioEngine.playTick(280 + state.selectedRod * 24);
      }
    }
  });

  const MODE_LABELS = {
    training: 'TRAINING · 5-COL',
    voyage: 'VOYAGE · 5-COL',
    storm: 'STORM · 7-COL',
    blitz: 'BLITZ · 60s',
  };

  function refreshAllBests() {
    refreshProgressUI();
  }

  function showMenuScreen(target) {
    titleOverlay.classList.toggle('hidden', target !== 'home');
    levelsOverlay.classList.toggle('hidden', target !== 'levels');
    instructionsOverlay.classList.toggle('hidden', target !== 'instructions');
    settingsOverlay.classList.toggle('hidden', target !== 'settings');
    if (target === 'levels' || target === 'home') refreshProgressUI();
    AudioEngine.playTick(target === 'home' ? 360 : 480);
  }

  function syncSettingsUI() {
    settingSoundState.textContent = AudioEngine.muted ? 'OFF' : 'ON';
    settingSoundState.classList.toggle('off', AudioEngine.muted);
    settingShakeState.textContent = state.shakeEnabled ? 'ON' : 'OFF';
    settingShakeState.classList.toggle('off', !state.shakeEnabled);
  }

  levelCards.forEach((card) => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.level, 10);
      if (id > state.progress.unlocked) {
        AudioEngine.playTick(180);
        return;
      }
      state.selectedLevel = id;
      const lvl = LEVELS[id - 1];
      state.mode = lvl.mode;
      applyColumnLayout(lvl.cols);
      setupMenuPreview();
      refreshProgressUI();
      AudioEngine.playTick(440);
    });
  });

  openLevelsBtn.addEventListener('click', () => showMenuScreen('levels'));
  openInstructionsBtn.addEventListener('click', () => showMenuScreen('instructions'));
  openSettingsBtn.addEventListener('click', () => {
    syncSettingsUI();
    settingResetState.textContent = 'CLEAR';
    showMenuScreen('settings');
  });
  levelsBackBtn.addEventListener('click', () => showMenuScreen('home'));
  levelsPlayBtn.addEventListener('click', () => startLevel(state.selectedLevel));
  instructionsBackBtn.addEventListener('click', () => showMenuScreen('home'));
  settingsBackBtn.addEventListener('click', () => showMenuScreen('home'));

  settingSoundBtn.addEventListener('click', () => {
    AudioEngine.ensure();
    AudioEngine.toggleMute();
    syncSettingsUI();
  });

  settingShakeBtn.addEventListener('click', () => {
    state.shakeEnabled = !state.shakeEnabled;
    if (!state.shakeEnabled) state.shakeMag = 0;
    syncSettingsUI();
    AudioEngine.playTick(state.shakeEnabled ? 500 : 300);
  });

  settingResetBtn.addEventListener('click', () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.training);
      localStorage.removeItem(STORAGE_KEYS.voyage);
      localStorage.removeItem(STORAGE_KEYS.storm);
      localStorage.removeItem(STORAGE_KEYS.blitz);
      localStorage.removeItem(STORAGE_KEYS.progress);
    } catch (_) {}
    state.progress = { unlocked: 1, completed: [] };
    state.selectedLevel = 1;
    state.mode = 'training';
    state.best = 0;
    applyColumnLayout(5);
    setupMenuPreview();
    refreshProgressUI();
    settingResetState.textContent = 'DONE!';
    AudioEngine.playTick(260);
  });

  playBtn.addEventListener('click', () => startLevel(state.selectedLevel));
  muteBtn.addEventListener('click', () => {
    AudioEngine.ensure();
    AudioEngine.toggleMute();
  });
  pauseBtn.addEventListener('click', togglePause);
  resumeBtn.addEventListener('click', togglePause);
  restartFromPauseBtn.addEventListener('click', () => startLevel(state.selectedLevel));
  menuFromPauseBtn.addEventListener('click', returnToMenu);
  retryBtn.addEventListener('click', () => startLevel(state.selectedLevel));
  if (nextLevelBtn) {
    nextLevelBtn.addEventListener('click', () => startLevel(Math.min(LEVELS.length, state.selectedLevel + 1)));
  }
  menuFromGoBtn.addEventListener('click', () => {
    returnToMenu();
    showMenuScreen('levels');
  });

  // ---------- Resize ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    view.cw = Math.max(320, rect.width || window.innerWidth);
    view.ch = Math.max(320, rect.height || window.innerHeight);
    view.dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.round(view.cw * view.dpr);
    canvas.height = Math.round(view.ch * view.dpr);

    const topSafe = view.cw < 720 ? 90 : 76;
    const botSafe = view.cw < 720 ? 54 : 44;
    const availW = view.cw - 32;
    const availH = view.ch - topSafe - botSafe;

    view.scale = Math.min(availW / STAGE_W, availH / STAGE_H);
    view.offsetX = (view.cw - STAGE_W * view.scale) * 0.5;
    view.offsetY = topSafe + (availH - STAGE_H * view.scale) * 0.5;
  }
  window.addEventListener('resize', resize);

  // ---------- Update ----------
  function update(dt) {
    state.time += dt;

    // Cloud drift
    // Cloud drift (accelerates smoothly during wind gusts!)
    const gustPush = state.gust.strength * state.gust.dir;
    for (const c of state.clouds) {
      c.x += c.spd * dt;
      c.x += (c.spd + gustPush * (c.layer === 2 ? 0.14 : c.layer === 1 ? 0.08 : 0.04)) * dt;
      if (c.x > 1.24) c.x = -0.24;
      if (c.x < -0.24) c.x = 1.24;
    }

    // Wind ribbons
    for (const w of state.windStreaks) {
      w.x += w.spd * dt;
      w.x += (w.spd + gustPush * 0.34) * dt;
      if (w.x > 1.22) {
        w.x = -0.22;
        w.y = 0.08 + Math.random() * 0.78;
      }
      if (w.x < -0.22) {
        w.x = 1.22;
        w.y = 0.08 + Math.random() * 0.78;
      }
    }

    // Sunlit pollen motes
    for (const m of state.motes) {
      m.x += m.vx * dt;
      m.x += (m.vx + gustPush * 0.18) * dt;
      m.y += m.vy * dt + Math.sin(state.time * 1.6 + m.phase) * 0.004 * dt;
      if (m.x > 1.05) m.x = -0.05;
      if (m.x < -0.05) m.x = 1.05;
      if (m.y < -0.05) m.y = 1.05;
    }

    // Gliding Sky-Whales
    for (const wh of state.whales) {
      wh.x += wh.spd * wh.dir * dt;
      if (wh.dir > 0 && wh.x > 1.28) wh.x = -0.28;
      if (wh.dir < 0 && wh.x < -0.28) wh.x = 1.28;
    }

    // Shake, flash, recoil decay
    state.shakeMag = Math.max(0, state.shakeMag - dt * 28);
    state.flashAlpha = Math.max(0, state.flashAlpha - dt * 0.9);
    state.carriageRecoil = Math.max(0, state.carriageRecoil - dt * 52);

    // Smooth harpoon winch carriage + rotating rail wheels
    state.prevCarriageX = state.carriageX;
    const targetCX = ROD_XS[state.selectedRod];
    state.carriageX = lerp(state.carriageX, targetCX, 1 - Math.exp(-20 * dt));
    const dxCarriage = state.carriageX - state.prevCarriageX;
    state.wheelAngle += dxCarriage * 0.09;

    // Spin overhead winch pulleys gently in wind, faster when harpoon active!
    state.winchAngle += (state.harpoon ? (state.harpoon.phase === 'extend' ? 14 : -13) : 0.45 + state.gust.strength * state.gust.dir * 3.8) * dt;

    // Per-column unstable & snapped winch cable timers
    if (state.phase === 'playing') {
      for (const rod of state.rods) {
        if (rod.snappedTimer > 0) {
          rod.snappedTimer = Math.max(0, rod.snappedTimer - dt);
          if (rod.snappedTimer === 0) {
            twangColumnCable(rod.index, 6);
            AudioEngine.playWinchRatchet(true);
            spawnPopup(rod.x, FRAME_Y + 26, 'CABLE READY', '#9effda', 12);
          }
        }
        if (rod.unstableTimer > 0) {
          rod.unstableTimer = Math.max(0, rod.unstableTimer - dt);
          if (state.gust.phase === 'active') {
            rod.cableWear += dt * 0.24;
            if (rod.cableWear >= 1) {
              triggerCableSnapFeedback(rod.index, rod.x, BEAM_Y + BEAM_H * 0.5, true);
            }
          }
        }
      }

      // Spawn Unstable Cable obstacle (Voyage Wave 2+ and all Storm waves)
      if ((state.mode === 'voyage' && state.wave >= 2) || state.mode === 'storm') {
        state.unstableTimerSpawn -= dt;
        if (state.unstableTimerSpawn <= 0) {
          const maxUnstable = state.mode === 'storm' ? (state.wave >= 3 ? 3 : 2) : state.wave >= 5 ? 2 : 1;
          const currUnstable = state.rods.filter((r) => r.unstableTimer > 0 || r.snappedTimer > 0).length;
          if (currUnstable < maxUnstable) {
            const open = state.rods.filter((r) => !r.locked && r.unstableTimer <= 0 && r.snappedTimer <= 0);
            if (open.length) {
              const pick = open[Math.floor(Math.random() * open.length)];
              pick.unstableTimer = state.mode === 'storm' ? 8.2 : 10.5;
              pick.cableWear = state.mode === 'storm' ? 0.24 : 0.12;
              twangColumnCable(pick.index, 9);
              AudioEngine.playGustWarning();
              spawnPopup(pick.x, FRAME_Y + 24, 'UNSTABLE!', '#ffbc82', 13);
            }
          }
          state.unstableTimerSpawn = state.mode === 'storm'
            ? Math.max(4.6, 8.8 - state.wave * 0.6) + Math.random() * 1.5
            : Math.max(6.5, 11.5 - state.wave * 0.6) + Math.random() * 2;
        }
      }

      // Spawn Repositioning Challenge (Voyage Wave 3+)
      if (state.repositionChallenge) {
        state.repositionChallenge.timer -= dt;
        if (state.repositionChallenge.timer <= 0) state.repositionChallenge = null;
      } else if ((state.mode === 'voyage' && state.wave >= 3) || state.mode === 'storm') {
        state.challengeTimer -= dt;
        if (state.challengeTimer <= 0) {
          const srcs = state.rods.filter((r) => !r.locked && r.earthActive > 0 && r.snappedTimer <= 0);
          const dsts = state.rods.filter((r) => !r.locked && r.earthActive < EARTH_COUNT && r.snappedTimer <= 0);
          if (srcs.length && dsts.length) {
            const s = srcs[Math.floor(Math.random() * srcs.length)];
            const validDsts = dsts.filter((d) => d.index !== s.index);
            if (validDsts.length) {
              const d = validDsts[Math.floor(Math.random() * validDsts.length)];
              state.repositionChallenge = { src: s.index, dst: d.index, timer: 9.5, maxTimer: 9.5 };
              spawnPopup((s.x + d.x) * 0.5, FRAME_Y + 46, 'SHIFT BEAD →', '#ffe694', 13);
            }
          }
          state.challengeTimer = 10.5 + Math.random() * 4;
        }
      }
    }

    // Periodic Wind Gust cycle & lightweight dock token physics
    const targetStrength = state.gust.phase === 'active' ? 1 : state.gust.phase === 'warning' ? 0.22 : 0;
    state.gust.strength = lerp(state.gust.strength, targetStrength, 1 - Math.exp(-4.5 * dt));

    if (state.phase === 'playing' && state.mode !== 'training') {
      state.gust.timer -= dt;
      if (state.gust.timer <= 0) {
        if (state.gust.phase === 'calm') {
          state.gust.phase = 'warning';
          state.gust.dir = Math.random() < 0.5 ? 1 : -1;
          state.gust.duration = 2.8;
          state.gust.timer = 2.8;
          AudioEngine.playGustWarning();
        } else if (state.gust.phase === 'warning') {
          state.gust.phase = 'active';
          state.gust.duration = 3.6;
          state.gust.timer = 3.6;
          AudioEngine.playGustWhoosh();
          state.shakeMag = Math.max(state.shakeMag, 3.2);
        } else {
          state.gust.phase = 'calm';
          const nextCalm = state.mode === 'storm'
            ? Math.max(3.6, 5.6 - state.wave * 0.35) + Math.random() * 1.2
            : Math.max(5.5, 9.5 - state.wave * 0.45) + Math.random() * 2;
          state.gust.duration = nextCalm;
          state.gust.timer = nextCalm;
        }
      }
    }

    // Update lightweight floating tokens across cloud docks
    const dockLayout = getDockLayout();
    for (const tk of state.dockTokens) {
      if (tk.tethered > 0) tk.tethered = Math.max(0, tk.tethered - dt);

      if (tk.respawn > 0) {
        tk.respawn -= dt;
        if (tk.respawn <= 0) {
          tk.xLocal = tk.homeX;
          tk.vx = 0;
          tk.falling = false;
          tk.fallY = 0;
          tk.fallVy = 0;
          tk.fallAlpha = 1;
        }
        continue;
      }

      if (tk.falling) {
        tk.fallVy += 260 * dt;
        tk.fallY += tk.fallVy * dt;
        tk.xLocal += tk.vx * 0.65 * dt;
        tk.fallAlpha = Math.max(0, tk.fallAlpha - dt * 0.9);
        if (tk.fallAlpha <= 0) {
          tk.falling = false;
          tk.respawn = 5.5;
        }
        continue;
      }

      // Wind gust force pushes exposed tokens toward unguarded ledges!
      if (state.phase === 'playing' && state.gust.phase === 'active' && tk.tethered <= 0) {
        const accel = (state.mode === 'storm' ? 78 + Math.min(38, state.wave * 5) : 46 + Math.min(28, state.wave * 3.5)) * state.gust.dir;
        tk.vx += accel * dt;
        const maxV = state.mode === 'storm' ? 98 : 68;
        tk.vx = clamp(tk.vx, -maxV, maxV);
      } else if (state.phase === 'playing' && state.mode === 'storm' && tk.tethered <= 0) {
        // Subtle continuous high-altitude crosswind drift even between Storm gusts!
        tk.vx += state.gust.dir * 11 * dt;
        tk.vx = clamp(tk.vx, -28, 28);
      } else if (tk.tethered > 0) {
        tk.xLocal = lerp(tk.xLocal, tk.homeX, 1 - Math.exp(-8 * dt));
        tk.vx = 0;
      } else {
        // Gentle settle back toward safe deck home during calm winds
        tk.vx *= Math.exp(-4.5 * dt);
        if (state.gust.phase === 'calm') {
          tk.xLocal = lerp(tk.xLocal, tk.homeX, 1 - Math.exp(-0.9 * dt));
        }
      }

      tk.xLocal += tk.vx * dt;

      // Accurate platform, guarded-rail, and unguarded-ledge collision check
      const tokenRadius = 11.5;
      const effMinX = tk.guardL ? tk.minX + tokenRadius * 0.45 : tk.minX;
      const effMaxX = tk.guardR ? tk.maxX - tokenRadius * 0.45 : tk.maxX;

      if (tk.xLocal < effMinX) {
        if (tk.guardL) {
          // Guarded railing absorbs & deflects the lightweight token safely!
          tk.xLocal = effMinX;
          if (Math.abs(tk.vx) > 18) {
            const p = getDockTokenWorldPos(tk, dockLayout);
            spawnParticles(p.x - tokenRadius, p.y, 4, '#fae5ab', 65, 1.2, 0, 2.0);
            AudioEngine.playTick(310);
          }
          tk.vx = Math.abs(tk.vx) * 0.22;
        } else {
          handleTokenLost(tk, dockLayout);
        }
      } else if (tk.xLocal > effMaxX) {
        if (tk.guardR) {
          tk.xLocal = effMaxX;
          if (Math.abs(tk.vx) > 18) {
            const p = getDockTokenWorldPos(tk, dockLayout);
            spawnParticles(p.x + tokenRadius, p.y, 4, '#fae5ab', 65, 1.2, Math.PI, 2.0);
            AudioEngine.playTick(310);
          }
          tk.vx = -Math.abs(tk.vx) * 0.22;
        } else {
          handleTokenLost(tk, dockLayout);
        }
      }
    }

    // Decay per-column plucked winch-cable vibrations
    for (let i = 0; i < NUM_RODS; i++) {
      if (state.colCableAmp[i] > 0.05) {
        state.colCableAmp[i] *= Math.exp(-8.5 * dt);
        state.colCablePhase[i] += 54 * dt;
      } else {
        state.colCableAmp[i] = 0;
      }
    }

    // Update elastic snapping tether recoil animations
    for (let i = state.snapTethers.length - 1; i >= 0; i--) {
      const st = state.snapTethers[i];
      st.life -= dt;
      st.phase += st.freq * dt;
      if (st.life <= 0) state.snapTethers.splice(i, 1);
    }

    // Update cross-column bead transfer arcs
    for (let i = state.transfers.length - 1; i >= 0; i--) {
      const tr = state.transfers[i];
      tr.life -= dt;
      if (tr.life <= 0) state.transfers.splice(i, 1);
    }

    // Bead springs
    for (const rod of state.rods) {
      rod.lockFlash = Math.max(0, rod.lockFlash - dt * 1.9);
      rod.jamFlash = Math.max(0, rod.jamFlash - dt * 2.2);
      if (rod.locked) rod.lockTime += dt;

      // Heaven bead spring (smooth damped glide when dragged)
      const isDraggingHeaven = state.drag && state.drag.rod === rod.index && state.drag.kind === 'heaven' && state.drag.moved;
      if (isDraggingHeaven) {
        const dragK = 1 - Math.exp(-28 * dt);
        rod.heavenY = lerp(rod.heavenY, state.drag.targetY, dragK);
        rod.heavenVel = 0;
      } else {
        const hGoal = heavenRestY(rod.heavenActive);
        const hForce = (hGoal - rod.heavenY) * 280;
        rod.heavenVel = (rod.heavenVel + hForce * dt) * Math.exp(-15 * dt);
        rod.heavenY += rod.heavenVel * dt;
        if (Math.abs(hGoal - rod.heavenY) < 0.25 && Math.abs(rod.heavenVel) < 2) {
          rod.heavenY = hGoal;
          rod.heavenVel = 0;
        }
      }
      rod.heavenSquash = Math.max(0, rod.heavenSquash - dt * 2.2);

      // Earth bead springs (smooth damped glide when dragged)
      const isDraggingEarth = state.drag && state.drag.rod === rod.index && state.drag.kind === 'earth' && state.drag.moved;
      for (let i = 0; i < EARTH_COUNT; i++) {
        const isHeld = isDraggingEarth && i === state.drag.index;
        if (isHeld) {
          const dragK = 1 - Math.exp(-28 * dt);
          rod.earthY[i] = lerp(rod.earthY[i], state.drag.targetY, dragK);
          rod.earthVel[i] = 0;
        } else {
          const goal = earthRestY(i, i < rod.earthActive);
          const force = (goal - rod.earthY[i]) * 310;
          rod.earthVel[i] = (rod.earthVel[i] + force * dt) * Math.exp(-16 * dt);
          rod.earthY[i] += rod.earthVel[i] * dt;
          if (Math.abs(goal - rod.earthY[i]) < 0.25 && Math.abs(rod.earthVel[i]) < 2) {
            rod.earthY[i] = goal;
            rod.earthVel[i] = 0;
          }
        }
        rod.earthSquash[i] = Math.max(0, rod.earthSquash[i] - dt * 2.4);
      }

      // Enforce accurate cable boundaries & bead-to-bead non-penetration collisions
      resolveRodBeadConstraints(rod);
    }

    // Particles, popups, rings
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
        triggerLevelComplete();
      }
      return;
    }

    if (state.phase !== 'playing') return;

    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return;
    }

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
      if (state.mode === 'training') {
        state.tideTime = state.tideMax;
        state.lastDangerTick = 0;
        spawnPopup(STAGE_W * 0.5, BEAM_Y - 24, 'CALM WIND REFRESHED', '#96ffda', 16);
      } else if (state.mode === 'blitz') {
        triggerGameOver("TIME'S UP!");
      } else {
        state.lives--;
        state.combo = 0;
        state.shakeMag = 11;
        state.flashAlpha = 0.25;
        state.flashColor = '#ff7d5e';
        AudioEngine.playBumpError();
        if (state.lives <= 0) {
          triggerGameOver('WINDS SHIFTED');
        } else {
          state.tideTime = state.tideMax;
          state.lastDangerTick = 0;
          spawnPopup(STAGE_W * 0.5, BEAM_Y - 24, 'RIVET LOST · WIND RESET!', '#ff9b82', 20);
        }
      }
      updateHUD();
      return;
    }

    if (state.harpoon) {
      const hp = state.harpoon;
      if (hp.phase === 'extend') {
        if (hp.type === 'pearl') {
          const liveP = state.pearls.find((p) => p.id === hp.entityId);
          if (liveP) { hp.targetX = liveP.x; hp.targetY = liveP.y; }
        } else if (hp.type === 'crab') {
          const liveC = state.crabs.find((c) => c.id === hp.entityId);
          if (liveC) { hp.targetX = liveC.x; hp.targetY = liveC.y; }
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

    if ((state.mode === 'voyage' && state.wave >= 2) || state.mode === 'storm') {
      state.spawnCrabTimer -= dt;
      if (state.spawnCrabTimer <= 0) {
        spawnCrab();
        state.spawnCrabTimer = Math.max(3.6, 8.8 - state.wave * 0.55) + Math.random() * 1.8;
      }
    }

    for (let i = state.crabs.length - 1; i >= 0; i--) {
      const c = state.crabs[i];
      c.phase += dt * 7.8;
      c.y += c.dir * c.speed * dt;

      const beamTarget = BEAM_Y + BEAM_H * 0.5;
      if ((c.dir === 1 && c.y >= beamTarget) || (c.dir === -1 && c.y <= beamTarget)) {
        const rod = state.rods[c.rod];
        if (rod) {
          rod.jamFlash = 1.0;
          if (rod.locked) rod.locked = false;
          if (rod.earthActive > 0) rod.earthActive--;
          else if (rod.heavenActive) rod.heavenActive = false;
          else rod.earthActive = Math.min(EARTH_COUNT, rod.earthActive + 1);
          rod.balanced = rodValue(rod) === rod.target;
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

  // ========================================================================
  // RENDERING: ELEVATED SKY-WHALE HARBOUR & WOODEN ABACUS
  // ========================================================================

  function drawSkyAndAtmosphere() {
    const { cw, ch } = view;

    // 1. Golden-hour atmospheric sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, ch);
    sky.addColorStop(0, PAL.skyZenith);
    sky.addColorStop(0.32, PAL.skyUpper);
    sky.addColorStop(0.62, PAL.skyMid);
    sky.addColorStop(0.84, PAL.skyMist);
    sky.addColorStop(1, PAL.skyGold);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cw, ch);

    // 2. Warm top-left directional sun halo
    const sunX = cw * 0.14;
    const sunY = ch * 0.14;
    const sunHalo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, Math.max(cw, ch) * 0.56);
    sunHalo.addColorStop(0, 'rgba(255, 246, 214, 0.72)');
    sunHalo.addColorStop(0.16, 'rgba(255, 228, 168, 0.34)');
    sunHalo.addColorStop(0.45, 'rgba(246, 216, 168, 0.1)');
    sunHalo.addColorStop(1, 'rgba(246, 216, 168, 0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle crisp sun disc
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(cw, ch) * 0.042, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 250, 232, 0.78)';
    ctx.fill();

    // 3. Soft diagonal sunlit god-rays
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(state.time * 0.25 + i * 1.9) * 24;
      const x0 = cw * (0.04 + i * 0.2) + sway;
      const bw = cw * (0.07 + (i % 2) * 0.045);
      const rg = ctx.createLinearGradient(x0, 0, x0 + cw * 0.24, ch * 0.9);
      rg.addColorStop(0, 'rgba(255, 244, 210, 0.14)');
      rg.addColorStop(0.55, 'rgba(255, 236, 194, 0.05)');
      rg.addColorStop(1, 'rgba(255, 236, 194, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + bw, 0);
      ctx.lineTo(x0 + bw + cw * 0.28, ch);
      ctx.lineTo(x0 + cw * 0.2, ch);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Far atmospheric cloud-harbour spires & floating mesas
    drawDistantIslands(cw, ch);

    // 5. Far cloud layer
    drawCloudLayer(0, cw, ch);

    // 6. Distant calf Sky-Whale
    drawSkyWhale(state.whales[0], cw, ch);

    // 7. Mid cloud layer
    drawCloudLayer(1, cw, ch);

    // 8. Grand Harbour Sky-Whale with mooring harness & pennant!
    drawSkyWhale(state.whales[1], cw, ch);

    // 9. Flowing ambient wind ribbons across the sky
    drawWindStreaks(cw, ch);

    // 10. Sunlit pollen motes
    for (const m of state.motes) {
      const mx = m.x * cw;
      const my = m.y * ch + Math.sin(state.time * 1.4 + m.phase) * 8;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 246, 214, ${m.alpha})`;
      ctx.fill();
    }

    // 11. Subtle gold overdrive aura
    if (state.overdriveTimer > 0) {
      const pulse = 0.12 + Math.sin(state.time * 8) * 0.04;
      const vg = ctx.createRadialGradient(cw * 0.5, ch * 0.5, ch * 0.25, cw * 0.5, ch * 0.5, cw * 0.65);
      vg.addColorStop(0, 'rgba(255, 224, 128, 0)');
      vg.addColorStop(1, `rgba(255, 200, 82, ${pulse})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  function drawDistantIslands(cw, ch) {
    const islands = [
      { x: 0.08, y: 0.56, w: 96, h: 42, tower: true },
      { x: 0.22, y: 0.44, w: 62, h: 28, tower: false },
      { x: 0.78, y: 0.42, w: 72, h: 30, tower: true },
      { x: 0.91, y: 0.58, w: 112, h: 46, tower: true },
    ];
    ctx.save();
    for (let i = 0; i < islands.length; i++) {
      const isl = islands[i];
      const bob = Math.sin(state.time * 0.5 + i * 1.7) * 5;
      const ix = isl.x * cw;
      const iy = isl.y * ch + bob;

      // Misty rock underside
      const rg = ctx.createLinearGradient(ix, iy, ix, iy + isl.h);
      rg.addColorStop(0, 'rgba(98, 130, 158, 0.5)');
      rg.addColorStop(1, 'rgba(166, 198, 218, 0.25)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(ix - isl.w * 0.5, iy);
      ctx.lineTo(ix + isl.w * 0.5, iy);
      ctx.lineTo(ix + isl.w * 0.26, iy + isl.h * 0.65);
      ctx.lineTo(ix + isl.w * 0.04, iy + isl.h);
      ctx.lineTo(ix - isl.w * 0.24, iy + isl.h * 0.6);
      ctx.closePath();
      ctx.fill();

      // Sunlit flat dock crest
      ctx.fillStyle = 'rgba(236, 224, 200, 0.52)';
      ctx.fillRect(ix - isl.w * 0.5, iy - 4, isl.w, 6);

      // Faint lighthouse / windmill spire silhouette
      if (isl.tower) {
        ctx.fillStyle = 'rgba(116, 138, 160, 0.46)';
        ctx.fillRect(ix - 6, iy - 34, 12, 30);
        ctx.beginPath();
        ctx.moveTo(ix - 9, iy - 34);
        ctx.lineTo(ix, iy - 47);
        ctx.lineTo(ix + 9, iy - 34);
        ctx.closePath();
        ctx.fill();
        // Tiny warm harbour beacon
        ctx.fillStyle = 'rgba(255, 225, 148, 0.68)';
        ctx.beginPath();
        ctx.arc(ix, iy - 30, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Faint suspended cable linking far-left islands
    ctx.strokeStyle = 'rgba(110, 142, 168, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0.08 * cw + 38, 0.56 * ch - 6);
    ctx.quadraticCurveTo(0.15 * cw, 0.53 * ch + 18, 0.22 * cw - 24, 0.44 * ch - 2);
    ctx.moveTo(0.78 * cw + 30, 0.42 * ch - 2);
    ctx.quadraticCurveTo(0.84 * cw, 0.53 * ch + 22, 0.91 * cw - 42, 0.58 * ch - 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawCloudLayer(layer, cw, ch) {
    for (const c of state.clouds) {
      if (c.layer !== layer) continue;
      const cx = c.x * cw;
      const cy = c.y * ch;

      ctx.save();
      ctx.translate(cx, cy);

      const fillTop =
        layer === 0 ? 'rgba(248, 242, 232, 0.46)' :
          layer === 1 ? 'rgba(255, 247, 230, 0.72)' :
            'rgba(255, 244, 222, 0.58)';
      const fillBot =
        layer === 0 ? 'rgba(176, 206, 224, 0.3)' :
          layer === 1 ? 'rgba(182, 204, 224, 0.54)' :
            'rgba(232, 206, 178, 0.44)';

      // Soft underside shadow lobes
      ctx.fillStyle = fillBot;
      for (const l of c.lobes) {
        ctx.beginPath();
        ctx.arc(l.ox, l.oy + 10, l.r * 0.96, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sunlit puff crests
      ctx.fillStyle = fillTop;
      for (const l of c.lobes) {
        ctx.beginPath();
        ctx.arc(l.ox - 3, l.oy, l.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawSkyWhale(wh, cw, ch) {
    const x = wh.x * cw;
    const y = wh.y * ch + Math.sin(state.time * 0.8 + wh.phase) * (wh.depth === 0 ? 10 : 18);
    const s = wh.scale * Math.min(1.15, cw / 1150);
    const fluke = Math.sin(state.time * 1.45 + wh.phase) * 14;
    const finSwing = Math.sin(state.time * 1.15 + wh.phase) * 0.08;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(wh.dir * s, s);
    ctx.globalAlpha = wh.depth === 0 ? 0.42 : 0.78;

    // Gentle vapor mist puffs drifting from blowhole
    const puffPhase = (state.time * 0.55 + wh.phase) % 1;
    ctx.save();
    ctx.fillStyle = `rgba(255, 250, 240, ${(1 - puffPhase) * 0.52})`;
    ctx.beginPath();
    ctx.arc(46 - puffPhase * 34, -46 - puffPhase * 38, 7 + puffPhase * 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(36 - puffPhase * 48, -42 - puffPhase * 28, 5 + puffPhase * 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rear tail fluke
    ctx.fillStyle = wh.depth === 0 ? '#678ead' : '#3e6282';
    ctx.beginPath();
    ctx.moveTo(-110, -4);
    ctx.quadraticCurveTo(-152, -32 + fluke, -184, -22 + fluke * 1.3);
    ctx.quadraticCurveTo(-154, 4 + fluke * 0.6, -166, 26 + fluke * 1.1);
    ctx.quadraticCurveTo(-136, 12, -108, 12);
    ctx.closePath();
    ctx.fill();

    // Main sculpted sky-whale silhouette
    const bodyGrad = ctx.createLinearGradient(0, -56, 0, 48);
    if (wh.depth === 0) {
      bodyGrad.addColorStop(0, '#9fc0d8');
      bodyGrad.addColorStop(0.6, '#7198b8');
      bodyGrad.addColorStop(1, '#dce7ec');
    } else {
      bodyGrad.addColorStop(0, '#5a82a3');
      bodyGrad.addColorStop(0.5, '#3b5f80');
      bodyGrad.addColorStop(0.84, '#d9d3c3');
      bodyGrad.addColorStop(1, '#f3e7ce');
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(118, 6);
    ctx.bezierCurveTo(116, -42, 40, -60, -34, -36);
    ctx.bezierCurveTo(-78, -22, -104, -10, -124, 0);
    ctx.bezierCurveTo(-102, 16, -68, 28, -22, 34);
    ctx.bezierCurveTo(36, 44, 108, 36, 118, 6);
    ctx.closePath();
    ctx.fill();

    // Warm golden sunlit back rim highlight
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.58)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(106, -14);
    ctx.bezierCurveTo(72, -46, 12, -52, -48, -32);
    ctx.stroke();

    // Belly pleated grooves
    ctx.strokeStyle = 'rgba(56, 78, 98, 0.28)';
    ctx.lineWidth = 1.6;
    for (let g = 0; g < 4; g++) {
      ctx.beginPath();
      ctx.moveTo(96 - g * 6, 16 + g * 4.5);
      ctx.quadraticCurveTo(42, 26 + g * 5, -14 + g * 4, 24 + g * 3);
      ctx.stroke();
    }

    // Harbour mooring harness, lantern & trailing pennant on grand whale!
    if (wh.harness) {
      ctx.strokeStyle = '#6c421e';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(32, -42);
      ctx.quadraticCurveTo(22, 0, 34, 34);
      ctx.moveTo(-18, -38);
      ctx.quadraticCurveTo(-24, -2, -14, 30);
      ctx.stroke();

      // Brass dorsal saddle & harbor beacon
      ctx.fillStyle = '#c8923e';
      roundRectPath(-14, -48, 42, 10, 4);
      ctx.fill();
      ctx.fillStyle = '#ffe694';
      ctx.beginPath();
      ctx.arc(8, -54, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Fluttering crimson/gold pennant ribbon
      const wave = Math.sin(state.time * 4.2 + wh.phase) * 9;
      ctx.strokeStyle = '#d96b45';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-14, -44);
      ctx.quadraticCurveTo(-48, -48 + wave * 0.5, -78, -34 + wave);
      ctx.stroke();
    }

    // Eye
    ctx.fillStyle = '#1b2b3a';
    ctx.beginPath();
    ctx.arc(76, 2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 246, 224, 0.72)';
    ctx.beginPath();
    ctx.arc(77.2, 0.8, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping side pectoral fin
    ctx.save();
    ctx.translate(28, 22);
    ctx.rotate(finSwing);
    ctx.fillStyle = wh.depth === 0 ? '#678ead' : '#335370';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18, 22, -52, 42);
    ctx.quadraticCurveTo(-10, 32, 16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawWindStreaks(cw, ch) {
    ctx.save();
    ctx.lineCap = 'round';
    const gAmp = 1 + state.gust.strength * 1.9;
    const gAlpha = 1 + state.gust.strength * 1.35;
    for (const w of state.windStreaks) {
      const x = w.x * cw;
      const y = w.y * ch;
      const grad = ctx.createLinearGradient(x - w.len, y, x, y);
      const len = w.len * (1 + state.gust.strength * 0.8);
      const grad = ctx.createLinearGradient(x - len, y, x, y);
      grad.addColorStop(0, 'rgba(255, 250, 236, 0)');
      grad.addColorStop(0.5, `rgba(255, 250, 236, ${w.alpha})`);
      grad.addColorStop(0.5, `rgba(255, 250, 236, ${Math.min(0.68, w.alpha * gAlpha)})`);
      grad.addColorStop(1, 'rgba(255, 250, 236, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = w.width;
      ctx.lineWidth = w.width * (1 + state.gust.strength * 0.55);
      ctx.beginPath();
      ctx.moveTo(x - w.len, y + Math.sin(state.time * 2.2 + w.phase) * w.amp);
      ctx.moveTo(x - len, y + Math.sin(state.time * 2.2 * gAmp + w.phase) * w.amp);
      ctx.quadraticCurveTo(
        x - w.len * 0.5,
        y - Math.cos(state.time * 2.2 + w.phase) * w.amp,
        x - len * 0.5,
        y - Math.cos(state.time * 2.2 * gAmp + w.phase) * w.amp,
        x,
        y + Math.sin(state.time * 2.2 + w.phase + 1.4) * w.amp * 0.6
        y + Math.sin(state.time * 2.2 * gAmp + w.phase + 1.4) * w.amp * 0.6
      );
      ctx.stroke();
    }

    // Animated directional wind chevrons sweeping across sky during Warning / Active Gust!
    if (state.phase === 'playing' && (state.gust.phase === 'warning' || state.gust.phase === 'active')) {
      const isAct = state.gust.phase === 'active';
      const chevCol = isAct ? 'rgba(255, 198, 122, 0.5)' : 'rgba(255, 232, 148, 0.34)';
      ctx.strokeStyle = chevCol;
      ctx.lineWidth = isAct ? 3.2 : 2.2;
      for (let i = 0; i < 6; i++) {
        const flow = ((state.time * (isAct ? 0.65 : 0.28) * state.gust.dir + i / 6) % 1 + 1) % 1;
        const cx = flow * cw;
        const cy = ch * (0.22 + (i % 3) * 0.22);
        const s = state.gust.dir;
        ctx.beginPath();
        ctx.moveTo(cx - 12 * s, cy - 12);
        ctx.lineTo(cx + 8 * s, cy);
        ctx.lineTo(cx - 12 * s, cy + 12);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawWindWarningBanner() {
    if (state.phase !== 'playing' || state.gust.phase === 'calm') return;
    const isAct = state.gust.phase === 'active';
    const { cw } = view;
    const bx = cw * 0.5;
    const by = view.cw < 720 ? 96 : 74;
    const bw = 278;
    const bh = 28;
    const pulse = 0.72 + Math.sin(state.time * (isAct ? 14 : 9)) * 0.25;
    const arrows = state.gust.dir > 0 ? '▸▸▸' : '◂◂◂';
    const dirName = state.gust.dir > 0 ? 'EAST' : 'WEST';
    const label = isAct
      ? `WIND GUST ${dirName} ${arrows}  ${state.gust.timer.toFixed(1)}s`
      : `⚠ GUST INCOMING ${dirName} ${arrows}  ${state.gust.timer.toFixed(1)}s`;

    ctx.save();
    roundRectPath(bx - bw * 0.5, by, bw, bh, 14);
    ctx.fillStyle = isAct ? `rgba(136, 46, 26, ${0.88 * pulse})` : `rgba(88, 56, 22, ${0.86 * pulse})`;
    ctx.fill();
    ctx.strokeStyle = isAct ? '#ff9d75' : '#ffe28c';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Countdown progress underline
    const ratio = state.gust.duration > 0 ? clamp(state.gust.timer / state.gust.duration, 0, 1) : 0;
    ctx.fillStyle = isAct ? '#ffae82' : '#ffe89c';
    ctx.fillRect(bx - bw * 0.5 + 12, by + bh - 4, (bw - 24) * ratio, 2.2);

    ctx.fillStyle = '#fff9eb';
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by + bh * 0.5 - 1);
    ctx.restore();
  }

  // ---------- Elevated Floating Harbour Docks, Bridges & Ledges ----------
  function drawLantern(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Warm halo
    const glow = ctx.createRadialGradient(0, 4, 2, 0, 4, 24);
    glow.addColorStop(0, 'rgba(255, 224, 126, 0.72)');
    glow.addColorStop(1, 'rgba(255, 200, 96, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 4, 24, 0, Math.PI * 2);
    ctx.fill();

    // Brass hood & glass
    ctx.fillStyle = '#4c2c16';
    ctx.fillRect(-5, -5, 10, 3);
    ctx.fillStyle = '#ffe292';
    roundRectPath(-4.5, -2, 9, 10, 3);
    ctx.fill();
    ctx.strokeStyle = '#6e4516';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#4c2c16';
    ctx.fillRect(-5, 8, 10, 2.5);
    ctx.restore();
  }

  function drawGuardRail(x1, x2, deckY, hasLanterns = false) {
    const postH = 22;
    const steps = Math.max(2, Math.round((x2 - x1) / 28));
    ctx.save();

    // Posts
    ctx.fillStyle = '#4d2b16';
    for (let i = 0; i <= steps; i++) {
      const px = lerp(x1, x2, i / steps);
      ctx.fillRect(px - 2.5, deckY - postH, 5, postH);
      // Brass cap ball
      ctx.fillStyle = '#e5be70';
      ctx.beginPath();
      ctx.arc(px, deckY - postH - 1.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4d2b16';
    }

    // Top & mid timber rails
    ctx.fillStyle = '#784624';
    ctx.fillRect(x1 - 2, deckY - postH + 2, x2 - x1 + 4, 4);
    ctx.fillStyle = '#5c3318';
    ctx.fillRect(x1, deckY - postH * 0.48, x2 - x1, 3);

    // Warm sunlit rail highlight
    ctx.fillStyle = 'rgba(255, 226, 178, 0.32)';
    ctx.fillRect(x1 - 2, deckY - postH + 2, x2 - x1 + 4, 1.4);

    if (hasLanterns) {
      drawLantern(x1 + 2, deckY - postH - 8, 0.72);
      drawLantern(x2 - 2, deckY - postH - 8, 0.72);
    }
    ctx.restore();
  }

  function drawFloatingRockIsland(cx, topY, w, h) {
    ctx.save();
    // Mossy stone spire underside
    const sg = ctx.createLinearGradient(cx, topY, cx, topY + h);
    sg.addColorStop(0, '#6a7d8a');
    sg.addColorStop(0.45, '#4c5e6c');
    sg.addColorStop(1, '#2f3d4b');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.48, topY);
    ctx.lineTo(cx + w * 0.48, topY);
    ctx.lineTo(cx + w * 0.36, topY + h * 0.48);
    ctx.lineTo(cx + w * 0.14, topY + h * 0.85);
    ctx.lineTo(cx - w * 0.04, topY + h);
    ctx.lineTo(cx - w * 0.28, topY + h * 0.72);
    ctx.lineTo(cx - w * 0.42, topY + h * 0.38);
    ctx.closePath();
    ctx.fill();

    // Sunlit stone ridge bevel
    ctx.fillStyle = 'rgba(255, 232, 188, 0.22)';
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.48, topY);
    ctx.lineTo(cx - w * 0.08, topY);
    ctx.lineTo(cx - w * 0.22, topY + h * 0.56);
    ctx.lineTo(cx - w * 0.42, topY + h * 0.38);
    ctx.closePath();
    ctx.fill();

    // Glowing sky-buoy crystal nestled beneath rock
    ctx.fillStyle = '#8ef0e2';
    ctx.beginPath();
    ctx.moveTo(cx - 4, topY + h - 8);
    ctx.lineTo(cx + 8, topY + h + 6);
    ctx.lineTo(cx - 2, topY + h + 20);
    ctx.lineTo(cx - 12, topY + h + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(142, 240, 226, 0.28)';
    ctx.beginPath();
    ctx.arc(cx - 2, topY + h + 6, 18, 0, Math.PI * 2);
    ctx.fill();

    // Soft grass-moss lip under timber planks
    ctx.fillStyle = '#537b5f';
    roundRectPath(cx - w * 0.5, topY - 4, w, 9, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawWoodenDeck(x, y, w, h) {
    ctx.save();
    const wg = ctx.createLinearGradient(0, y, 0, y + h);
    wg.addColorStop(0, '#8d552b');
    wg.addColorStop(0.5, '#62371a');
    wg.addColorStop(1, '#391e0c');
    ctx.fillStyle = wg;
    roundRectPath(x, y, w, h, 4);
    ctx.fill();

    // Plank seam notches
    ctx.strokeStyle = 'rgba(30, 14, 6, 0.45)';
    ctx.lineWidth = 1.2;
    for (let px = x + 16; px < x + w - 8; px += 18) {
      ctx.beginPath();
      ctx.moveTo(px, y + 1);
      ctx.lineTo(px, y + h - 1);
      ctx.stroke();
    }

    // Top sunlit timber edge
    ctx.fillStyle = 'rgba(255, 228, 174, 0.42)';
    ctx.fillRect(x + 2, y + 1, w - 4, 2);
    ctx.restore();
  }

  function drawHarbourFlag(x, y, len, color, phaseOffset = 0) {
    const wave = Math.sin(state.time * 5.2 + phaseOffset) * 6;
    const wave2 = Math.cos(state.time * 4.4 + phaseOffset) * 4;
    const gustDir = state.gust.strength > 0.15 ? state.gust.dir : 1;
    const waveSpd = 5.2 + state.gust.strength * 9.5;
    const wave = Math.sin(state.time * waveSpd + phaseOffset) * (6 + state.gust.strength * 5);
    const wave2 = Math.cos(state.time * (waveSpd - 0.8) + phaseOffset) * (4 + state.gust.strength * 4);
    const effLen = len * (1 + state.gust.strength * 0.25) * gustDir;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y - 4 + wave * 0.5, x + len, y + 3 + wave);
    ctx.lineTo(x + len * 0.78, y + 9 + wave2);
    ctx.lineTo(x + len, y + 15 + wave);
    ctx.quadraticCurveTo(x + len * 0.5, y + 12 + wave * 0.4, x, y + 14);
    ctx.quadraticCurveTo(x + effLen * 0.5, y - 4 + wave * 0.5, x + effLen, y + 3 + wave);
    ctx.lineTo(x + effLen * 0.78, y + 9 + wave2);
    ctx.lineTo(x + effLen, y + 15 + wave);
    ctx.quadraticCurveTo(x + effLen * 0.5, y + 12 + wave * 0.4, x, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawAnemometer(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(state.time * 3.8);
    ctx.rotate(state.time * (3.8 + state.gust.strength * 14));
    ctx.strokeStyle = '#d49d46';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.fillStyle = '#fae5ab';
      ctx.beginPath();
      ctx.arc(15, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSuspendedBridge(x1, y1, x2, y2, sag = 24) {
    ctx.save();
    // Main sagging suspension rope
    ctx.strokeStyle = '#6f4c2b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 + sag, x2, y2);
    ctx.stroke();

    // Upper handrail cable
    ctx.strokeStyle = '#9c7243';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 14);
    ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 + sag - 12, x2, y2 - 14);
    ctx.stroke();

    // Vertical droppers & small timber planks
    const planks = 7;
    for (let i = 1; i < planks; i++) {
      const t = i / planks;
      const omt = 1 - t;
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5 + sag;
      const px = omt * omt * x1 + 2 * omt * t * mx + t * t * x2;
      const py = omt * omt * y1 + 2 * omt * t * my + t * t * y2;

      ctx.strokeStyle = 'rgba(130, 96, 58, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py - 13);
      ctx.lineTo(px, py + 2);
      ctx.stroke();

      ctx.fillStyle = '#754423';
      ctx.fillRect(px - 6, py - 1, 12, 4);
    }
    ctx.restore();
  }

  function drawBuntingLine(x1, y1, x2, y2, sag = 22) {
    const colors = ['#e57c58', '#f5cb6e', '#58b7ad', '#f8eed9'];
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 62, 34, 0.75)';
    ctx.lineWidth = 1.4;
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5 + sag;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();

    const flags = 8;
    for (let i = 1; i < flags; i++) {
      const t = i / flags;
      const omt = 1 - t;
      const px = omt * omt * x1 + 2 * omt * t * mx + t * t * x2;
      const py = omt * omt * y1 + 2 * omt * t * my + t * t * y2;
      const flutter = Math.sin(state.time * 5 + i * 0.9) * 3;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(px - 6, py);
      ctx.lineTo(px + 6, py);
      ctx.lineTo(px + flutter, py + 13);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFloatingCloudDocks() {
    const layout = getDockLayout();
    const leftDockX = layout.leftMain.x;
    const leftDockY = layout.leftMain.y;
    const rightDockX = layout.rightMain.x;
    const rightDockY = layout.rightMain.y;
    const subLeftX = layout.subLeft.x;
    const subLeftY = layout.subLeft.y;
    const subRightX = layout.subRight.x;
    const subRightY = layout.subRight.y;

    // Far mooring pulley points on top corners of wooden abacus
    const abTopL = { x: FRAME_X - 12, y: FRAME_Y - 12 };
    const abTopR = { x: FRAME_X + FRAME_W + 12, y: FRAME_Y - 12 };

    // Suspended wooden catwalks connecting outer sub-docks to upper docks
    drawSuspendedBridge(subLeftX + 108, subLeftY + 2, leftDockX + 38, leftDockY + 6, 30);
    drawSuspendedBridge(rightDockX + 112, rightDockY + 8, subRightX + 14, subRightY + 4, 28);

    // Bunting festival pennant lines strung to the abacus frame
    drawBuntingLine(leftDockX + 68, leftDockY - 58, abTopL.x - 10, abTopL.y + 8, 22);
    drawBuntingLine(abTopR.x + 10, abTopR.y + 8, rightDockX + 76, rightDockY - 62, 24);

    // Heavy winch mooring cables physically tying docks to the abacus
    ctx.save();
    ctx.strokeStyle = '#4e351e';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(leftDockX + 126, leftDockY + 4);
    ctx.quadraticCurveTo(FRAME_X - 42, leftDockY + 26, abTopL.x, abTopL.y + 24);
    ctx.moveTo(rightDockX + 12, rightDockY + 4);
    ctx.quadraticCurveTo(FRAME_X + FRAME_W + 44, rightDockY + 28, abTopR.x, abTopR.y + 24);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(246, 214, 152, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Small helper for exposed unguarded platform warning bevel
    const drawUnguardedEdge = (x, y, w) => {
      ctx.save();
      ctx.fillStyle = '#d96b38';
      ctx.fillRect(x, y, w, 3);
      ctx.fillStyle = '#ffe594';
      for (let sx = x + 3; sx < x + w - 4; sx += 10) {
        ctx.fillRect(sx, y, 5, 3);
      }
      ctx.restore();
    };

    // --- LEFT MAIN FLOATING DOCK (Guarded rear deck + unguarded loading finger) ---
    drawFloatingRockIsland(leftDockX + 68, leftDockY + 12, 132, 68);
    drawWoodenDeck(leftDockX, leftDockY, 138, 12);
    drawWoodenDeck(leftDockX + 126, leftDockY + 4, 34, 7);
    drawUnguardedEdge(leftDockX + 126, leftDockY + 4, 34);
    drawGuardRail(leftDockX + 6, leftDockX + 94, leftDockY, true);

    // Timber gantry tower
    ctx.save();
    ctx.fillStyle = '#5a3219';
    ctx.fillRect(leftDockX + 26, leftDockY - 76, 8, 76);
    ctx.fillRect(leftDockX + 64, leftDockY - 76, 8, 76);
    ctx.fillStyle = '#7c4824';
    ctx.fillRect(leftDockX + 20, leftDockY - 62, 58, 7);
    ctx.fillRect(leftDockX + 16, leftDockY - 82, 66, 9);
    ctx.fillStyle = '#3f2210';
    ctx.fillRect(leftDockX + 47, leftDockY - 122, 4, 42);
    drawHarbourFlag(leftDockX + 51, leftDockY - 120, 32, '#df6d47', 0.3);
    drawAnemometer(leftDockX + 22, leftDockY - 94);
    ctx.restore();

    // --- RIGHT MAIN FLOATING DOCK (Guarded outer balcony + unguarded hoist ledge) ---
    drawFloatingRockIsland(rightDockX + 74, rightDockY + 12, 136, 72);
    drawWoodenDeck(rightDockX, rightDockY, 144, 12);
    drawWoodenDeck(rightDockX - 24, rightDockY + 4, 36, 7);
    drawUnguardedEdge(rightDockX - 24, rightDockY + 4, 36);
    drawGuardRail(rightDockX + 48, rightDockX + 136, rightDockY, true);

    // Cargo crates & tally barrel
    ctx.fillStyle = '#8b5629';
    ctx.fillRect(rightDockX + 92, rightDockY - 22, 22, 22);
    ctx.strokeStyle = '#3d210e';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(rightDockX + 92, rightDockY - 22, 22, 22);
    ctx.fillStyle = '#6e401d';
    ctx.fillRect(rightDockX + 68, rightDockY - 15, 20, 15);
    ctx.strokeRect(rightDockX + 68, rightDockY - 15, 20, 15);

    // Hoist crane boom
    ctx.save();
    ctx.fillStyle = '#573118';
    ctx.fillRect(rightDockX + 58, rightDockY - 82, 9, 82);
    ctx.strokeStyle = '#7c4824';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(rightDockX + 62, rightDockY - 72);
    ctx.lineTo(rightDockX + 10, rightDockY - 94);
    ctx.stroke();
    const swing = Math.sin(state.time * (1.6 + state.gust.strength * 3.5)) * (7 + state.gust.strength * 14) + state.gust.strength * state.gust.dir * 16;
    ctx.strokeStyle = '#4e351e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rightDockX + 12, rightDockY - 92);
    ctx.lineTo(rightDockX + 12 + swing, rightDockY - 34);
    ctx.stroke();
    drawLantern(rightDockX + 12 + swing, rightDockY - 34, 0.8);
    drawHarbourFlag(rightDockX + 67, rightDockY - 84, 28, '#4cb2a7', 2.1);
    ctx.restore();

    // --- LOWER-LEFT UNGUARDED MOORING PIER (exposed on both ends!) ---
    drawFloatingRockIsland(subLeftX + 54, subLeftY + 11, 108, 52);
    drawWoodenDeck(subLeftX, subLeftY, 114, 11);
    drawUnguardedEdge(subLeftX + 2, subLeftY, 20);
    drawUnguardedEdge(subLeftX + 92, subLeftY, 20);
    ctx.fillStyle = '#c9933c';
    roundRectPath(subLeftX + 18, subLeftY - 11, 9, 11, 3);
    ctx.fill();
    drawLantern(subLeftX + 96, subLeftY - 16, 0.65);

    // --- LOWER-RIGHT OBSERVATION LEDGE (guarded in Calm/Voyage, inner edge exposed in Storm!) ---
    drawFloatingRockIsland(subRightX + 56, subRightY + 11, 112, 54);
    drawWoodenDeck(subRightX, subRightY, 118, 11);
    if (state.mode === 'storm') {
      drawGuardRail(subRightX + 56, subRightX + 108, subRightY, false);
      drawUnguardedEdge(subRightX + 2, subRightY, 32);
    } else {
      drawGuardRail(subRightX + 10, subRightX + 108, subRightY, false);
    }
    drawLantern(subRightX + 16, subRightY - 30, 0.68);

    // --- Interactive Lightweight Dock Tokens (pushed by wind gusts toward unguarded ledges!) ---
    for (const tk of state.dockTokens) {
      if (tk.respawn > 0) continue;
      const d = layout[tk.dock];
      const pos = getDockTokenWorldPos(tk, layout);
      const isExposed = state.gust.dir > 0 ? !tk.guardR : !tk.guardL;
      const distEdge = state.gust.dir > 0 ? tk.maxX - tk.xLocal : tk.xLocal - tk.minX;
      const danger = !tk.falling && tk.tethered <= 0 && isExposed && (state.gust.phase === 'warning' || state.gust.phase === 'active')
        ? clamp(1 - distEdge / 85, 0.2, 1)
        : 0;
      const isHovered = state.hoverTarget && state.hoverTarget.type === 'dock_token' && state.hoverTarget.tokenId === tk.id;
      const jitter = (state.gust.phase === 'warning' && isExposed && tk.tethered <= 0) ? Math.sin(state.time * 36 + tk.id) * 2.2 : 0;

      if (tk.tethered > 0) {
        drawBraidedTether(d.x + tk.homeX, d.y + 2, pos.x, pos.y, 1.5, state.time * 16, 0.9, '#8effd2', 1.8);
      }

      ctx.save();
      ctx.globalAlpha = tk.falling ? tk.fallAlpha : 1;
      ctx.translate(pos.x + jitter, pos.y);

      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      aura.addColorStop(0, tk.tethered > 0 ? 'rgba(130, 255, 210, 0.72)' : danger > 0.4 ? 'rgba(255, 118, 86, 0.85)' : 'rgba(255, 232, 148, 0.62)');
      aura.addColorStop(1, 'rgba(255, 232, 148, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      if (isHovered || danger > 0.35) {
        ctx.beginPath();
        ctx.arc(0, 0, 17 + (danger > 0.35 ? Math.sin(state.time * 16) * 2.5 : 0), 0, Math.PI * 2);
        ctx.strokeStyle = isHovered ? '#fff6cc' : '#ff8c69';
        ctx.lineWidth = isHovered ? 2.2 : 1.9;
        ctx.stroke();
      }

      if (tk.kind === 'diamond') {
        ctx.rotate(tk.falling ? state.time * 8 : Math.sin(state.time * 1.4 + tk.phase) * 0.16);
        ctx.fillStyle = danger > 0.45 ? '#ffc1a8' : '#fae1a2';
        ctx.strokeStyle = danger > 0.45 ? '#9e2c18' : '#99641e';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(11, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-11, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = danger > 0.45 ? '#ffbba3' : '#f5d27e';
        ctx.strokeStyle = danger > 0.45 ? '#9e2c18' : '#8b5719';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#47260b';
      ctx.font = '800 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tk.glyph, 0, 0.5);

      if (isHovered && tk.tethered <= 0) {
        ctx.fillStyle = '#fff5cf';
        ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('SAVE', 0, -21);
      } else if (danger > 0.6) {
        ctx.fillStyle = '#ffb096';
        ctx.font = '900 9px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('EDGE!', 0, -21);
      }
      ctx.restore();
    }
  }

    function drawPulleyWheel(cx, cy, r, angle) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Outer brass grooved rim
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      const pg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
      pg.addColorStop(0, '#fff2c2');
      pg.addColorStop(0.6, '#c89038');
      pg.addColorStop(1, '#6a4012');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = '#472909';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner spokes
      ctx.strokeStyle = '#3d2208';
      ctx.lineWidth = 2.2;
      for (let s = 0; s < 4; s++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(-r + 4, 0);
        ctx.lineTo(r - 4, 0);
        ctx.stroke();
      }

      // Center pin
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#fff0c0';
      ctx.fill();
      ctx.restore();
    }

    function drawWoodenAbacusFrame() {
      // Upper harbour suspension cables & corner winch drums
      ctx.save();
      ctx.strokeStyle = '#563920';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(FRAME_X + 26, FRAME_Y - 10);
      ctx.lineTo(FRAME_X + 26, -120);
      ctx.moveTo(FRAME_X + FRAME_W - 26, FRAME_Y - 10);
      ctx.lineTo(FRAME_X + FRAME_W - 26, -120);
      ctx.stroke();
      ctx.restore();

      // Heavy timber anchor chains hanging below the bridge into clouds
      ctx.save();
      ctx.strokeStyle = 'rgba(72, 52, 34, 0.72)';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(FRAME_X + 42, RAIL_Y + 24);
      ctx.lineTo(FRAME_X + 34, RAIL_Y + 140);
      ctx.moveTo(FRAME_X + FRAME_W - 42, RAIL_Y + 24);
      ctx.lineTo(FRAME_X + FRAME_W - 34, RAIL_Y + 140);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Drop shadow beneath wooden abacus frame
      ctx.save();
      ctx.shadowColor = 'rgba(20, 32, 48, 0.48)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 18;
      roundRectPath(FRAME_X - 20, FRAME_Y - 20, FRAME_W + 40, FRAME_H + 40, 22);
      const outerWood = ctx.createLinearGradient(0, FRAME_Y - 20, 0, FRAME_Y + FRAME_H + 20);
      outerWood.addColorStop(0, PAL.cedarHi);
      outerWood.addColorStop(0.28, PAL.cedarMid);
      outerWood.addColorStop(0.75, PAL.walnutMid);
      outerWood.addColorStop(1, PAL.walnutDark);
      ctx.fillStyle = outerWood;
      ctx.fill();
      ctx.restore();

      // Subtle hand-carved wood grain streaks along top/bottom timber rails
      ctx.save();
      ctx.beginPath();
      roundRectPath(FRAME_X - 20, FRAME_Y - 20, FRAME_W + 40, FRAME_H + 40, 22);
      ctx.clip();
      ctx.strokeStyle = 'rgba(30, 14, 6, 0.22)';
      ctx.lineWidth = 1.4;
      for (const g of state.woodGrain) {
        const gy = FRAME_Y - 18 + g.offset * (FRAME_H + 36);
        ctx.globalAlpha = g.alpha;
        ctx.beginPath();
        ctx.moveTo(FRAME_X - 20, gy);
        ctx.quadraticCurveTo(FRAME_X + FRAME_W * 0.5, gy + g.wave, FRAME_X + FRAME_W + 20, gy);
        ctx.stroke();
      }
      ctx.restore();

      // Sunlit bevel & brass frame trim
      roundRectPath(FRAME_X - 20, FRAME_Y - 20, FRAME_W + 40, FRAME_H + 40, 22);
      ctx.strokeStyle = state.overdriveTimer > 0 ? '#ffeb9e' : '#dca852';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner warm slate-navy chalk recess for crisp puzzle readability
      roundRectPath(FRAME_X, FRAME_Y, FRAME_W, FRAME_H, 12);
      const cavity = ctx.createLinearGradient(0, FRAME_Y, 0, FRAME_Y + FRAME_H);
      cavity.addColorStop(0, 'rgba(31, 46, 62, 0.94)');
      cavity.addColorStop(0.5, 'rgba(23, 35, 49, 0.94)');
      cavity.addColorStop(1, 'rgba(18, 28, 40, 0.96)');
      ctx.fillStyle = cavity;
      ctx.fill();

      // Subtle numerical ledger hairlines inside backing
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 232, 198, 0.06)';
      ctx.lineWidth = 1;
      for (let y = FRAME_Y + 40; y < FRAME_Y + FRAME_H - 12; y += 38) {
        ctx.beginPath();
        ctx.moveTo(FRAME_X + 10, y);
        ctx.lineTo(FRAME_X + FRAME_W - 10, y);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(12, 8, 5, 0.72)';
      ctx.lineWidth = 3.2;
      roundRectPath(FRAME_X, FRAME_Y, FRAME_W, FRAME_H, 12);
      ctx.stroke();

      // Side brass corner gussets with rivets
      const corners = [
        [FRAME_X - 5, FRAME_Y - 5],
        [FRAME_X + FRAME_W + 5, FRAME_Y - 5],
        [FRAME_X - 5, FRAME_Y + FRAME_H + 5],
        [FRAME_X + FRAME_W + 5, FRAME_Y + FRAME_H + 5],
      ];
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        const rg = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8);
        rg.addColorStop(0, '#fff3c4');
        rg.addColorStop(0.55, '#c9933c');
        rg.addColorStop(1, '#683f12');
        ctx.fillStyle = rg;
        ctx.fill();
      }

      // Active column spotlight
      const activeRod = state.rods[state.selectedRod];
      if (activeRod && state.phase === 'playing') {
        const gx = activeRod.x;
        const cg = ctx.createLinearGradient(gx - 48, 0, gx + 48, 0);
        cg.addColorStop(0, 'rgba(255, 232, 174, 0)');
        cg.addColorStop(0.5, state.overdriveTimer > 0 ? 'rgba(255, 224, 122, 0.16)' : 'rgba(255, 232, 174, 0.1)');
        cg.addColorStop(1, 'rgba(255, 232, 174, 0)');
        ctx.fillStyle = cg;
        ctx.fillRect(gx - 48, FRAME_Y + 2, 96, FRAME_H - 4);
      }

      // Dual spinning corner Master Winch Pulley Drums (interactive!)
      const hovLeftW = state.hoverTarget && state.hoverTarget.type === 'master_winch' && state.hoverTarget.side === 'left';
      const hovRightW = state.hoverTarget && state.hoverTarget.type === 'master_winch' && state.hoverTarget.side === 'right';
      drawPulleyWheel(FRAME_X - 18, FRAME_Y - 16, hovLeftW ? 17.5 : 15, state.winchAngle);
      drawPulleyWheel(FRAME_X + FRAME_W + 18, FRAME_Y - 16, hovRightW ? 17.5 : 15, -state.winchAngle);

      if (hovLeftW || hovRightW) {
        ctx.save();
        ctx.fillStyle = '#fff3ca';
        ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(hovLeftW ? 'HOIST +1' : 'CLEAR 0', hovLeftW ? FRAME_X - 18 : FRAME_X + FRAME_W + 18, FRAME_Y - 40);
        ctx.restore();
      }

      // Numerical Columns: designated brass stops, vibrating winch cables & interactive pulleys
      for (let i = 0; i < NUM_RODS; i++) {
        const rx = ROD_XS[i];
        const rod = state.rods[i];
        const isActive = i === state.selectedRod && state.phase === 'playing';
        const isDraggedCol = state.drag && state.drag.rod === i;
        const isTransferTarget = state.drag && state.drag.moved && state.drag.targetRod === i && i !== state.drag.rod;
        const vibAmp = state.colCableAmp[i] || 0;
        const vibWave = vibAmp * Math.sin(state.colCablePhase[i] || 0);

        // Vibrating / Unstable / Snapped flanking vertical winch-tether cables!
        const isUnstable = rod.unstableTimer > 0;
        const isSnapped = rod.snappedTimer > 0;
        ctx.save();
        ctx.strokeStyle = isSnapped
          ? 'rgba(255, 112, 86, 0.92)'
          : isUnstable
            ? `rgba(255, 186, 98, ${0.65 + Math.sin(state.time * 18) * 0.25})`
            : isDraggedCol
              ? (state.drag.overStretch > 20 ? 'rgba(255, 138, 102, 0.92)' : 'rgba(255, 228, 128, 0.82)')
              : isTransferTarget
                ? 'rgba(130, 255, 210, 0.8)'
                : isActive
                  ? 'rgba(246, 214, 152, 0.42)'
                  : 'rgba(235, 204, 146, 0.22)';
        ctx.lineWidth = isSnapped || isUnstable || isDraggedCol || isTransferTarget ? 2.3 : 1.25;
        const midCableY = FRAME_Y + FRAME_H * 0.5;
        for (const offset of [-14, 14]) {
          if (isSnapped) {
            // Separated frayed whipping cable ends!
            const whip = Math.sin(state.time * 24 + offset) * 7;
            ctx.beginPath();
            ctx.moveTo(rx + offset, FRAME_Y + 2);
            ctx.quadraticCurveTo(rx + offset + whip, FRAME_Y + 70, rx + offset - whip * 0.7, BEAM_Y - 12);
            ctx.moveTo(rx + offset, FRAME_Y + FRAME_H - 2);
            ctx.quadraticCurveTo(rx + offset - whip, EARTH_BOTTOM - 60, rx + offset + whip * 0.7, BEAM_BOTTOM + 22);
            ctx.stroke();
          } else {
            const jitter = isUnstable ? Math.sin(state.time * 32 + offset + i) * 3.2 : 0;
            ctx.beginPath();
            ctx.moveTo(rx + offset, FRAME_Y + 2);
            ctx.quadraticCurveTo(rx + offset + vibWave + jitter, midCableY, rx + offset, FRAME_Y + FRAME_H - 2);
            ctx.stroke();
          }
        }
        ctx.restore();

        // Cable status badges (UNSTABLE wear bar / SNAPPED countdown)
        if (isSnapped) {
          ctx.save();
          ctx.fillStyle = 'rgba(110, 28, 18, 0.9)';
          roundRectPath(rx - 38, BEAM_Y - 26, 76, 17, 8);
          ctx.fill();
          ctx.strokeStyle = '#ff9878';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = '#ffe5d8';
          ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`SNAP ${rod.snappedTimer.toFixed(1)}s`, rx, BEAM_Y - 17.5);
          ctx.restore();
        } else if (isUnstable) {
          ctx.save();
          roundRectPath(rx - 34, FRAME_Y + 12, 68, 5, 3);
          ctx.fillStyle = 'rgba(36, 20, 12, 0.8)';
          ctx.fill();
          ctx.fillStyle = rod.cableWear > 0.65 ? '#ff7d5e' : '#ffbf69';
          roundRectPath(rx - 34, FRAME_Y + 12, Math.max(4, 68 * (1 - rod.cableWear)), 5, 3);
          ctx.fill();
          ctx.restore();
        }

        // Main carved hardwood/brass rod
        const rGrad = ctx.createLinearGradient(rx - 6, 0, rx + 6, 0);
        if (rod.locked || rod.balanced) {
          rGrad.addColorStop(0, '#2d7c64');
          rGrad.addColorStop(0.45, '#b8ffe3');
          rGrad.addColorStop(1, '#1d5342');
        } else if (isActive) {
          rGrad.addColorStop(0, '#a06f28');
          rGrad.addColorStop(0.45, '#fff0c4');
          rGrad.addColorStop(1, '#6d4714');
        } else {
          rGrad.addColorStop(0, '#6a411a');
          rGrad.addColorStop(0.45, '#dfb86c');
          rGrad.addColorStop(1, '#4c2c10');
        }
        ctx.fillStyle = rGrad;
        ctx.fillRect(rx - 5, FRAME_Y + 1, 10, FRAME_H - 2);

        // Subtle brass detent notch rings showing EVERY designated resting position!
        ctx.strokeStyle = 'rgba(255, 236, 184, 0.28)';
        ctx.lineWidth = 1.4;
        for (const dy of [heavenRestY(false), heavenRestY(true)]) {
          ctx.beginPath();
          ctx.moveTo(rx - 10, dy);
          ctx.lineTo(rx + 10, dy);
          ctx.stroke();
        }
        for (let k = 0; k < EARTH_COUNT; k++) {
          for (const activeFlag of [true, false]) {
            const dy = earthRestY(k, activeFlag);
            ctx.beginPath();
            ctx.moveTo(rx - 8, dy);
            ctx.lineTo(rx + 8, dy);
            ctx.stroke();
          }
        }

        // Jam flash warning wash
        if (rod.jamFlash > 0) {
          ctx.fillStyle = `rgba(255, 92, 68, ${rod.jamFlash * 0.28})`;
          ctx.fillRect(rx - 44, FRAME_Y + 2, 88, FRAME_H - 4);
        }

        // Animated tension shimmer pips on active column cables
        if (isActive || isDraggedCol) {
          ctx.save();
          ctx.fillStyle = isDraggedCol ? '#fff0aa' : 'rgba(255, 232, 160, 0.55)';
          const dir = state.drag && state.drag.moved ? Math.sign(state.drag.currY - state.drag.startY) || -1 : -1;
          for (let t = 0; t < 3; t++) {
            const phase = ((state.time * 0.9 * dir + t / 3) % 1 + 1) % 1;
            const pyDot = FRAME_Y + 12 + phase * (FRAME_H - 24);
            ctx.beginPath();
            ctx.arc(rx - 14, pyDot, 1.9, 0, Math.PI * 2);
            ctx.arc(rx + 14, pyDot, 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Interactive per-column spinning pulley wheel at top frame rail!
        const hovPulley = state.hoverTarget && state.hoverTarget.type === 'col_pulley' && state.hoverTarget.rod === i;
        if (hovPulley || isTransferTarget) {
          ctx.beginPath();
          ctx.arc(rx, FRAME_Y - 1, 13.5, 0, Math.PI * 2);
          ctx.fillStyle = isTransferTarget ? 'rgba(116, 255, 206, 0.28)' : 'rgba(255, 232, 152, 0.34)';
          ctx.fill();
          if (hovPulley) {
            ctx.fillStyle = '#fff5cf';
            ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('WINCH ▲', rx, FRAME_Y - 18);
          }
        }
        drawPulleyWheel(rx, FRAME_Y - 1, hovPulley ? 10.5 : 8.5, state.colPulleyAngles[i] || 0);

        // Carved inlaid column footer odometer plaque (click to INSPECT numerical column!)
        const colSum = rodValue(rod);
        const colMatch = colSum === rod.target;
        const hovPlaque = state.hoverTarget && state.hoverTarget.type === 'inspect_plaque' && state.hoverTarget.rod === i;
        const isInspected = state.inspectCol === i;
        const pw = 76;
        const ph = 20;
        const py = FRAME_Y + FRAME_H + 1;
        roundRectPath(rx - pw * 0.5, py, pw, ph, 10);
        ctx.fillStyle = rod.locked
          ? '#145947'
          : colMatch
            ? '#1c6c52'
            : colSum > rod.target
              ? '#6c2419'
              : '#1e2a36';
        ctx.fill();
        ctx.strokeStyle = isInspected
          ? '#fff3b8'
          : rod.locked || colMatch
            ? '#7effcf'
            : colSum > rod.target
              ? '#ff9475'
              : hovPlaque
                ? '#fff0b8'
                : isActive
                  ? '#fce5ab'
                  : 'rgba(220, 168, 82, 0.72)';
        ctx.lineWidth = isInspected || hovPlaque ? 2.4 : isActive ? 1.9 : 1.3;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(248, 232, 198, 0.75)';
        ctx.font = '700 10px Georgia, "Palatino Linotype", serif';
        ctx.fillText(`${ROMAN_COLS[i]} :`, rx - 13, py + 10.5);
        ctx.fillStyle = rod.locked || colMatch ? '#dfffef' : colSum > rod.target ? '#ffc9ba' : '#fff5de';
        ctx.font = '800 12.5px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(String(colSum), rx + 12, py + 10.5);

        if (hovPlaque && !isInspected) {
          ctx.fillStyle = '#ffe9a6';
          ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('INSPECT', rx, py + ph + 9);
        }
      }

      // Repositioning Challenge golden arc linking source & destination columns!
      if (state.phase === 'playing' && state.repositionChallenge) {
        const rc = state.repositionChallenge;
        const sRod = state.rods[rc.src];
        const dRod = state.rods[rc.dst];
        if (sRod && dRod) {
          const arcY = BEAM_BOTTOM + 22;
          drawBraidedTether(sRod.x, arcY, dRod.x, arcY, 4 + Math.sin(state.time * 8) * 2, state.time * 10, 0.72, '#ffe98a', 2.4);
          ctx.save();
          const mx = (sRod.x + dRod.x) * 0.5;
          roundRectPath(mx - 44, arcY - 22, 88, 16, 8);
          ctx.fillStyle = 'rgba(56, 36, 14, 0.88)';
          ctx.fill();
          ctx.strokeStyle = '#ffe588';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = '#fff3c4';
          ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const dir = rc.dst > rc.src ? '→' : '←';
          ctx.fillText(`SHIFT ${dir} ${rc.timer.toFixed(0)}s`, mx, arcY - 14);
          ctx.restore();
        }
      }

      // Dual-Node Winch-Tether Junction Assembly (splits 7-col Storm Dock into NODE A & NODE B!)
      if (NUM_RODS >= 7 && state.rods.length === 7) {
        const jx = (ROD_XS[2] + ROD_XS[3]) * 0.5;

        // Vertical brass-and-walnut divider stanchion between Node A and Node B
        const stGrad = ctx.createLinearGradient(jx - 9, 0, jx + 9, 0);
        stGrad.addColorStop(0, '#3a1f0e');
        stGrad.addColorStop(0.5, '#7a4623');
        stGrad.addColorStop(1, '#2b160a');
        ctx.fillStyle = stGrad;
        ctx.fillRect(jx - 7, FRAME_Y - 12, 14, FRAME_H + 24);
        ctx.strokeStyle = '#dca852';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(jx - 7, FRAME_Y - 12, 14, FRAME_H + 24);

        // 1. Upper Hoist Winch-Tether Assembly linking Node A & Node B top rails
        drawBraidedTether(ROD_XS[0], FRAME_Y - 18, jx, FRAME_Y - 30, 2, state.time * 4, 0.9, '#e5c17a', 2.4);
        drawBraidedTether(jx, FRAME_Y - 30, ROD_XS[6], FRAME_Y - 18, 2, -state.time * 4, 0.9, '#e5c17a', 2.4);
        drawPulleyWheel(jx, FRAME_Y - 26, 11, state.winchAngle * 1.4);

        // 2. Mid Cross-Beam Tension Coupler (copper twin conduits bridging reckoning beam)
        drawBraidedTether(jx - 26, BEAM_Y + 6, jx + 26, BEAM_Y + 6, 1.5, state.time * 12, 0.98, '#ffda88', 2.2);
        drawBraidedTether(jx - 26, BEAM_BOTTOM - 6, jx + 26, BEAM_BOTTOM - 6, 1.5, -state.time * 12, 0.98, '#7cf2d6', 2.2);

        // 3. Lower Bridge Anchor Chain linking Node A & Node B bottoms
        ctx.save();
        ctx.strokeStyle = 'rgba(218, 174, 92, 0.56)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(ROD_XS[1], FRAME_Y + FRAME_H + 26);
        ctx.quadraticCurveTo(jx, FRAME_Y + FRAME_H + 40, ROD_XS[5], FRAME_Y + FRAME_H + 26);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Live independent Node A (I-III) and Node B (IV-VII) Sub-Sum Plaques
        const nodes = [
          { label: 'NODE A', slice: state.rods.slice(0, 3), cx: (ROD_XS[0] + ROD_XS[2]) * 0.5 },
          { label: 'NODE B', slice: state.rods.slice(3, 7), cx: (ROD_XS[3] + ROD_XS[6]) * 0.5 },
        ];
        for (const nd of nodes) {
          const cur = nd.slice.reduce((a, r) => a + rodValue(r), 0);
          const tgt = nd.slice.reduce((a, r) => a + r.target, 0);
          const allOk = nd.slice.every((r) => rodValue(r) === r.target);
          roundRectPath(nd.cx - 56, FRAME_Y - 76, 112, 16, 8);
          ctx.fillStyle = allOk ? 'rgba(20, 89, 71, 0.9)' : 'rgba(34, 44, 58, 0.88)';
          ctx.fill();
          ctx.strokeStyle = allOk ? '#86ffd1' : 'rgba(235, 198, 122, 0.65)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = allOk ? '#d9fff0' : '#ffe8a8';
          ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${nd.label} · Σ ${cur}/${tgt}${allOk ? ' ✓' : ''}`, nd.cx, FRAME_Y - 68);
        }
      }

      // Carved Mahogany & Brass Reckoning Beam
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      const beamGrad = ctx.createLinearGradient(0, BEAM_Y, 0, BEAM_BOTTOM);
      beamGrad.addColorStop(0, '#f4d998');
      beamGrad.addColorStop(0.24, '#c28a38');
      beamGrad.addColorStop(0.76, '#6e4016');
      beamGrad.addColorStop(1, '#3b1e0a');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(FRAME_X - 8, BEAM_Y, FRAME_W + 16, BEAM_H);
      ctx.restore();

      ctx.strokeStyle = 'rgba(255, 240, 196, 0.56)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(FRAME_X - 6, BEAM_Y + 1.5);
      ctx.lineTo(FRAME_X + FRAME_W + 6, BEAM_Y + 1.5);
      ctx.stroke();

      // Crisp numerical tally window inside beam for every column
      for (let i = 0; i < NUM_RODS; i++) {
        const rod = state.rods[i];
        const val = rodValue(rod);
        const isMatch = val === rod.target;
        const bw = 44;
        const bh = 22;

        roundRectPath(rod.x - bw * 0.5, BEAM_Y + 4, bw, bh, 11);
        ctx.fillStyle = rod.locked
          ? '#145947'
          : isMatch
            ? '#1d6f55'
            : val > rod.target
              ? '#72261b'
              : '#182430';
        ctx.fill();
        ctx.strokeStyle = rod.locked
          ? '#86ffd1'
          : val > rod.target
            ? '#ff9375'
            : '#e8c474';
        ctx.lineWidth = 1.9;
        ctx.stroke();

        ctx.fillStyle = rod.locked ? '#e3fff4' : val > rod.target ? '#ffc9ba' : '#fff5de';
        ctx.font = '800 13.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), rod.x, BEAM_Y + 15.5);
      }

      // Timber Main Winch Bridge supporting the lower rail
      drawWoodenDeck(FRAME_X - 36, RAIL_Y + 5, FRAME_W + 72, 16);
      drawGuardRail(FRAME_X - 34, FRAME_X + 6, RAIL_Y + 5, true);
      drawGuardRail(FRAME_X + FRAME_W - 6, FRAME_X + FRAME_W + 34, RAIL_Y + 5, true);
    }

    function drawMedallions() {
      // Subtle carved Target Ledger brass backing rail spanning all 5 target medallions
      const balCount = state.rods.filter((r) => rodValue(r) === r.target).length;
      const allBal = balCount === state.rods.length && state.rods.length > 0;
      roundRectPath(FRAME_X + 12, MEDALLION_Y - 12, FRAME_W - 24, 24, 12);
      ctx.fillStyle = allBal ? 'rgba(20, 89, 71, 0.72)' : 'rgba(54, 32, 18, 0.62)';
      ctx.fill();
      ctx.strokeStyle = allBal ? '#8effd2' : 'rgba(235, 198, 122, 0.52)';
      ctx.lineWidth = allBal ? 2.2 : 1.3;
      ctx.stroke();

      // Small crisp TARGET header tag on left edge of ledger bar
      ctx.save();
      ctx.fillStyle = allBal ? '#d4ffec' : '#fce5ab';
      ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const isFinalLedger = state.mode === 'storm' && state.wave >= 3;
      ctx.fillText(allBal ? 'LOCKED' : isFinalLedger ? 'FINAL' : 'LEDGER', FRAME_X + 34, MEDALLION_Y);
      ctx.fillText(`${balCount}/${NUM_RODS}`, FRAME_X + FRAME_W - 34, MEDALLION_Y);
      if (state.mode === 'storm') {
        const safeCount = state.dockTokens.filter((tk) => !tk.falling && tk.respawn <= 0).length;
        ctx.fillStyle = safeCount <= 3 ? '#ff9d7d' : '#ffe8a8';
        ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`TOKENS ${safeCount}/${state.dockTokens.length}`, STAGE_W * 0.5, FRAME_Y + FRAME_H + 34);
      }
      ctx.restore();

      for (let i = 0; i < NUM_RODS; i++) {
        const rod = state.rods[i];
        const val = rodValue(rod);
        const isBalanced = val === rod.target;
        const diff = rod.target - val;
        const mx = rod.x;
        const my = MEDALLION_Y;
        const isSurge = i === state.surgeRod && !isBalanced && !rod.locked;
        const isSelected = i === state.selectedRod && state.phase === 'playing';
        const r = isSelected ? 27 : 25;

        // Brass neck pedestal joining frame
        ctx.fillStyle = isBalanced || rod.locked ? '#2f9b76' : '#996b27';
        ctx.fillRect(mx - 6, my + 12, 12, FRAME_Y - my - 10);

        if (isSurge) {
          const pulse = 0.5 + 0.3 * Math.sin(state.time * 7);
          ctx.beginPath();
          ctx.arc(mx, my, r + 9, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 224, 110, ${pulse * 0.45})`;
          ctx.fill();
        } else if (rod.lockFlash > 0) {
          ctx.beginPath();
          ctx.arc(mx, my, r + 10 * (1 - rod.lockFlash * 0.3), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(104, 255, 200, ${rod.lockFlash * 0.5})`;
          ctx.fill();
        }

        ctx.save();
        ctx.shadowColor = 'rgba(20, 28, 40, 0.45)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        const bezel = ctx.createRadialGradient(mx - 7, my - 8, 3, mx, my, r);
        if (rod.locked || isBalanced) {
          bezel.addColorStop(0, '#a6ffdc');
          bezel.addColorStop(0.55, '#2fa880');
          bezel.addColorStop(1, '#14523d');
        } else if (isSurge) {
          bezel.addColorStop(0, '#fff7c7');
          bezel.addColorStop(0.55, '#f0b843');
          bezel.addColorStop(1, '#8c5612');
        } else if (diff < 0) {
          bezel.addColorStop(0, '#ffc7b8');
          bezel.addColorStop(0.55, '#d45f45');
          bezel.addColorStop(1, '#6e2315');
        } else {
          bezel.addColorStop(0, '#fff2c8');
          bezel.addColorStop(0.55, '#c9933c');
          bezel.addColorStop(1, '#6b4114');
        }
        ctx.fillStyle = bezel;
        ctx.fill();
        ctx.restore();

        // Inner ivory parchment dial (ALWAYS keeps target numeral visible; check badge when balanced!)
        ctx.beginPath();
        ctx.arc(mx, my, r - 4.5, 0, Math.PI * 2);
        ctx.fillStyle = rod.locked ? '#114d3b' : isBalanced ? '#165e47' : PAL.parchment;
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (rod.locked) {
          ctx.strokeStyle = '#c4ffe6';
          ctx.lineWidth = 3.6;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(mx - 8, my + 1);
          ctx.lineTo(mx - 2, my + 7);
          ctx.lineTo(mx + 9, my - 6);
          ctx.stroke();
        } else if (isBalanced) {
          ctx.fillStyle = '#e0fff2';
          ctx.font = '800 20px Georgia, "Palatino Linotype", serif';
          ctx.fillText(String(rod.target), mx - 4, my + 1);
          ctx.fillStyle = '#86ffd1';
          ctx.font = '900 11px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('✓', mx + 10, my - 6);
        } else {
          ctx.fillStyle = isSurge ? '#7a3d00' : PAL.inkWarm;
          ctx.font = '800 22px Georgia, "Palatino Linotype", serif';
          ctx.fillText(String(rod.target), mx, my + 1);
        }

        // Live delta pill floating cleanly right above each medallion during play
        if (state.phase === 'playing') {
          const label = isBalanced ? 'BALANCED' : diff > 0 ? `+${diff}` : String(diff);
          ctx.fillStyle = isBalanced ? '#8fffd4' : diff > 0 ? '#ffe8a8' : '#ffb096';
          ctx.font = '900 9.5px "Segoe UI", system-ui, sans-serif';
          ctx.fillText(label, mx, my - r - 8);
        } else if (isSurge) {
          ctx.fillStyle = '#fff0a4';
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

      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
      ctx.shadowBlur = isActive ? 10 : 6;
      ctx.shadowOffsetY = 4;

      // Hand-turned biconical wooden Soroban bead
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
        grad.addColorStop(0, kind === 'heaven' ? '#fff3be' : '#baffe5');
        grad.addColorStop(0.45, kind === 'heaven' ? '#e8b04d' : '#3ac99d');
        grad.addColorStop(1, kind === 'heaven' ? '#8c5a18' : '#16634d');
      } else if (kind === 'heaven') {
        grad.addColorStop(0, isActive ? '#ffe4a2' : '#f7be72');
        grad.addColorStop(0.48, isActive ? '#eb8f34' : '#c86c22');
        grad.addColorStop(1, isActive ? '#96400a' : '#6e320b');
      } else {
        grad.addColorStop(0, isActive ? '#96f7e8' : '#58d1c2');
        grad.addColorStop(0.48, isActive ? '#2ebca8' : '#238a80');
        grad.addColorStop(1, isActive ? '#126960' : '#0f4c49');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Facet rim
      ctx.strokeStyle = isHovered
        ? '#fff9dc'
        : isActive
          ? 'rgba(255, 245, 214, 0.78)'
          : 'rgba(255, 245, 214, 0.34)';
      ctx.lineWidth = isHovered ? 2.6 : 1.5;
      ctx.stroke();

      // Turned lacquer ridge highlight
      ctx.beginPath();
      ctx.moveTo(-rx * 0.74, -ry * 0.14);
      ctx.lineTo(rx * 0.74, -ry * 0.14);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Crisp inlaid numeral
      ctx.fillStyle = isActive ? '#fffdf5' : 'rgba(255, 250, 238, 0.88)';
      ctx.font = kind === 'heaven'
        ? '900 16px Georgia, "Palatino Linotype", serif'
        : '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kind === 'heaven' ? '5' : '1', 0, 1);

      ctx.restore();
    }

    function drawBeads() {
      for (let i = 0; i < NUM_RODS; i++) {
        const rod = state.rods[i];
        const isSelectedCol = i === state.selectedRod && state.phase === 'playing';
        const isSelHeaven = isSelectedCol && state.selectedBead.kind === 'heaven';
        const hovHeaven =
          state.hoverTarget &&
          state.hoverTarget.type === 'heaven' &&
          state.hoverTarget.rod === i;
        const dragHeaven =
          state.drag && state.drag.rod === i && state.drag.kind === 'heaven' && state.drag.moved;

        if (isSelHeaven || dragHeaven) {
          drawSelectedBeadReticle(rod.x, rod.heavenY, BEAD_RX + 10, BEAD_RY_HEAVEN + 6, dragHeaven);
        }
        drawSorobanBead(
          rod.x,
          rod.heavenY,
          BEAD_RX + (dragHeaven ? 7 : hovHeaven ? 5.5 : 4),
          BEAD_RY_HEAVEN + (dragHeaven ? 1.5 : 0),
          'heaven',
          rod.heavenActive,
          hovHeaven || isSelHeaven,
          rod.locked || rod.balanced,
          rod.heavenSquash
        );

        for (let b = 0; b < EARTH_COUNT; b++) {
          const isActive = b < rod.earthActive;
          const isSelEarth = isSelectedCol && state.selectedBead.kind === 'earth' && state.selectedBead.index === b;
          const hovEarth =
            state.hoverTarget &&
            state.hoverTarget.type === 'earth_bead' &&
            state.hoverTarget.rod === i &&
            state.hoverTarget.index === b;
          const dragEarth =
            state.drag && state.drag.rod === i && state.drag.kind === 'earth' && state.drag.index === b && state.drag.moved;

          if (isSelEarth || dragEarth) {
            drawSelectedBeadReticle(rod.x, rod.earthY[b], BEAD_RX + 7, BEAD_RY_EARTH + 6, dragEarth);
          }
          drawSorobanBead(
            rod.x,
            rod.earthY[b],
            BEAD_RX + (dragEarth ? 3 : hovEarth ? 1.5 : 0),
            BEAD_RY_EARTH + (dragEarth ? 1.2 : 0),
            'earth',
            isActive,
            hovEarth || isSelEarth,
            rod.locked || rod.balanced,
            rod.earthSquash[b]
          );
        }
      }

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

    function drawSelectedBeadReticle(x, y, rx, ry, isDragging = false) {
      const pulse = 0.55 + 0.3 * Math.sin(state.time * 7);
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = isDragging ? '#fff09e' : `rgba(255, 232, 148, ${pulse})`;
      ctx.lineWidth = isDragging ? 2.6 : 1.9;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -state.time * 18;
      roundRectPath(-rx, -ry, rx * 2, ry * 2, 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    function drawGuidedInstructions() {
    const isGuided =
      state.phase === 'playing' &&
      (state.mode === 'training' || (state.mode === 'voyage' && state.wave === 1));
    if (!isGuided) return;

    const balancedCount = state.rods.filter((r) => rodValue(r) === r.target).length;
    const nextRod = state.rods.find((r) => rodValue(r) !== r.target);

    let msg = '';
    if (!nextRod) {
      msg = 'All 5 columns balanced! Ledger sealed — great work!';
    } else {
      const val = rodValue(nextRod);
      const diff = nextRod.target - val;
      const colName = `COL ${ROMAN_COLS[nextRod.index]}`;
      if (balancedCount === 0) {
        msg = `Step 1 · Drag or click a teal "1" bead UP on ${colName} to match target ${nextRod.target}`;
      } else if (nextRod.target >= 5 && !nextRod.heavenActive) {
        msg = `Step ${balancedCount + 1} · Slide the amber "5" bead DOWN on ${colName} (target ${nextRod.target})`;
      } else if (diff < 0) {
        msg = `${colName} is ${Math.abs(diff)} too high — slide a bead back to reach ${nextRod.target}`;
      } else {
        msg = `Step ${balancedCount + 1} · ${colName} needs +${diff} more — slide ${diff === 1 ? '1 bead' : `${diff} beads`} toward the brass beam`;
      }
    }

    // Crisp translucent guide strip tucked neatly right beneath the bridge
    const gw = 546;
    const gh = 30;
    const gx = STAGE_W * 0.5 - gw * 0.5;
    const gy = RAIL_Y - 52;

    ctx.save();
    roundRectPath(gx, gy, gw, gh, 15);
    ctx.fillStyle = 'rgba(28, 39, 52, 0.88)';
    ctx.fill();
    ctx.strokeStyle = !nextRod ? '#86ffd1' : 'rgba(248, 214, 134, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Soft guiding badge on left
    ctx.fillStyle = !nextRod ? '#86ffd1' : '#ffe59c';
    ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(msg, STAGE_W * 0.5, gy + gh * 0.5 + 0.5);

    // Subtle bobbing golden arrow pointing to the next recommended bead
    if (nextRod) {
      const needHeaven = nextRod.target >= 5 && !nextRod.heavenActive;
      const needReel = rodValue(nextRod) > nextRod.target;
      const earthIdx = needReel
        ? Math.max(0, nextRod.earthActive - 1)
        : Math.min(EARTH_COUNT - 1, nextRod.earthActive);
      const ax = nextRod.x - BEAD_RX - 22;
      const ay = (needHeaven ? nextRod.heavenY : nextRod.earthY[earthIdx]) + Math.sin(state.time * 6) * 4;

      ctx.fillStyle = needReel ? '#ffb096' : '#ffe994';
      ctx.beginPath();
      ctx.moveTo(ax, ay - 7);
      ctx.lineTo(ax + 12, ay);
      ctx.lineTo(ax, ay + 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawColumnInspector() {
      if (state.phase !== 'playing' || state.inspectCol < 0) return;
      const rod = state.rods[state.inspectCol];
      if (!rod) return;

      const val = rodValue(rod);
      const diff = rod.target - val;
      const isBalanced = diff === 0;
      const cardW = 166;
      const cardH = 138;
      const placeRight = state.inspectCol < 3;
      const cx = placeRight
        ? Math.min(FRAME_X + FRAME_W - cardW - 6, rod.x + 56)
        : Math.max(FRAME_X + 6, rod.x - cardW - 56);
      const cy = BEAM_Y + BEAM_H + 18;

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 232, 152, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(rod.x, cy + 16);
      ctx.lineTo(placeRight ? cx : cx + cardW, cy + 16);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.shadowColor = 'rgba(10, 18, 28, 0.52)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      roundRectPath(cx, cy, cardW, 138, 12);
      ctx.fillStyle = 'rgba(26, 36, 48, 0.94)';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = isBalanced ? '#7effcf' : '#e8c474';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = isBalanced ? '#8affd4' : '#fce5ab';
      ctx.font = '800 10.5px Georgia, "Palatino Linotype", serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`COLUMN ${ROMAN_COLS[rod.index]} · INSPECT`, cx + 11, cy + 16);

      ctx.strokeStyle = 'rgba(235, 198, 122, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + 10, cy + 28);
      ctx.lineTo(cx + cardW - 10, cy + 28);
      ctx.stroke();

      const cableText = rod.snappedTimer > 0
        ? `SNAPPED ${rod.snappedTimer.toFixed(1)}s`
        : rod.unstableTimer > 0
          ? 'UNSTABLE'
          : 'STABLE';
      const cableCol = rod.snappedTimer > 0 ? '#ff9d7d' : rod.unstableTimer > 0 ? '#ffca75' : '#8affd4';
      const rows = [
        ['Target', String(rod.target), '#ffe8a8'],
        ['Current Sum', String(val), isBalanced ? '#8affd4' : diff < 0 ? '#ffb096' : '#fff5de'],
        ['Delta', isBalanced ? 'BALANCED ✓' : diff > 0 ? `NEED +${diff}` : `OVER ${diff}`, isBalanced ? '#8affd4' : diff < 0 ? '#ff9d7d' : '#fce5ab'],
        ['Heaven (5)', `${rod.heavenActive ? 1 : 0} × 5 = ${rod.heavenActive ? 5 : 0}`, '#f7be72'],
        ['Earth (1)', `${rod.earthActive} × 1 = ${rod.earthActive}`, '#72e3d4'],
        ['Winch Cable', cableText, cableCol],
      ];

      rows.forEach(([k, v, col], idx) => {
        const ry = cy + 43 + idx * 16;
        ctx.fillStyle = 'rgba(248, 236, 212, 0.72)';
        ctx.font = '600 10.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(k, cx + 11, ry);

        ctx.fillStyle = col;
        ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(v, cx + cardW - 11, ry);
      });

      ctx.restore();
    }

    function drawCrabsAndPearls() {
      // Floating Amber Wind-Tokens (+5s)
      for (const p of state.pearls) {
        ctx.save();
        ctx.translate(p.x, p.y);
        const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, p.r + 16);
        glow.addColorStop(0, 'rgba(255, 240, 165, 0.78)');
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

      // Copper Clockwork Sky-Beetles (hazards crawling winch cables)
      for (const c of state.crabs) {
        ctx.save();
        ctx.translate(c.x, c.y);

        const wiggle = Math.sin(c.phase) * 0.14;
        ctx.rotate(wiggle);

        ctx.save();
        ctx.rotate(-wiggle);
        ctx.strokeStyle = 'rgba(255, 110, 82, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, BEAM_Y + BEAM_H * 0.5 - c.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Fluttering brass clockwork wings
        const wingFlap = Math.sin(state.time * 28 + c.id) * 0.25;
        ctx.fillStyle = 'rgba(255, 240, 198, 0.65)';
        ctx.save();
        ctx.rotate(-0.4 + wingFlap);
        ctx.beginPath();
        ctx.ellipse(-18, -2, 11, 5, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.rotate(0.4 - wingFlap);
        ctx.beginPath();
        ctx.ellipse(18, -2, 11, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Copper armored carapace
        const cg = ctx.createRadialGradient(-4, -5, 2, 0, 0, 17);
        cg.addColorStop(0, '#ff9c7d');
        cg.addColorStop(0.55, '#d64c33');
        cg.addColorStop(1, '#751c12');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd5a8';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#fff5b8';
        ctx.beginPath();
        ctx.arc(-5, -3 * -c.dir, 2.5, 0, Math.PI * 2);
        ctx.arc(5, -3 * -c.dir, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function drawHarpoonAndRail() {
      // Brass track rail atop the wooden winch bridge
      const railW = FRAME_W + 26;
      const railX = FRAME_X - 13;
      roundRectPath(railX, RAIL_Y - 5, railW, 10, 5);
      const rg = ctx.createLinearGradient(0, RAIL_Y - 5, 0, RAIL_Y + 5);
      rg.addColorStop(0, '#f2d492');
      rg.addColorStop(0.5, '#8c5c1e');
      rg.addColorStop(1, '#44250b');
      ctx.fillStyle = rg;
      ctx.fill();

      for (let i = 0; i < NUM_RODS; i++) {
        ctx.beginPath();
        ctx.arc(ROD_XS[i], RAIL_Y, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = i === state.selectedRod ? '#fff2bd' : '#a87830';
        ctx.fill();
      }

      const cx = state.carriageX;
      const cy = RAIL_Y + state.carriageRecoil * 0.45;
      const aimTargetX = state.harpoon ? state.harpoon.x : ROD_XS[state.selectedRod];
      const aimTargetY = state.harpoon ? state.harpoon.y : BEAM_Y + 14;
      const aimAngle = Math.atan2(aimTargetY - (cy - 24), aimTargetX - cx) + Math.PI * 0.5;
      const barrelAngle = state.harpoon ? aimAngle * 0.65 : 0;

      // Live braided winch tether cable attached directly to any dragged bead (with tension color & transfer arc!)
      if (state.drag && state.drag.moved) {
        const dr = state.rods[state.drag.rod];
        if (dr) {
          const beadY = state.drag.kind === 'heaven' ? dr.heavenY : dr.earthY[state.drag.index];
          const over = state.drag.overStretch || 0;
          const strained = over > 16;
          const jitter = strained ? Math.sin(state.time * 75) * Math.min(5, over * 0.1) : 0;
          const tetherCol = strained ? '#ff9d70' : '#ffe588';

          // Main braided tether from carriage winch drum up to bead
          drawBraidedTether(cx, cy - 22, dr.x, beadY, jitter, state.time * 40, strained ? 1.0 : 0.92, tetherCol, 3.0);

          // Cross-column value transfer preview arc when dragged sideways onto another column!
          if (state.drag.targetRod !== state.drag.rod) {
            const valid = canTransferBead(state.drag.rod, state.drag.targetRod, state.drag.kind);
            const tx = ROD_XS[state.drag.targetRod];
            const previewCol = valid ? '#7effcf' : '#ff8a6b';
            drawBraidedTether(dr.x, beadY, tx, beadY, valid ? 3 : 6, state.time * 28, 0.72, previewCol, 2.6);

            ctx.save();
            ctx.fillStyle = previewCol;
            ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(valid ? `MOVE ${state.drag.kind === 'heaven' ? 5 : 1}` : 'FULL', (dr.x + tx) * 0.5, beadY - 18);
            ctx.restore();
          }

          // Brass grappling clamp ring on dragged bead
          ctx.save();
          ctx.beginPath();
          ctx.arc(dr.x, beadY, strained ? 9 : 7.5, 0, Math.PI * 2);
          ctx.fillStyle = strained ? 'rgba(255, 138, 96, 0.35)' : 'rgba(255, 240, 180, 0.35)';
          ctx.fill();
          ctx.strokeStyle = tetherCol;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Live braided winch cable & barbed brass harpoon head
      if (state.harpoon) {
        const hp = state.harpoon;
        const tension = hp.phase === 'extend' ? 0.98 : 0.52;
        const whip = hp.phase === 'retract' ? Math.sin(state.time * 48) * 11 : 1.5;
        drawBraidedTether(
          cx,
          cy - 22,
          hp.x,
          hp.y,
          whip,
          state.time * 36,
          tension,
          hp.isOverdrive ? '#ffe88a' : '#ecd4a4',
          hp.isOverdrive ? 3.5 : 2.8
        );

        ctx.save();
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

      // Harpoon Winch Carriage Skiff
      ctx.save();
      ctx.translate(cx, cy);

      // Flanged spinning rail wheels
      drawPulleyWheel(-22, 10, 8, state.wheelAngle);
      drawPulleyWheel(22, 10, 8, state.wheelAngle);

      // Carved mahogany winch deck
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      ctx.beginPath();
      ctx.moveTo(-40, -6);
      ctx.lineTo(40, -6);
      ctx.lineTo(32, 11);
      ctx.lineTo(-32, 11);
      ctx.closePath();
      const hullGrad = ctx.createLinearGradient(0, -6, 0, 11);
      hullGrad.addColorStop(0, '#854a24');
      hullGrad.addColorStop(1, '#3b1d0c');
      ctx.fillStyle = hullGrad;
      ctx.fill();
      ctx.strokeStyle = state.overdriveTimer > 0 ? '#ffeb9a' : '#d8a64f';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.shadowColor = 'transparent';

      // Brass swivel dome
      ctx.beginPath();
      ctx.arc(0, -6, 17, Math.PI, 0);
      const dome = ctx.createRadialGradient(-5, -15, 2, 0, -6, 18);
      dome.addColorStop(0, '#fff2c4');
      dome.addColorStop(0.55, '#d49a3d');
      dome.addColorStop(1, '#6b4214');
      ctx.fillStyle = dome;
      ctx.fill();

      // Launch rail & resting harpoon spear
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(barrelAngle);
      ctx.fillStyle = '#472811';
      ctx.fillRect(-5, -22, 10, 22);
      ctx.strokeStyle = '#e3b868';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-5, -22, 10, 22);

      if (!state.harpoon && !(state.drag && state.drag.moved)) {
        ctx.fillStyle = state.overdriveTimer > 0 ? '#fff0a3' : '#f5d896';
        ctx.strokeStyle = '#6e4516';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(8, -16);
        ctx.lineTo(0, -21);
        ctx.lineTo(-8, -16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Winch drum jewel indicator
      ctx.beginPath();
      ctx.arc(0, -4, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = state.overdriveTimer > 0 ? '#ffe680' : '#4ae3cf';
      ctx.fill();
      ctx.strokeStyle = '#fff5d4';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.restore();
    }

    function drawEffects() {
      // Recoiling / snapping elastic tether animations
      for (const st of state.snapTethers) {
        const ratio = clamp(st.life / st.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = ratio;
        drawBraidedTether(
          st.x1,
          st.y1,
          st.x2,
          st.y2,
          st.amp * ratio,
          st.phase,
          0.75 + 0.25 * (1 - ratio),
          st.color,
          2.6
        );
        ctx.restore();
      }

      // Cross-column flying bead value-transfer arcs
      for (const tr of state.transfers) {
        const t = 1 - clamp(tr.life / tr.maxLife, 0, 1);
        const ease = t * (2 - t);
        const bx = lerp(tr.x1, tr.x2, ease);
        const by = lerp(tr.y1, tr.y2, ease) - Math.sin(t * Math.PI) * 34;
        drawBraidedTether(tr.x1, tr.y1, bx, by, 4 * (1 - t), state.time * 30, 0.85, '#ffe899', 2.2);
        drawSorobanBead(
          bx,
          by,
          tr.kind === 'heaven' ? BEAD_RX + 4 : BEAD_RX,
          tr.kind === 'heaven' ? BEAD_RY_HEAVEN : BEAD_RY_EARTH,
          tr.kind,
          true,
          true,
          false,
          0
        );
      }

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

      for (const pp of state.popups) {
        const a = clamp(pp.life / (pp.maxLife * 0.65), 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `900 ${pp.size}px "Segoe UI", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(26, 20, 14, 0.85)';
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

      // Atmospheric Sky-Whale Harbour background
      drawSkyAndAtmosphere();

      const sx = (state.shakeEnabled && state.shakeMag > 0) ? (Math.random() - 0.5) * 2 * state.shakeMag : 0;
      const sy = (state.shakeEnabled && state.shakeMag > 0) ? (Math.random() - 0.5) * 2 * state.shakeMag : 0;

      ctx.save();
      ctx.translate(view.offsetX + sx, view.offsetY + sy);
      ctx.scale(view.scale, view.scale);

      // Elevated floating cloud docks, bridges, ledges, tokens & mooring cables
      drawFloatingCloudDocks();

      // Central carved wooden Abacus with winch pulleys & numerical columns
      drawWoodenAbacusFrame();
      drawMedallions();
      drawBeads();
      drawCrabsAndPearls();
      drawHarpoonAndRail();
      drawGuidedInstructions();
      drawColumnInspector();
      drawEffects();

      ctx.restore();

      // Foreground soft translucent cloud wisps sweeping lower edge
      drawCloudLayer(2, view.cw, view.ch);

      // Compact live Wind Gust warning banner rendered cleanly in upper sky
      drawWindWarningBanner();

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
    initAtmosphere();
    updateMuteUI();
    state.best = loadBest('training');
    refreshProgressUI();
    setupMenuPreview();
    resize();
    requestAnimationFrame(frame);
  }) ();
