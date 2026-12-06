(() => {
  'use strict';

  // =========================================================================
  // CONSTANTS & PALETTE
  // =========================================================================
  const WORLD_W = 1280;
  const WORLD_H = 720;
  const STORAGE_KEY = 'lunar_factory_g0191_save_v1';

  const PALETTE = {
    basaltGrey: '#2b303a',
    regolithSlate: '#434a59',
    craterCharcoal: '#161920',
    spaceObsidian: '#090b10',
    aerospaceWhite: '#eef2f7',
    titaniumSilver: '#9aa5b4',
    telemetryBlue: '#3b82f6',
    cyanHe3: '#22d3ee',
    solarGold: '#f59e0b',
    ilmeniteViolet: '#818cf8',
    routeLaser: '#38bdf8',
    hazardAmber: '#f97316',
    criticalRed: '#ef4444',
    emeraldOk: '#10b981',
    mintTelemetry: '#34d399'
  };

  const MINERAL_TYPES = {
    REGOLITH: {
      key: 'REGOLITH',
      name: 'Regolith',
      shortLabel: 'ORE',
      unitsPerLoad: 10,
      pointsPerUnit: 10,
      mineDuration: 1.85,
      color: '#cbd5e1',
      glow: '#f59e0b',
      crystalColor: '#94a3b8'
    },
    ILMENITE: {
      key: 'ILMENITE',
      name: 'Ilmenite',
      shortLabel: 'ILM',
      unitsPerLoad: 15,
      pointsPerUnit: 20,
      mineDuration: 2.75,
      color: '#818cf8',
      glow: '#818cf8',
      crystalColor: '#a5b4fc'
    },
    HELIUM3: {
      key: 'HELIUM3',
      name: 'Helium-3',
      shortLabel: 'He-3',
      unitsPerLoad: 25,
      pointsPerUnit: 35,
      mineDuration: 3.7,
      color: '#22d3ee',
      glow: '#22d3ee',
      crystalColor: '#67e8f9'
    }
  };

  const ROVER_STATES = {
    IDLE: 'IDLE',
    MOVING_TO_NODE: 'MOVING_TO_NODE',
    MINING: 'MINING',
    RETURNING_TO_HUB: 'RETURNING_TO_HUB',
    CHARGING: 'CHARGING',
    STUNNED: 'STUNNED'
  };

  const GAME_STATES = {
    MENU: 'MENU',
    HOW_TO_PLAY: 'HOW_TO_PLAY',
    LEVEL_SELECT: 'LEVEL_SELECT',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY'
  };

  // =========================================================================
  // LEVEL DEFINITIONS (EXACTLY 2 LEVELS AS SPECIFIED)
  // =========================================================================
  const LEVELS = {
    1: {
      id: 1,
      hudLabel: 'LEVEL 1: TRAINING',
      name: 'TRANQUILLITY TRAINING BASIN',
      quota: 150,
      timeLimit: null,
      hub: { x: 640, y: 395, radius: 54 },
      nodes: [
        { id: 'n1', type: 'REGOLITH', x: 280, y: 315, radius: 34, label: 'REGOLITH VEIN A' },
        { id: 'n2', type: 'REGOLITH', x: 1000, y: 315, radius: 34, label: 'REGOLITH VEIN B' },
        { id: 'n3', type: 'ILMENITE', x: 640, y: 585, radius: 35, label: 'ILMENITE DEPOSIT' }
      ],
      solarPads: [
        { id: 'p1', x: 430, y: 530, radius: 40, label: 'SOLAR PAD 01' }
      ],
      roverSpawns: [
        { x: 545, y: 395 },
        { x: 735, y: 395 }
      ],
      blockers: []
    },
    2: {
      id: 2,
      hudLabel: 'LEVEL 2: ESCALATION',
      name: 'SHACKLETON PATROL SECTOR',
      quota: 250,
      timeLimit: 90,
      hub: { x: 640, y: 445, radius: 54 },
      nodes: [
        { id: 'n1', type: 'REGOLITH', x: 230, y: 575, radius: 34, label: 'REGOLITH FIELD' },
        { id: 'n2', type: 'ILMENITE', x: 1055, y: 575, radius: 35, label: 'ILMENITE VEIN' },
        { id: 'n3', type: 'HELIUM3', x: 250, y: 215, radius: 36, label: 'HELIUM-3 VENT A' },
        { id: 'n4', type: 'HELIUM3', x: 1030, y: 215, radius: 36, label: 'HELIUM-3 VENT B' }
      ],
      solarPads: [
        { id: 'p1', x: 455, y: 520, radius: 40, label: 'SOLAR PAD W' },
        { id: 'p2', x: 795, y: 520, radius: 40, label: 'SOLAR PAD E' }
      ],
      roverSpawns: [
        { x: 550, y: 445 },
        { x: 730, y: 445 },
        { x: 640, y: 355 }
      ],
      blockers: [
        {
          id: 'b1',
          ax: 195,
          ay: 325,
          bx: 1085,
          by: 325,
          speed: 170,
          radius: 25,
          progress: 0.15,
          dir: 1,
          label: 'PATROL SWEEPER ALPHA'
        },
        {
          id: 'b2',
          ax: 890,
          ay: 600,
          bx: 990,
          by: 245,
          speed: 145,
          radius: 25,
          progress: 0.75,
          dir: -1,
          label: 'PATROL SWEEPER BETA'
        }
      ]
    }
  };

  // =========================================================================
  // PERSISTENCE (localStorage)
  // =========================================================================
  const defaultSave = () => ({
    level1Complete: false,
    level2Unlocked: false,
    bestScores: { 1: 0, 2: 0 },
    stars: { 1: 0, 2: 0 },
    soundEnabled: true
  });

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      return {
        level1Complete: Boolean(parsed.level1Complete),
        level2Unlocked: Boolean(parsed.level2Unlocked),
        bestScores: {
          1: Number(parsed.bestScores && parsed.bestScores[1]) || 0,
          2: Number(parsed.bestScores && parsed.bestScores[2]) || 0
        },
        stars: {
          1: Number(parsed.stars && parsed.stars[1]) || 0,
          2: Number(parsed.stars && parsed.stars[2]) || 0
        },
        soundEnabled: parsed.soundEnabled !== undefined ? Boolean(parsed.soundEnabled) : true
      };
    } catch {
      return defaultSave();
    }
  }

  function persistSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }

  // =========================================================================
  // PROCEDURAL WEB AUDIO ENGINE
  // =========================================================================
  class SoundEngine {
    constructor(enabled) {
      this.enabled = enabled;
      this.ctx = null;
      this.lastDrillSound = 0;
      this.lastChargeSound = 0;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setEnabled(val) {
      this.enabled = val;
      if (val) this.ensureContext();
    }

    playTone(freq, duration, type = 'sine', gainPeak = 0.08, endFreq = null, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this.playTone(680, 0.06, 'triangle', 0.05, 420);
    }

    playSelect() {
      this.playTone(520, 0.07, 'sine', 0.06, 780);
    }

    playAssign() {
      this.playTone(540, 0.08, 'triangle', 0.07, 880);
      this.playTone(880, 0.1, 'sine', 0.05, 1120, 0.05);
    }

    playDrillTick() {
      const nowMs = performance.now();
      if (nowMs - this.lastDrillSound < 190) return;
      this.lastDrillSound = nowMs;
      this.playTone(155 + Math.random() * 45, 0.07, 'sawtooth', 0.02, 110);
    }

    playChargePulse() {
      const nowMs = performance.now();
      if (nowMs - this.lastChargeSound < 550) return;
      this.lastChargeSound = nowMs;
      this.playTone(440, 0.16, 'sine', 0.028, 660);
    }

    playDeliver(mineralKey) {
      if (mineralKey === 'HELIUM3') {
        this.playTone(587.33, 0.12, 'triangle', 0.08);
        this.playTone(880, 0.14, 'sine', 0.08, null, 0.06);
        this.playTone(1174.66, 0.22, 'sine', 0.07, null, 0.12);
      } else if (mineralKey === 'ILMENITE') {
        this.playTone(523.25, 0.11, 'triangle', 0.07);
        this.playTone(783.99, 0.18, 'sine', 0.065, null, 0.06);
      } else {
        this.playTone(440, 0.1, 'triangle', 0.06);
        this.playTone(659.25, 0.14, 'sine', 0.055, null, 0.05);
      }
    }

    playCollision() {
      this.playTone(190, 0.22, 'sawtooth', 0.11, 55);
      this.playTone(320, 0.14, 'square', 0.06, 80, 0.02);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.24, 'triangle', 0.08, null, idx * 0.09);
      });
    }

    playGameOver() {
      this.playTone(330, 0.22, 'sawtooth', 0.07, 220, 0);
      this.playTone(220, 0.35, 'sawtooth', 0.07, 98, 0.18);
    }
  }

  // =========================================================================
  // UTILITY MATH
  // =========================================================================
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  const lerp = (a, b, t) => a + (b - a) * t;

  function angleLerp(current, target, t) {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * t;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function starsText(count) {
    return '\u2605'.repeat(count) + '\u2606'.repeat(3 - count);
  }

  // =========================================================================
  // PRE-GENERATED BACKDROP ART (STARFIELD + CRATERS)
  // =========================================================================
  function createBackdropData() {
    // Deterministic seeded PRNG so the lunar surface looks handcrafted & consistent
    let seed = 19101969;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const stars = [];
    for (let i = 0; i < 120; i++) {
      stars.push({
        x: rand() * WORLD_W,
        y: rand() * 145,
        r: 0.5 + rand() * 1.6,
        alpha: 0.35 + rand() * 0.65,
        twinkleSpeed: 1 + rand() * 2.5,
        phase: rand() * Math.PI * 2
      });
    }

    const craters = [];
    for (let i = 0; i < 28; i++) {
      craters.push({
        x: 40 + rand() * (WORLD_W - 80),
        y: 135 + rand() * (WORLD_H - 165),
        rx: 22 + rand() * 58,
        ry: 14 + rand() * 34,
        depth: 0.3 + rand() * 0.5
      });
    }

    const pebbles = [];
    for (let i = 0; i < 95; i++) {
      pebbles.push({
        x: 20 + rand() * (WORLD_W - 40),
        y: 125 + rand() * (WORLD_H - 140),
        r: 1 + rand() * 2.5,
        shade: rand() > 0.5 ? '#525b6e' : '#1b1f27'
      });
    }

    const dustMotes = [];
    for (let i = 0; i < 26; i++) {
      dustMotes.push({
        x: rand() * WORLD_W,
        y: 120 + rand() * (WORLD_H - 130),
        vx: 4 + rand() * 10,
        vy: -2 + rand() * 4,
        r: 1 + rand() * 1.8,
        alpha: 0.12 + rand() * 0.25
      });
    }

    return { stars, craters, pebbles, dustMotes };
  }

  // =========================================================================
  // MAIN GAME CONTROLLER
  // =========================================================================
  class LunarFactoryGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.save = loadSave();
      this.sound = new SoundEngine(this.save.soundEnabled);
      this.backdrop = createBackdropData();

      this.state = GAME_STATES.MENU;
      this.previousOverlayReturn = GAME_STATES.MENU;
      this.currentLevelId = 1;
      this.elapsed = 0;
      this.rafId = null;
      this.lastFrameTime = 0;

      // Simulation entities
      this.hub = null;
      this.nodes = [];
      this.solarPads = [];
      this.rovers = [];
      this.blockers = [];
      this.particles = [];
      this.popups = [];

      // Mission metrics
      this.quota = 150;
      this.extractedUnits = 0;
      this.score = 0;
      this.timeRemaining = null;
      this.collisions = 0;
      this.deliveriesByType = { REGOLITH: 0, ILMENITE: 0, HELIUM3: 0 };
      this.screenShake = 0;

      // Input / Interaction state
      this.selectedRoverId = null;
      this.dragState = null; // { roverId, x, y, hoveredTarget }
      this.hoverTarget = null;
      this.tutorialStage = 0; // 0: select/drag rover, 1: wait delivery, 2: done

      // Attract mode timer
      this.attractMode = true;

      this.cacheDom();
      this.bindEvents();
      this.loadLevel(1, true);
      this.syncMenuStats();
      this.updateSoundButtons();
      this.showOverlay(GAME_STATES.MENU);
      this.startLoop();
    }

    cacheDom() {
      this.dom = {
        hudTop: document.getElementById('hud-top'),
        hudBottom: document.getElementById('hud-bottom'),
        hudLevelLabel: document.getElementById('hud-level-label'),
        hudSectorName: document.getElementById('hud-sector-name'),
        hudQuotaText: document.getElementById('hud-quota-text'),
        hudQuotaFill: document.getElementById('hud-quota-fill'),
        hudTimer: document.getElementById('hud-timer'),
        hudScore: document.getElementById('hud-score'),
        hudSoundBtn: document.getElementById('btn-hud-sound'),
        hudSoundIcon: document.getElementById('hud-sound-icon'),
        hudFleetCount: document.getElementById('hud-fleet-count'),
        fleetCards: document.getElementById('fleet-cards'),
        tutorialBanner: document.getElementById('tutorial-banner'),
        tutorialText: document.getElementById('tutorial-text'),

        overlayMenu: document.getElementById('overlay-menu'),
        overlayLevels: document.getElementById('overlay-levels'),
        overlayHowto: document.getElementById('overlay-howto'),
        overlayPause: document.getElementById('overlay-pause'),
        overlayComplete: document.getElementById('overlay-complete'),
        overlayGameover: document.getElementById('overlay-gameover'),
        overlayVictory: document.getElementById('overlay-victory'),

        menuSoundState: document.getElementById('menu-sound-state'),
        menuBest1: document.getElementById('menu-best-1'),
        menuBest2: document.getElementById('menu-best-2'),

        cardL2: document.getElementById('card-level-2'),
        btnPlayL2: document.getElementById('btn-play-l2'),
        l1Stars: document.getElementById('l1-stars'),
        l1Best: document.getElementById('l1-best'),
        l2Stars: document.getElementById('l2-stars'),
        l2Best: document.getElementById('l2-best'),

        completeTitle: document.getElementById('complete-title'),
        completeStars: document.getElementById('complete-stars'),
        completeUnits: document.getElementById('complete-units'),
        completeBreakdown: document.getElementById('complete-breakdown'),
        completeEfficiency: document.getElementById('complete-efficiency'),
        completeTimebonus: document.getElementById('complete-timebonus'),
        completeScore: document.getElementById('complete-score'),

        gameoverReason: document.getElementById('gameover-reason'),
        gameoverQuota: document.getElementById('gameover-quota'),
        gameoverScore: document.getElementById('gameover-score'),

        victoryStars: document.getElementById('victory-stars'),
        victoryUnits: document.getElementById('victory-units'),
        victoryTime: document.getElementById('victory-time'),
        victoryEfficiency: document.getElementById('victory-efficiency'),
        victoryScore: document.getElementById('victory-score'),
        victoryCampaign: document.getElementById('victory-campaign')
      };
    }

    bindEvents() {
      // Main Menu
      document.getElementById('btn-start-mission').addEventListener('click', () => {
        this.sound.playClick();
        const startLvl = this.save.level2Unlocked && !this.save.stars[2] ? 2 : 1;
        this.startMission(startLvl);
      });

      document.getElementById('btn-level-select').addEventListener('click', () => {
        this.sound.playClick();
        this.syncMenuStats();
        this.showOverlay(GAME_STATES.LEVEL_SELECT);
      });

      document.getElementById('btn-how-to-play').addEventListener('click', () => {
        this.sound.playClick();
        this.previousOverlayReturn = GAME_STATES.MENU;
        this.showOverlay(GAME_STATES.HOW_TO_PLAY);
      });

      document.getElementById('btn-menu-sound').addEventListener('click', () => {
        this.toggleSound();
      });

      // Level Select
      document.getElementById('btn-levels-back').addEventListener('click', () => {
        this.sound.playClick();
        this.showOverlay(GAME_STATES.MENU);
      });

      document.getElementById('btn-play-l1').addEventListener('click', () => {
        this.sound.playClick();
        this.startMission(1);
      });

      document.getElementById('btn-play-l2').addEventListener('click', () => {
        if (!this.save.level2Unlocked) return;
        this.sound.playClick();
        this.startMission(2);
      });

      // How to Play
      const closeHowTo = () => {
        this.sound.playClick();
        this.showOverlay(this.previousOverlayReturn);
      };
      document.getElementById('btn-howto-close').addEventListener('click', closeHowTo);
      document.getElementById('btn-howto-deploy').addEventListener('click', closeHowTo);

      // HUD Controls
      this.dom.hudSoundBtn.addEventListener('click', () => this.toggleSound());
      document.getElementById('btn-hud-pause').addEventListener('click', () => this.togglePause());
      document.getElementById('btn-hud-restart').addEventListener('click', () => {
        this.sound.playClick();
        this.startMission(this.currentLevelId);
      });

      // Pause Overlay
      document.getElementById('btn-pause-resume').addEventListener('click', () => this.togglePause());
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        this.sound.playClick();
        this.startMission(this.currentLevelId);
      });
      document.getElementById('btn-pause-howto').addEventListener('click', () => {
        this.sound.playClick();
        this.previousOverlayReturn = GAME_STATES.PAUSED;
        this.showOverlay(GAME_STATES.HOW_TO_PLAY);
      });
      document.getElementById('btn-pause-menu').addEventListener('click', () => {
        this.sound.playClick();
        this.returnToMenu();
      });

      // Level Complete
      document.getElementById('btn-complete-next').addEventListener('click', () => {
        this.sound.playClick();
        this.startMission(2);
      });
      document.getElementById('btn-complete-replay').addEventListener('click', () => {
        this.sound.playClick();
        this.startMission(this.currentLevelId);
      });
      document.getElementById('btn-complete-menu').addEventListener('click', () => {
        this.sound.playClick();
        this.returnToMenu();
      });

      // Game Over
      document.getElementById('btn-gameover-retry').addEventListener('click', () => {
        this.sound.playClick();
        this.startMission(this.currentLevelId);
      });
      document.getElementById('btn-gameover-menu').addEventListener('click', () => {
        this.sound.playClick();
        this.returnToMenu();
      });

      // Victory
      document.getElementById('btn-victory-replay').addEventListener('click', () => {
        this.sound.playClick();
        this.startMission(2);
      });
      document.getElementById('btn-victory-menu').addEventListener('click', () => {
        this.sound.playClick();
        this.returnToMenu();
      });

      // Canvas Pointer Controls (Mouse + Touch unified via Pointer Events)
      this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
      window.addEventListener('pointermove', (e) => this.onPointerMove(e));
      window.addEventListener('pointerup', (e) => this.onPointerUp(e));

      // Keyboard Shortcuts
      window.addEventListener('keydown', (e) => this.onKeyDown(e));
    }

    // =========================================================================
    // STATE TRANSITIONS & UI SYNC
    // =========================================================================
    showOverlay(targetState) {
      this.state = targetState;
      const overlays = [
        this.dom.overlayMenu,
        this.dom.overlayLevels,
        this.dom.overlayHowto,
        this.dom.overlayPause,
        this.dom.overlayComplete,
        this.dom.overlayGameover,
        this.dom.overlayVictory
      ];
      overlays.forEach((el) => el.classList.add('hidden'));

      const inGame = targetState === GAME_STATES.PLAYING || targetState === GAME_STATES.PAUSED ||
        targetState === GAME_STATES.LEVEL_COMPLETE || targetState === GAME_STATES.GAME_OVER ||
        targetState === GAME_STATES.VICTORY ||
        (targetState === GAME_STATES.HOW_TO_PLAY && this.previousOverlayReturn === GAME_STATES.PAUSED);

      this.dom.hudTop.classList.toggle('hidden', !inGame);
      this.dom.hudBottom.classList.toggle('hidden', !inGame);

      if (targetState === GAME_STATES.MENU) this.dom.overlayMenu.classList.remove('hidden');
      if (targetState === GAME_STATES.LEVEL_SELECT) this.dom.overlayLevels.classList.remove('hidden');
      if (targetState === GAME_STATES.HOW_TO_PLAY) this.dom.overlayHowto.classList.remove('hidden');
      if (targetState === GAME_STATES.PAUSED) this.dom.overlayPause.classList.remove('hidden');
      if (targetState === GAME_STATES.LEVEL_COMPLETE) this.dom.overlayComplete.classList.remove('hidden');
      if (targetState === GAME_STATES.GAME_OVER) this.dom.overlayGameover.classList.remove('hidden');
      if (targetState === GAME_STATES.VICTORY) this.dom.overlayVictory.classList.remove('hidden');

      this.updateTutorialBanner();
    }

    syncMenuStats() {
      this.dom.menuBest1.textContent = this.save.bestScores[1] > 0
        ? `${this.save.bestScores[1].toLocaleString()} (${starsText(this.save.stars[1])})`
        : '--';
      this.dom.menuBest2.textContent = this.save.bestScores[2] > 0
        ? `${this.save.bestScores[2].toLocaleString()} (${starsText(this.save.stars[2])})`
        : this.save.level2Unlocked ? 'UNLOCKED' : 'LOCKED';

      this.dom.l1Stars.textContent = starsText(this.save.stars[1]);
      this.dom.l1Best.textContent = this.save.bestScores[1] > 0 ? `Best: ${this.save.bestScores[1].toLocaleString()}` : 'Best: --';

      this.dom.l2Stars.textContent = starsText(this.save.stars[2]);
      this.dom.l2Best.textContent = this.save.bestScores[2] > 0 ? `Best: ${this.save.bestScores[2].toLocaleString()}` : 'Best: --';

      if (this.save.level2Unlocked) {
        this.dom.cardL2.classList.remove('locked');
        this.dom.btnPlayL2.disabled = false;
        this.dom.btnPlayL2.textContent = 'DEPLOY';
      } else {
        this.dom.cardL2.classList.add('locked');
        this.dom.btnPlayL2.disabled = true;
        this.dom.btnPlayL2.textContent = 'LOCKED (CLEAR L1)';
      }
    }

    toggleSound() {
      const next = !this.sound.enabled;
      this.sound.setEnabled(next);
      this.save.soundEnabled = next;
      persistSave(this.save);
      this.updateSoundButtons();
      if (next) this.sound.playClick();
    }

    updateSoundButtons() {
      const on = this.sound.enabled;
      this.dom.menuSoundState.textContent = on ? 'ON' : 'OFF';
      this.dom.hudSoundIcon.textContent = on ? 'SFX ON' : 'SFX OFF';
      this.dom.hudSoundBtn.classList.toggle('muted', !on);
    }

    returnToMenu() {
      this.attractMode = true;
      this.loadLevel(1, true);
      this.syncMenuStats();
      this.showOverlay(GAME_STATES.MENU);
    }

    startMission(levelId) {
      this.attractMode = false;
      this.loadLevel(levelId, false);
      this.showOverlay(GAME_STATES.PLAYING);
      this.sound.playSelect();
    }

    togglePause() {
      if (this.state === GAME_STATES.PLAYING) {
        this.sound.playClick();
        this.showOverlay(GAME_STATES.PAUSED);
      } else if (this.state === GAME_STATES.PAUSED) {
        this.sound.playClick();
        this.showOverlay(GAME_STATES.PLAYING);
      }
    }

    // =========================================================================
    // LEVEL INITIALIZATION
    // =========================================================================
    loadLevel(levelId, isAttract) {
      const cfg = LEVELS[levelId];
      this.currentLevelId = levelId;
      this.quota = cfg.quota;
      this.extractedUnits = 0;
      this.score = 0;
      this.timeRemaining = cfg.timeLimit;
      this.collisions = 0;
      this.deliveriesByType = { REGOLITH: 0, ILMENITE: 0, HELIUM3: 0 };
      this.screenShake = 0;
      this.dragState = null;
      this.hoverTarget = null;
      this.particles = [];
      this.popups = [];
      this.tutorialStage = levelId === 1 && !isAttract ? 0 : 99;

      this.hub = {
        x: cfg.hub.x,
        y: cfg.hub.y,
        radius: cfg.hub.radius,
        pulse: 0,
        radarAngle: 0
      };

      this.nodes = cfg.nodes.map((n) => ({
        ...n,
        mineral: MINERAL_TYPES[n.type],
        pulse: Math.random() * Math.PI * 2,
        activeMiners: 0
      }));

      this.solarPads = cfg.solarPads.map((p) => ({
        ...p,
        pulse: Math.random() * Math.PI * 2
      }));

      this.rovers = cfg.roverSpawns.map((sp, idx) => ({
        id: idx + 1,
        name: `ROVER 0${idx + 1}`,
        x: sp.x,
        y: sp.y,
        vx: 0,
        vy: 0,
        angle: idx % 2 === 0 ? Math.PI : 0,
        radius: 19,
        speed: 132,
        state: ROVER_STATES.IDLE,
        assignedNodeId: null,
        targetPadId: null,
        cargo: 0,
        maxCargo: 25,
        cargoType: null,
        battery: 100,
        dust: 0,
        mineTimer: 0,
        mineDuration: 2,
        stunTimer: 0,
        invulnTimer: 0,
        stallTimer: 0,
        drillAngle: 0,
        wheelPhase: 0
      }));

      this.blockers = cfg.blockers.map((b) => ({
        ...b,
        x: lerp(b.ax, b.bx, b.progress),
        y: lerp(b.ay, b.by, b.progress),
        spinAngle: 0
      }));

      this.selectedRoverId = this.rovers[0] ? this.rovers[0].id : null;

      // Attract mode auto-assigns rovers so the Menu background is alive
      if (isAttract) {
        this.assignRoverToNode(this.rovers[0], this.nodes[0], true);
        this.assignRoverToNode(this.rovers[1], this.nodes[2], true);
      }

      this.buildFleetCards();
      this.updateHud();
      this.updateTutorialBanner();
    }

    // =========================================================================
    // INPUT HANDLING (POINTER & KEYBOARD)
    // =========================================================================
    getCanvasCoords(e) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = WORLD_W / rect.width;
      const scaleY = WORLD_H / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }

    findRoverAt(x, y, extraHit = 12) {
      let best = null;
      let bestDist = Infinity;
      for (const r of this.rovers) {
        const d = dist(x, y, r.x, r.y);
        if (d <= r.radius + extraHit && d < bestDist) {
          best = r;
          bestDist = d;
        }
      }
      return best;
    }

    findTargetAt(x, y) {
      for (const n of this.nodes) {
        if (dist(x, y, n.x, n.y) <= n.radius + 16) {
          return { kind: 'NODE', entity: n };
        }
      }
      for (const p of this.solarPads) {
        if (dist(x, y, p.x, p.y) <= p.radius + 14) {
          return { kind: 'PAD', entity: p };
        }
      }
      if (dist(x, y, this.hub.x, this.hub.y) <= this.hub.radius + 12) {
        return { kind: 'HUB', entity: this.hub };
      }
      return null;
    }

    onPointerDown(e) {
      if (this.state !== GAME_STATES.PLAYING) return;
      const pt = this.getCanvasCoords(e);
      const hitRover = this.findRoverAt(pt.x, pt.y);

      if (hitRover) {
        this.selectedRoverId = hitRover.id;
        this.dragState = {
          roverId: hitRover.id,
          x: pt.x,
          y: pt.y,
          hoveredTarget: null
        };
        this.sound.playSelect();
        this.syncFleetCardSelection();
        return;
      }

      // Click-to-Assign for currently selected rover
      const target = this.findTargetAt(pt.x, pt.y);
      if (target && this.selectedRoverId !== null) {
        const rover = this.rovers.find((r) => r.id === this.selectedRoverId);
        if (rover) {
          this.applyAssignment(rover, target);
        }
      }
    }

    onPointerMove(e) {
      if (this.state !== GAME_STATES.PLAYING) return;
      const pt = this.getCanvasCoords(e);
      this.hoverTarget = this.findTargetAt(pt.x, pt.y);
      if (this.dragState) {
        this.dragState.x = pt.x;
        this.dragState.y = pt.y;
        this.dragState.hoveredTarget = this.hoverTarget;
      }
    }

    onPointerUp(e) {
      if (!this.dragState) return;
      const pt = this.getCanvasCoords(e);
      const target = this.findTargetAt(pt.x, pt.y);
      const rover = this.rovers.find((r) => r.id === this.dragState.roverId);
      if (rover && target) {
        this.applyAssignment(rover, target);
      }
      this.dragState = null;
    }

    onKeyDown(e) {
      if (e.code === 'Space') {
        if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
          e.preventDefault();
          this.togglePause();
        }
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED || this.state === GAME_STATES.GAME_OVER) {
          this.sound.playClick();
          this.startMission(this.currentLevelId);
        }
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        this.toggleSound();
        return;
      }

      if (this.state !== GAME_STATES.PLAYING) return;

      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        if (this.rovers[idx]) {
          this.selectedRoverId = this.rovers[idx].id;
          this.sound.playSelect();
          this.syncFleetCardSelection();
        }
      } else if (e.key === 'c' || e.key === 'C') {
        const rover = this.rovers.find((r) => r.id === this.selectedRoverId);
        if (rover) this.sendRoverToNearestPad(rover);
      }
    }

    applyAssignment(rover, target) {
      if (target.kind === 'NODE') {
        this.assignRoverToNode(rover, target.entity, false);
      } else if (target.kind === 'PAD') {
        this.assignRoverToPad(rover, target.entity);
      } else if (target.kind === 'HUB') {
        if (rover.cargo > 0) {
          rover.state = ROVER_STATES.RETURNING_TO_HUB;
          this.sound.playAssign();
        }
      }
    }

    assignRoverToNode(rover, node, silent = false) {
      rover.assignedNodeId = node.id;
      rover.targetPadId = null;
      if (rover.state !== ROVER_STATES.STUNNED) {
        if (rover.cargo > 0 && rover.cargoType !== node.type) {
          // Hauling existing ore first before switching
          rover.state = ROVER_STATES.RETURNING_TO_HUB;
        } else if (rover.cargo > 0 && rover.cargo >= node.mineral.unitsPerLoad) {
          rover.state = ROVER_STATES.RETURNING_TO_HUB;
        } else {
          rover.state = ROVER_STATES.MOVING_TO_NODE;
        }
      }
      if (!silent) {
        this.sound.playAssign();
        this.spawnRing(node.x, node.y, node.mineral.color, 44);
        if (this.tutorialStage === 0) {
          this.tutorialStage = 1;
          this.updateTutorialBanner();
        }
      }
    }

    assignRoverToPad(rover, pad) {
      rover.targetPadId = pad.id;
      if (rover.state !== ROVER_STATES.STUNNED) {
        rover.state = ROVER_STATES.CHARGING;
      }
      this.sound.playAssign();
      this.spawnRing(pad.x, pad.y, PALETTE.solarGold, 48);
    }

    sendRoverToNearestPad(rover) {
      let bestPad = this.solarPads[0];
      let bestD = Infinity;
      for (const p of this.solarPads) {
        const d = dist(rover.x, rover.y, p.x, p.y);
        if (d < bestD) {
          bestD = d;
          bestPad = p;
        }
      }
      if (bestPad) this.assignRoverToPad(rover, bestPad);
    }

    // =========================================================================
    // SIMULATION UPDATE LOOP
    // =========================================================================
    startLoop() {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
      this.lastFrameTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
        this.lastFrameTime = now;
        this.update(dt);
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    update(dt) {
      this.elapsed += dt;
      this.updateBackdropMotes(dt);

      const shouldSimulate =
        this.state === GAME_STATES.PLAYING ||
        (this.attractMode && (this.state === GAME_STATES.MENU || this.state === GAME_STATES.LEVEL_SELECT ||
          (this.state === GAME_STATES.HOW_TO_PLAY && this.previousOverlayReturn === GAME_STATES.MENU)));

      if (!shouldSimulate) {
        this.updateParticles(dt);
        return;
      }

      if (this.screenShake > 0) {
        this.screenShake = Math.max(0, this.screenShake - dt * 28);
      }

      this.hub.pulse += dt * 2.4;
      this.hub.radarAngle += dt * 1.1;
      if (Math.random() < 0.18) {
        const ang = (Math.PI / 4) + (Math.floor(Math.random() * 4) * Math.PI) / 2;
        this.particles.push({
          x: this.hub.x + Math.cos(ang) * (this.hub.radius * 0.55),
          y: this.hub.y + Math.sin(ang) * (this.hub.radius * 0.55),
          vx: Math.cos(ang) * 14,
          vy: Math.sin(ang) * 14 - 18,
          r: 2 + Math.random() * 2,
          color: 'rgba(56, 189, 248, 0.7)',
          life: 0.55,
          maxLife: 0.55
        });
      }
      for (const n of this.nodes) {
        n.pulse += dt * 2.8;
        n.activeMiners = 0;
      }
      for (const p of this.solarPads) {
        p.pulse += dt * 2.5;
      }

      // Countdown timer (Level 2)
      if (!this.attractMode && this.timeRemaining !== null) {
        this.timeRemaining -= dt;
        if (this.timeRemaining <= 0) {
          this.timeRemaining = 0;
          this.triggerGameOver('Mission timer expired before the sector quota was achieved.');
          return;
        }
      }

      this.updateBlockers(dt);
      this.updateRovers(dt);
      this.updateParticles(dt);
      this.updatePopups(dt);

      if (!this.attractMode) {
        this.checkWinLoss();
        this.updateHud();
      }
    }

    updateBackdropMotes(dt) {
      for (const m of this.backdrop.dustMotes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x > WORLD_W + 10) m.x = -10;
        if (m.y < 115) m.y = WORLD_H - 10;
        if (m.y > WORLD_H) m.y = 120;
      }
    }

    updateBlockers(dt) {
      for (const b of this.blockers) {
        const segLen = dist(b.ax, b.ay, b.bx, b.by);
        const step = (b.speed * dt) / Math.max(1, segLen);
        b.progress += step * b.dir;
        if (b.progress >= 1) {
          b.progress = 1;
          b.dir = -1;
        } else if (b.progress <= 0) {
          b.progress = 0;
          b.dir = 1;
        }
        b.x = lerp(b.ax, b.bx, b.progress);
        b.y = lerp(b.ay, b.by, b.progress);
        b.spinAngle += dt * 4.5 * b.dir;
      }
    }

    updateRovers(dt) {
      for (const r of this.rovers) {
        if (r.invulnTimer > 0) r.invulnTimer = Math.max(0, r.invulnTimer - dt);

        // Stun recovery
        if (r.state === ROVER_STATES.STUNNED) {
          r.stunTimer -= dt;
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.vx *= Math.pow(0.05, dt);
          r.vy *= Math.pow(0.05, dt);
          r.x = clamp(r.x, 45, WORLD_W - 45);
          r.y = clamp(r.y, 130, WORLD_H - 35);
          if (r.stunTimer <= 0) {
            if (r.battery <= 0) {
              r.battery = 15;
              this.sendRoverToNearestPad(r);
            } else if (r.targetPadId) {
              r.state = ROVER_STATES.CHARGING;
            } else if (r.assignedNodeId) {
              r.state = ROVER_STATES.MOVING_TO_NODE;
            } else {
              r.state = ROVER_STATES.IDLE;
            }
          }
          continue;
        }

        // Low battery emergency stall handling
        if (r.battery <= 0 && r.state !== ROVER_STATES.CHARGING) {
          r.vx = 0;
          r.vy = 0;
          r.stallTimer += dt;
          if (r.stallTimer >= 4.0) {
            r.stallTimer = 0;
            r.battery = 18;
            this.sendRoverToNearestPad(r);
            if (!this.attractMode) {
              this.popups.push({
                x: r.x,
                y: r.y - 26,
                text: 'EMERGENCY REBOOT',
                color: PALETTE.solarGold,
                life: 1.4,
                maxLife: 1.4
              });
            }
          }
          continue;
        } else {
          r.stallTimer = 0;
        }

        const dustFactor = 1 - clamp((r.dust - 55) / 45, 0, 1) * 0.3;

        // State machine
        if (r.state === ROVER_STATES.IDLE) {
          r.battery = Math.max(0, r.battery - 0.15 * dt);
          r.vx *= 0.85;
          r.vy *= 0.85;
        } else if (r.state === ROVER_STATES.CHARGING) {
          const pad = this.solarPads.find((p) => p.id === r.targetPadId) || this.solarPads[0];
          if (!pad) {
            r.state = ROVER_STATES.IDLE;
            continue;
          }
          const d = dist(r.x, r.y, pad.x, pad.y);
          if (d > 16) {
            this.steerRoverToward(r, pad.x, pad.y, r.speed * dustFactor, dt);
            r.battery = Math.max(0, r.battery - 2.6 * dt);
          } else {
            r.vx = 0;
            r.vy = 0;
            r.battery = Math.min(100, r.battery + 32 * dt);
            r.dust = Math.max(0, r.dust - 46 * dt);
            if (!this.attractMode) this.sound.playChargePulse();
            if (Math.random() < 0.35) {
              this.particles.push({
                x: r.x + (Math.random() - 0.5) * 28,
                y: r.y + (Math.random() - 0.5) * 28,
                vx: (Math.random() - 0.5) * 20,
                vy: -25 - Math.random() * 25,
                r: 2 + Math.random() * 2,
                color: PALETTE.solarGold,
                life: 0.45,
                maxLife: 0.45
              });
            }
            if (r.battery >= 99.5 && r.dust <= 0.5) {
              r.battery = 100;
              r.dust = 0;
              r.targetPadId = null;
              if (r.cargo > 0) {
                r.state = ROVER_STATES.RETURNING_TO_HUB;
              } else if (r.assignedNodeId) {
                r.state = ROVER_STATES.MOVING_TO_NODE;
              } else {
                r.state = ROVER_STATES.IDLE;
              }
            }
          }
        } else if (r.state === ROVER_STATES.MOVING_TO_NODE) {
          const node = this.nodes.find((n) => n.id === r.assignedNodeId);
          if (!node) {
            r.state = ROVER_STATES.IDLE;
            continue;
          }
          const d = dist(r.x, r.y, node.x, node.y);
          if (d > node.radius + 14) {
            this.steerRoverToward(r, node.x, node.y, r.speed * dustFactor, dt);
            r.battery = Math.max(0, r.battery - 3.1 * dt);
            r.dust = Math.min(100, r.dust + 2.3 * dt);
          } else {
            r.state = ROVER_STATES.MINING;
            r.mineTimer = 0;
            r.mineDuration = node.mineral.mineDuration;
            r.cargoType = node.type;
          }
        } else if (r.state === ROVER_STATES.MINING) {
          const node = this.nodes.find((n) => n.id === r.assignedNodeId);
          if (!node) {
            r.state = ROVER_STATES.IDLE;
            continue;
          }
          node.activeMiners++;
          r.angle = angleLerp(r.angle, Math.atan2(node.y - r.y, node.x - r.x), Math.min(1, dt * 8));
          r.drillAngle += dt * 18;
          r.mineTimer += dt * (0.72 + 0.28 * dustFactor);
          r.battery = Math.max(0, r.battery - 4.0 * dt);
          r.dust = Math.min(100, r.dust + 4.4 * dt);

          const targetUnits = node.mineral.unitsPerLoad;
          r.cargo = Math.min(targetUnits, (r.mineTimer / r.mineDuration) * targetUnits);
          r.maxCargo = targetUnits;

          if (!this.attractMode) this.sound.playDrillTick();
          if (Math.random() < 0.55) {
            const sparkAngle = r.angle + (Math.random() - 0.5) * 1.4;
            const spd = 45 + Math.random() * 85;
            this.particles.push({
              x: r.x + Math.cos(r.angle) * 20,
              y: r.y + Math.sin(r.angle) * 20,
              vx: Math.cos(sparkAngle) * spd,
              vy: Math.sin(sparkAngle) * spd,
              r: 1.5 + Math.random() * 2,
              color: Math.random() > 0.35 ? node.mineral.color : PALETTE.solarGold,
              life: 0.32,
              maxLife: 0.32
            });
          }

          if (r.mineTimer >= r.mineDuration) {
            r.cargo = targetUnits;
            r.state = ROVER_STATES.RETURNING_TO_HUB;
          }
        } else if (r.state === ROVER_STATES.RETURNING_TO_HUB) {
          const d = dist(r.x, r.y, this.hub.x, this.hub.y);
          if (d > this.hub.radius + 14) {
            this.steerRoverToward(r, this.hub.x, this.hub.y, r.speed * dustFactor * 0.94, dt);
            r.battery = Math.max(0, r.battery - 3.2 * dt);
            r.dust = Math.min(100, r.dust + 2.3 * dt);
          } else {
            this.deliverCargo(r);
          }
        }

        // Attract mode auto-recharge so demo never stalls
        if (this.attractMode && (r.battery < 28 || r.dust > 78) && r.state !== ROVER_STATES.CHARGING) {
          this.sendRoverToNearestPad(r);
        }
      }

      // Blocker collision detection (Level 2)
      if (!this.attractMode && this.blockers.length > 0) {
        for (const r of this.rovers) {
          if (r.state === ROVER_STATES.STUNNED || r.invulnTimer > 0) continue;
          for (const b of this.blockers) {
            const d = dist(r.x, r.y, b.x, b.y);
            if (d < r.radius + b.radius) {
              this.handleBlockerHit(r, b);
              break;
            }
          }
        }
      }
    }

    steerRoverToward(r, tx, ty, speed, dt) {
      let dirX = tx - r.x;
      let dirY = ty - r.y;
      const d = Math.hypot(dirX, dirY);
      if (d > 0.001) {
        dirX /= d;
        dirY /= d;
      }

      // Smooth rover-to-rover separation to prevent Hub/Node deadlocks
      let sepX = 0;
      let sepY = 0;
      for (const other of this.rovers) {
        if (other.id === r.id) continue;
        const ox = r.x - other.x;
        const oy = r.y - other.y;
        const od = Math.hypot(ox, oy);
        const minDist = r.radius * 2 + 12;
        if (od > 0.01 && od < minDist) {
          const strength = (minDist - od) / minDist;
          sepX += (ox / od) * strength * 1.4;
          sepY += (oy / od) * strength * 1.4;
        }
      }

      const steerX = dirX + sepX;
      const steerY = dirY + sepY;
      const sLen = Math.hypot(steerX, steerY) || 1;
      const nx = steerX / sLen;
      const ny = steerY / sLen;

      r.vx = nx * speed;
      r.vy = ny * speed;
      r.x = clamp(r.x + r.vx * dt, 38, WORLD_W - 38);
      r.y = clamp(r.y + r.vy * dt, 128, WORLD_H - 34);

      const targetAngle = Math.atan2(ny, nx);
      r.angle = angleLerp(r.angle, targetAngle, Math.min(1, dt * 9));
      r.wheelPhase += speed * dt * 0.25;

      // Subtle wheel regolith dust trail
      if (Math.random() < 0.22) {
        this.particles.push({
          x: r.x - Math.cos(r.angle) * 16 + (Math.random() - 0.5) * 8,
          y: r.y - Math.sin(r.angle) * 16 + (Math.random() - 0.5) * 8,
          vx: -Math.cos(r.angle) * 14,
          vy: -Math.sin(r.angle) * 14,
          r: 2 + Math.random() * 2,
          color: '#64748b',
          life: 0.35,
          maxLife: 0.35
        });
      }
    }

    deliverCargo(r) {
      const mType = MINERAL_TYPES[r.cargoType] || MINERAL_TYPES.REGOLITH;
      const units = Math.round(r.cargo) || mType.unitsPerLoad;
      const pts = units * mType.pointsPerUnit;

      r.cargo = 0;
      r.cargoType = null;

      if (!this.attractMode) {
        this.extractedUnits += units;
        this.score += pts;
        this.deliveriesByType[mType.key] = (this.deliveriesByType[mType.key] || 0) + units;
        this.sound.playDeliver(mType.key);

        if (this.tutorialStage === 1) {
          this.tutorialStage = 2;
          this.updateTutorialBanner();
        }
      }

      this.spawnRing(this.hub.x, this.hub.y, PALETTE.mintTelemetry, 68);
      this.popups.push({
        x: this.hub.x + (Math.random() - 0.5) * 44,
        y: this.hub.y - 48,
        text: `+${units} ${mType.shortLabel}`,
        subText: `+${pts} PTS`,
        color: mType.key === 'HELIUM3' ? PALETTE.cyanHe3 : mType.key === 'ILMENITE' ? PALETTE.ilmeniteViolet : PALETTE.mintTelemetry,
        life: 1.45,
        maxLife: 1.45
      });

      if (r.assignedNodeId) {
        r.state = ROVER_STATES.MOVING_TO_NODE;
      } else {
        r.state = ROVER_STATES.IDLE;
      }
    }

    handleBlockerHit(r, b) {
      this.collisions++;
      this.screenShake = 8;
      this.sound.playCollision();

      const dropped = Math.round(r.cargo);
      r.cargo = 0;
      r.cargoType = null;
      r.battery = Math.max(0, r.battery - 18);
      r.state = ROVER_STATES.STUNNED;
      r.stunTimer = 2.5;
      r.invulnTimer = 3.5;

      const angle = Math.atan2(r.y - b.y, r.x - b.x);
      r.vx = Math.cos(angle) * 190;
      r.vy = Math.sin(angle) * 190;

      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 140;
        this.particles.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 2 + Math.random() * 2.5,
          color: Math.random() > 0.4 ? PALETTE.hazardAmber : PALETTE.criticalRed,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7
        });
      }

      this.spawnRing(r.x, r.y, PALETTE.criticalRed, 52);
      this.popups.push({
        x: r.x,
        y: r.y - 26,
        text: dropped > 0 ? `STUNNED! -${dropped} CARGO` : 'IMPACT STUN!',
        color: PALETTE.criticalRed,
        life: 1.4,
        maxLife: 1.4
      });
    }

    checkWinLoss() {
      if (this.extractedUnits >= this.quota) {
        this.handleLevelComplete();
        return;
      }

      // Level 2 fleet total battery failure condition
      if (this.currentLevelId === 2) {
        const allDead = this.rovers.every((r) => r.battery <= 0 && r.state !== ROVER_STATES.CHARGING);
        if (allDead) {
          this.triggerGameOver('Fleet Disabled: All autonomous rovers depleted battery power simultaneously.');
        }
      }
    }

    handleLevelComplete() {
      this.sound.playVictory();
      for (let i = 0; i < 55; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 210;
        this.particles.push({
          x: this.hub.x,
          y: this.hub.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 2.5 + Math.random() * 3,
          color: i % 3 === 0 ? PALETTE.cyanHe3 : i % 3 === 1 ? PALETTE.mintTelemetry : PALETTE.solarGold,
          life: 1.1,
          maxLife: 1.1
        });
      }

      const timeBonus = this.timeRemaining !== null ? Math.round(this.timeRemaining * 35) : 0;
      const effMult = this.collisions === 0 ? 1.25 : Math.max(1.0, 1.2 - this.collisions * 0.1);
      const finalScore = Math.round((this.score + timeBonus) * effMult);
      this.score = finalScore;

      let stars = 1;
      if (this.currentLevelId === 1) {
        stars = this.deliveriesByType.ILMENITE > 0 ? 3 : 2;
        this.save.level1Complete = true;
        this.save.level2Unlocked = true;
      } else {
        if (this.timeRemaining >= 22 && this.collisions === 0) stars = 3;
        else if (this.timeRemaining >= 10 || this.collisions <= 1) stars = 2;
      }

      if (finalScore > this.save.bestScores[this.currentLevelId]) {
        this.save.bestScores[this.currentLevelId] = finalScore;
      }
      if (stars > this.save.stars[this.currentLevelId]) {
        this.save.stars[this.currentLevelId] = stars;
      }
      persistSave(this.save);
      this.updateHud();

      if (this.currentLevelId === 1) {
        const parts = [];
        if (this.deliveriesByType.REGOLITH) parts.push(`${this.deliveriesByType.REGOLITH} Regolith`);
        if (this.deliveriesByType.ILMENITE) parts.push(`${this.deliveriesByType.ILMENITE} Ilmenite`);
        this.dom.completeTitle.textContent = 'SECTOR 01 COMPLETE';
        this.dom.completeStars.textContent = starsText(stars);
        this.dom.completeUnits.textContent = `${this.extractedUnits} / ${this.quota} Units`;
        this.dom.completeBreakdown.textContent = parts.join(', ') || '150 Units';
        this.dom.completeEfficiency.textContent = `${effMult.toFixed(2)}x`;
        this.dom.completeTimebonus.textContent = `+${timeBonus} pts`;
        this.dom.completeScore.textContent = finalScore.toLocaleString();
        this.showOverlay(GAME_STATES.LEVEL_COMPLETE);
      } else {
        this.dom.victoryStars.textContent = starsText(stars);
        this.dom.victoryUnits.textContent = `${this.extractedUnits} / ${this.quota} Units`;
        this.dom.victoryTime.textContent = formatTime(this.timeRemaining);
        this.dom.victoryEfficiency.textContent = `${effMult.toFixed(2)}x (${this.collisions} hits)`;
        this.dom.victoryScore.textContent = finalScore.toLocaleString();
        this.dom.victoryCampaign.textContent = (this.save.bestScores[1] + this.save.bestScores[2]).toLocaleString();
        this.showOverlay(GAME_STATES.VICTORY);
      }
    }

    triggerGameOver(reason) {
      this.sound.playGameOver();
      this.dom.gameoverReason.textContent = reason;
      this.dom.gameoverQuota.textContent = `${this.extractedUnits} / ${this.quota} Units`;
      this.dom.gameoverScore.textContent = this.score.toLocaleString();
      this.showOverlay(GAME_STATES.GAME_OVER);
    }

    // =========================================================================
    // PARTICLES & POPUPS
    // =========================================================================
    spawnRing(x, y, color, maxRadius) {
      this.particles.push({
        kind: 'RING',
        x,
        y,
        r: 10,
        maxRadius,
        color,
        life: 0.42,
        maxLife: 0.42
      });
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        if (p.kind === 'RING') {
          const t = 1 - p.life / p.maxLife;
          p.r = lerp(10, p.maxRadius, t);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      }
    }

    updatePopups(dt) {
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.life -= dt;
        pop.y -= 24 * dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
    }

    // =========================================================================
    // HUD & FLEET DOCK SYNC
    // =========================================================================
    buildFleetCards() {
      this.dom.fleetCards.innerHTML = '';
      this.roverCardEls = {};

      for (const r of this.rovers) {
        const card = document.createElement('div');
        card.className = 'fleet-card';
        card.innerHTML = `
          <div class="fleet-card-id">
            <strong>R${r.id}</strong>
            <span>[${r.id}]</span>
          </div>
          <div class="fleet-card-bars">
            <div class="fleet-card-top">
              <span class="rover-state-tag" data-role="state">IDLE</span>
              <span data-role="cargo">0/10u</span>
            </div>
            <div class="mini-bar-row">
              <span>BAT</span>
              <div class="mini-track"><div class="mini-fill-bat" data-role="bat" style="width:100%"></div></div>
            </div>
            <div class="mini-bar-row">
              <span>DST</span>
              <div class="mini-track"><div class="mini-fill-dust" data-role="dust" style="width:0%"></div></div>
            </div>
          </div>
          <button class="btn-pad-quick" data-role="charge" title="Route to Solar Pad (C)">PAD</button>
        `;

        card.addEventListener('click', (ev) => {
          if (ev.target.dataset.role === 'charge') return;
          this.selectedRoverId = r.id;
          this.sound.playSelect();
          this.syncFleetCardSelection();
        });

        card.querySelector('[data-role="charge"]').addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.selectedRoverId = r.id;
          this.sendRoverToNearestPad(r);
          this.syncFleetCardSelection();
        });

        this.dom.fleetCards.appendChild(card);
        this.roverCardEls[r.id] = {
          card,
          state: card.querySelector('[data-role="state"]'),
          cargo: card.querySelector('[data-role="cargo"]'),
          bat: card.querySelector('[data-role="bat"]'),
          dust: card.querySelector('[data-role="dust"]')
        };
      }
      this.syncFleetCardSelection();
    }

    syncFleetCardSelection() {
      for (const r of this.rovers) {
        const els = this.roverCardEls[r.id];
        if (!els) continue;
        els.card.classList.toggle('selected', r.id === this.selectedRoverId);
      }
    }

    updateTutorialBanner() {
      if (this.state !== GAME_STATES.PLAYING || this.currentLevelId !== 1 || this.tutorialStage >= 2) {
        this.dom.tutorialBanner.classList.add('hidden');
        return;
      }
      this.dom.tutorialBanner.classList.remove('hidden');
      if (this.tutorialStage === 0) {
        this.dom.tutorialText.textContent = 'STEP 1: Click & drag from Rover 1 (or click Rover then Node) to assign a Regolith vein.';
      } else if (this.tutorialStage === 1) {
        this.dom.tutorialText.textContent = 'STEP 2: Watch it mine & haul to the Refinery Hub. Route to the Solar Pad when Battery drops or Dust rises!';
      }
    }

    updateHud() {
      const cfg = LEVELS[this.currentLevelId];
      this.dom.hudLevelLabel.textContent = cfg.hudLabel;
      this.dom.hudSectorName.textContent = cfg.name;

      const pct = clamp((this.extractedUnits / this.quota) * 100, 0, 100);
      this.dom.hudQuotaText.textContent = `${this.extractedUnits} / ${this.quota} UNITS`;
      this.dom.hudQuotaFill.style.width = `${pct}%`;
      this.dom.hudQuotaFill.classList.toggle('complete', pct >= 100);

      if (this.timeRemaining === null) {
        this.dom.hudTimer.textContent = '\u221E TRAINING';
        this.dom.hudTimer.className = 'metric-value metric-timer';
      } else {
        this.dom.hudTimer.textContent = formatTime(this.timeRemaining);
        let cls = 'metric-value metric-timer';
        if (this.timeRemaining <= 12) cls += ' timer-crit';
        else if (this.timeRemaining <= 25) cls += ' timer-warn';
        this.dom.hudTimer.className = cls;
      }

      this.dom.hudScore.textContent = String(this.score).padStart(4, '0');
      const activeCount = this.rovers.filter((r) => r.battery > 0 && r.state !== ROVER_STATES.STUNNED).length;
      this.dom.hudFleetCount.textContent = `${activeCount} / ${this.rovers.length} ONLINE`;

      for (const r of this.rovers) {
        const els = this.roverCardEls[r.id];
        if (!els) continue;
        const shortState = {
          IDLE: 'IDLE',
          MOVING_TO_NODE: 'EN ROUTE',
          MINING: 'DRILLING',
          RETURNING_TO_HUB: 'HAULING',
          CHARGING: 'SOLAR PAD',
          STUNNED: 'STUNNED'
        }[r.state];

        els.state.textContent = shortState;
        els.state.className = 'rover-state-tag';
        if (r.state === ROVER_STATES.CHARGING) els.state.classList.add('state-charging');
        else if (r.state === ROVER_STATES.MINING) els.state.classList.add('state-mining');
        else if (r.state === ROVER_STATES.STUNNED) els.state.classList.add('state-stunned');
        else if (r.state === ROVER_STATES.IDLE) els.state.classList.add('state-idle');

        els.card.classList.toggle('stunned', r.state === ROVER_STATES.STUNNED);

        const maxC = r.assignedNodeId
          ? (this.nodes.find((n) => n.id === r.assignedNodeId)?.mineral.unitsPerLoad || r.maxCargo)
          : r.maxCargo;
        els.cargo.textContent = `${Math.floor(r.cargo)}/${maxC}u`;

        els.bat.style.width = `${clamp(r.battery, 0, 100)}%`;
        els.bat.className = 'mini-fill-bat';
        if (r.battery < 22) els.bat.classList.add('low');
        else if (r.battery < 45) els.bat.classList.add('warn');

        els.dust.style.width = `${clamp(r.dust, 0, 100)}%`;
        els.dust.className = 'mini-fill-dust';
        if (r.dust > 70) els.dust.classList.add('high');
      }
    }

    // =========================================================================
    // CANVAS 2D RENDERER
    // =========================================================================
    render() {
      const ctx = this.ctx;
      ctx.save();

      if (this.screenShake > 0.2) {
        const sx = (Math.random() - 0.5) * this.screenShake;
        const sy = (Math.random() - 0.5) * this.screenShake;
        ctx.translate(sx, sy);
      }

      this.drawLunarEnvironment(ctx);
      this.drawPatrolLanes(ctx);
      this.drawRouteLines(ctx);
      this.drawSolarPads(ctx);
      this.drawMineralNodes(ctx);
      this.drawRefineryHub(ctx);
      this.drawRovers(ctx);
      this.drawBlockers(ctx);
      this.drawDragPreview(ctx);
      this.drawParticles(ctx);
      this.drawPopups(ctx);

      ctx.restore();
    }

    drawLunarEnvironment(ctx) {
      // Deep space obsidian sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 140);
      skyGrad.addColorStop(0, PALETTE.spaceObsidian);
      skyGrad.addColorStop(1, '#121722');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, WORLD_W, 140);

      // Twinkling stars
      for (const s of this.backdrop.stars) {
        const tw = 0.65 + 0.35 * Math.sin(this.elapsed * s.twinkleSpeed + s.phase);
        ctx.fillStyle = `rgba(238, 242, 247, ${(s.alpha * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle Earthrise crescent on upper horizon
      ctx.save();
      const earthX = 1110;
      const earthY = 66;
      const earthR = 34;
      const earthGlow = ctx.createRadialGradient(earthX - 8, earthY - 8, 8, earthX, earthY, earthR * 2.1);
      earthGlow.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      earthGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = earthGlow;
      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
      ctx.fillStyle = '#0c1322';
      ctx.fill();
      ctx.clip();

      const litEarth = ctx.createRadialGradient(earthX - 16, earthY - 14, 4, earthX - 6, earthY - 6, earthR * 1.15);
      litEarth.addColorStop(0, '#93c5fd');
      litEarth.addColorStop(0.5, '#2563eb');
      litEarth.addColorStop(0.82, '#0f172a');
      litEarth.addColorStop(1, '#090b10');
      ctx.fillStyle = litEarth;
      ctx.fillRect(earthX - earthR, earthY - earthR, earthR * 2, earthR * 2);
      ctx.restore();

      // Distant jagged crater rim horizon
      ctx.fillStyle = '#1b2029';
      ctx.beginPath();
      ctx.moveTo(0, 125);
      ctx.lineTo(140, 102);
      ctx.lineTo(290, 114);
      ctx.lineTo(440, 92);
      ctx.lineTo(620, 112);
      ctx.lineTo(810, 95);
      ctx.lineTo(980, 110);
      ctx.lineTo(1160, 96);
      ctx.lineTo(WORLD_W, 118);
      ctx.lineTo(WORLD_W, 150);
      ctx.lineTo(0, 150);
      ctx.closePath();
      ctx.fill();

      // Main basalt & regolith crater floor
      const floorGrad = ctx.createLinearGradient(0, 112, 0, WORLD_H);
      floorGrad.addColorStop(0, '#222731');
      floorGrad.addColorStop(0.3, PALETTE.basaltGrey);
      floorGrad.addColorStop(1, '#20242c');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 114, WORLD_W, WORLD_H - 114);

      // Subtle sunlit rim highlight along horizon
      ctx.strokeStyle = 'rgba(238, 242, 247, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 115);
      ctx.lineTo(WORLD_W, 115);
      ctx.stroke();

      // Tactical industrial grid lines (very subtle)
      ctx.strokeStyle = 'rgba(154, 165, 180, 0.045)';
      ctx.lineWidth = 1;
      for (let gx = 80; gx < WORLD_W; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, 120);
        ctx.lineTo(gx, WORLD_H);
        ctx.stroke();
      }
      for (let gy = 160; gy < WORLD_H; gy += 80) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(WORLD_W, gy);
        ctx.stroke();
      }

      // Layered Lunar Craters with directional shadow (light from top-left)
      for (const c of this.backdrop.craters) {
        ctx.save();
        // Outer sunlit rim bottom-right
        ctx.beginPath();
        ctx.ellipse(c.x + 2, c.y + 2, c.rx, c.ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(238, 242, 247, 0.06)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner crater bowl
        const cGrad = ctx.createLinearGradient(c.x - c.rx, c.y - c.ry, c.x + c.rx, c.y + c.ry);
        cGrad.addColorStop(0, `rgba(22, 25, 32, ${0.42 * c.depth})`);
        cGrad.addColorStop(1, `rgba(67, 74, 89, ${0.28 * c.depth})`);
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Basalt pebbles
      for (const p of this.backdrop.pebbles) {
        ctx.fillStyle = p.shade;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle drifting lunar surface dust motes
      for (const m of this.backdrop.dustMotes) {
        ctx.fillStyle = `rgba(238, 242, 247, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawPatrolLanes(ctx) {
      if (this.blockers.length === 0) return;
      ctx.save();
      for (const b of this.blockers) {
        // Hazard lane corridor glow
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.14)';
        ctx.lineWidth = b.radius * 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.ax, b.ay);
        ctx.lineTo(b.bx, b.by);
        ctx.stroke();

        // Dashed centerline
        ctx.setLineDash([10, 10]);
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.ax, b.ay);
        ctx.lineTo(b.bx, b.by);
        ctx.stroke();
        ctx.setLineDash([]);

        // Endpoint beacons
        for (const pt of [{ x: b.ax, y: b.ay }, { x: b.bx, y: b.by }]) {
          ctx.fillStyle = PALETTE.craterCharcoal;
          ctx.strokeStyle = PALETTE.hazardAmber;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    drawRouteLines(ctx) {
      ctx.save();
      for (const r of this.rovers) {
        const node = this.nodes.find((n) => n.id === r.assignedNodeId);
        const pad = this.solarPads.find((p) => p.id === r.targetPadId);

        if (r.state === ROVER_STATES.CHARGING && pad) {
          this.drawAnimatedBeam(ctx, r.x, r.y, pad.x, pad.y, PALETTE.solarGold, 0.8);
        } else if (node) {
          // Faint full loop Hub <-> Node
          this.drawAnimatedBeam(ctx, this.hub.x, this.hub.y, node.x, node.y, 'rgba(56, 189, 248, 0.25)', 0.5);

          if (r.state === ROVER_STATES.MOVING_TO_NODE) {
            this.drawAnimatedBeam(ctx, r.x, r.y, node.x, node.y, PALETTE.routeLaser, 0.9);
          } else if (r.state === ROVER_STATES.RETURNING_TO_HUB) {
            this.drawAnimatedBeam(ctx, r.x, r.y, this.hub.x, this.hub.y, PALETTE.mintTelemetry, 0.9);
          }
        }
      }
      ctx.restore();
    }

    drawAnimatedBeam(ctx, x1, y1, x2, y2, color, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -this.elapsed * 42;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    drawSolarPads(ctx) {
      for (const pad of this.solarPads) {
        const isHovered = this.hoverTarget && this.hoverTarget.kind === 'PAD' && this.hoverTarget.entity.id === pad.id;
        const pulse = 0.5 + 0.5 * Math.sin(pad.pulse);

        ctx.save();
        ctx.translate(pad.x, pad.y);

        // Directional shadow
        ctx.fillStyle = 'rgba(9, 11, 16, 0.55)';
        ctx.beginPath();
        ctx.ellipse(6, 7, pad.radius + 4, pad.radius * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outer beacon ring
        ctx.strokeStyle = isHovered ? '#fde68a' : `rgba(245, 158, 11, ${0.4 + 0.35 * pulse})`;
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, pad.radius + 5, 0, Math.PI * 2);
        ctx.stroke();

        // Octagonal platform
        ctx.fillStyle = PALETTE.craterCharcoal;
        ctx.strokeStyle = PALETTE.titaniumSilver;
        ctx.lineWidth = 2;
        this.traceOctagon(ctx, pad.radius);
        ctx.fill();
        ctx.stroke();

        // Golden photovoltaic grid
        const gridR = pad.radius * 0.68;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-gridR, -gridR * 0.72, gridR * 2, gridR * 1.44);
        ctx.strokeStyle = PALETTE.solarGold;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-gridR, -gridR * 0.72, gridR * 2, gridR * 1.44);

        // Grid cells
        ctx.beginPath();
        ctx.moveTo(-gridR, 0);
        ctx.lineTo(gridR, 0);
        ctx.moveTo(-gridR * 0.33, -gridR * 0.72);
        ctx.lineTo(-gridR * 0.33, gridR * 0.72);
        ctx.moveTo(gridR * 0.33, -gridR * 0.72);
        ctx.lineTo(gridR * 0.33, gridR * 0.72);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        ctx.stroke();

        // Center bolt icon
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(3, -11);
        ctx.lineTo(-6, 1);
        ctx.lineTo(0, 1);
        ctx.lineTo(-3, 11);
        ctx.lineTo(6, -1);
        ctx.lineTo(0, -1);
        ctx.closePath();
        ctx.fill();

        // Label
        ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = PALETTE.solarGold;
        ctx.fillText(pad.label, 0, pad.radius + 19);
        ctx.restore();
      }
    }

    drawMineralNodes(ctx) {
      for (const node of this.nodes) {
        const m = node.mineral;
        const pulse = 0.5 + 0.5 * Math.sin(node.pulse);
        const isHovered = this.hoverTarget && this.hoverTarget.kind === 'NODE' && this.hoverTarget.entity.id === node.id;

        ctx.save();
        ctx.translate(node.x, node.y);

        // Ambient glow
        const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, node.radius + 18);
        glow.addColorStop(0, `${m.glow}55`);
        glow.addColorStop(1, `${m.glow}00`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 18, 0, Math.PI * 2);
        ctx.fill();

        // Extraction ring
        ctx.strokeStyle = isHovered ? '#ffffff' : m.color;
        ctx.globalAlpha = isHovered ? 0.95 : 0.4 + 0.35 * pulse;
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 6, this.elapsed * 0.6, this.elapsed * 0.6 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        // Crater rock base
        ctx.fillStyle = PALETTE.craterCharcoal;
        ctx.beginPath();
        ctx.arc(3, 4, node.radius * 0.88, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#333a47';
        ctx.strokeStyle = '#525b6e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius * 0.84, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crystalline mineral spires
        const shards = [
          { x: -10, y: 4, w: 11, h: 20, rot: -0.35 },
          { x: 9, y: 5, w: 10, h: 18, rot: 0.4 },
          { x: 0, y: -2, w: 13, h: 25, rot: 0.06 }
        ];
        for (const sh of shards) {
          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.fillStyle = m.color;
          ctx.strokeStyle = m.crystalColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -sh.h);
          ctx.lineTo(sh.w * 0.5, -sh.h * 0.25);
          ctx.lineTo(sh.w * 0.4, sh.h * 0.35);
          ctx.lineTo(-sh.w * 0.4, sh.h * 0.35);
          ctx.lineTo(-sh.w * 0.5, -sh.h * 0.25);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Label + Value Pill
        ctx.font = '700 10.5px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = PALETTE.aerospaceWhite;
        ctx.fillText(node.label, 0, node.radius + 20);
        ctx.fillStyle = m.color;
        ctx.font = '700 9.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(`+${m.unitsPerLoad}u • ${m.pointsPerUnit}pts/u`, 0, node.radius + 32);

        ctx.restore();
      }
    }

    drawRefineryHub(ctx) {
      const h = this.hub;
      const pulse = 0.5 + 0.5 * Math.sin(h.pulse);

      ctx.save();
      ctx.translate(h.x, h.y);

      // Shadow
      ctx.fillStyle = 'rgba(9, 11, 16, 0.6)';
      ctx.beginPath();
      ctx.arc(8, 10, h.radius + 8, 0, Math.PI * 2);
      ctx.fill();

      // Docking bay halo
      const halo = ctx.createRadialGradient(0, 0, h.radius * 0.6, 0, 0, h.radius + 24);
      halo.addColorStop(0, 'rgba(59, 130, 246, 0.25)');
      halo.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius + 24, 0, Math.PI * 2);
      ctx.fill();

      // Outer docking ring
      ctx.strokeStyle = `rgba(59, 130, 246, ${0.45 + 0.35 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius + 8, 0, Math.PI * 2);
      ctx.stroke();

      // Main octagonal aerospace structure
      ctx.fillStyle = PALETTE.craterCharcoal;
      ctx.strokeStyle = PALETTE.aerospaceWhite;
      ctx.lineWidth = 2.5;
      this.traceOctagon(ctx, h.radius);
      ctx.fill();
      ctx.stroke();

      // Inner titanium deck
      ctx.fillStyle = '#252c38';
      ctx.strokeStyle = PALETTE.titaniumSilver;
      ctx.lineWidth = 1.5;
      this.traceOctagon(ctx, h.radius * 0.72);
      ctx.fill();
      ctx.stroke();

      // 4 Smelting vents (glowing cyan/blue slots)
      for (let i = 0; i < 4; i++) {
        const ang = (Math.PI / 4) + (i * Math.PI) / 2;
        const vx = Math.cos(ang) * (h.radius * 0.55);
        const vy = Math.sin(ang) * (h.radius * 0.55);
        ctx.save();
        ctx.translate(vx, vy);
        ctx.rotate(ang);
        ctx.fillStyle = `rgba(34, 211, 238, ${0.5 + 0.45 * pulse})`;
        ctx.fillRect(-5, -8, 10, 16);
        ctx.restore();
      }

      // Central refinery core & rotating radar arm
      ctx.fillStyle = PALETTE.telemetryBlue;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.cyanHe3;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Quota progress arc on Hub core
      const quotaRatio = clamp(this.extractedUnits / Math.max(1, this.quota), 0, 1);
      if (quotaRatio > 0) {
        ctx.strokeStyle = quotaRatio >= 1 ? PALETTE.mintTelemetry : PALETTE.cyanHe3;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * quotaRatio);
        ctx.stroke();
      }

      ctx.save();
      ctx.rotate(h.radarAngle);
      ctx.strokeStyle = PALETTE.aerospaceWhite;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(15, 0);
      ctx.stroke();
      ctx.restore();

      // Label
      ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.aerospaceWhite;
      ctx.fillText('REFINERY HUB', 0, h.radius + 22);

      ctx.restore();
    }

    drawRovers(ctx) {
      for (const r of this.rovers) {
        const isSelected = !this.attractMode && r.id === this.selectedRoverId;
        const blink = r.invulnTimer > 0 && Math.floor(this.elapsed * 16) % 2 === 0;

        ctx.save();
        ctx.translate(r.x, r.y);

        // Selection ring + tutorial pulse on Rover 1
        if (isSelected || (!this.attractMode && this.tutorialStage === 0 && r.id === 1)) {
          const selR = r.radius + 9 + Math.sin(this.elapsed * 5) * 2;
          ctx.strokeStyle = isSelected ? PALETTE.routeLaser : PALETTE.cyanHe3;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, selR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Directional ground shadow
        ctx.fillStyle = 'rgba(9, 11, 16, 0.55)';
        ctx.beginPath();
        ctx.ellipse(4, 5, r.radius, r.radius * 0.78, r.angle, 0, Math.PI * 2);
        ctx.fill();

        if (blink) ctx.globalAlpha = 0.55;

        // Rover chassis rotated toward heading
        ctx.save();
        ctx.rotate(r.angle);

        // 4 heavy lunar treads / wheels
        ctx.fillStyle = '#11151d';
        ctx.strokeStyle = '#525b6e';
        ctx.lineWidth = 1.2;
        const wheelPositions = [
          [-11, -15], [5, -15],
          [-11, 10], [5, 10]
        ];
        for (const [wx, wy] of wheelPositions) {
          ctx.fillRect(wx, wy, 10, 5);
          ctx.strokeRect(wx, wy, 10, 5);
        }

        // Main Aerospace White Chassis
        ctx.fillStyle = PALETTE.aerospaceWhite;
        ctx.strokeStyle = PALETTE.titaniumSilver;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-14, -11, 27, 22, 5);
        ctx.fill();
        ctx.stroke();

        // Cargo Hopper Bay (shows live ore fill colour)
        ctx.fillStyle = PALETTE.craterCharcoal;
        ctx.fillRect(-10, -7, 13, 14);
        if (r.cargo > 0) {
          const m = MINERAL_TYPES[r.cargoType] || MINERAL_TYPES.REGOLITH;
          const fillRatio = clamp(r.cargo / (m.unitsPerLoad || 10), 0, 1);
          ctx.fillStyle = m.color;
          ctx.fillRect(-9, -6, 11 * fillRatio, 12);
        }

        // Status LED on cabin roof
        let ledColor = PALETTE.emeraldOk;
        if (r.state === ROVER_STATES.STUNNED || r.battery < 20) ledColor = PALETTE.criticalRed;
        else if (r.battery < 42 || r.dust > 72) ledColor = PALETTE.hazardAmber;
        else if (r.state === ROVER_STATES.CHARGING) ledColor = PALETTE.solarGold;

        ctx.fillStyle = ledColor;
        ctx.beginPath();
        ctx.arc(8, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Rotating Front Mining Drill Head
        ctx.save();
        ctx.translate(15, 0);
        const jitter = r.state === ROVER_STATES.MINING ? Math.sin(r.drillAngle) * 1.6 : 0;
        ctx.translate(jitter, 0);
        ctx.fillStyle = r.state === ROVER_STATES.MINING ? PALETTE.cyanHe3 : PALETTE.titaniumSilver;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(0, -5);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Mining laser beam when extracting
        if (r.state === ROVER_STATES.MINING) {
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.lineTo(32, (Math.random() - 0.5) * 4);
          ctx.stroke();
        }

        ctx.restore(); // end chassis rotation

        // Overhead Telemetry Micro-HUD (ID + Battery bar)
        ctx.globalAlpha = 1;
        if (r.state === ROVER_STATES.CHARGING && Math.hypot(r.vx, r.vy) < 5) {
          const arcPhase = (this.elapsed * 3) % 1;
          ctx.strokeStyle = `rgba(245, 158, 11, ${(1 - arcPhase) * 0.85})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, r.radius + 4 + arcPhase * 16, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSelected ? PALETTE.routeLaser : PALETTE.aerospaceWhite;
        ctx.fillText(`R${r.id}`, 0, -r.radius - 12);

        // Battery bar above rover
        const barW = 30;
        const barH = 4;
        ctx.fillStyle = 'rgba(9, 11, 16, 0.85)';
        ctx.fillRect(-barW / 2, -r.radius - 9, barW, barH);
        ctx.fillStyle = r.battery < 22 ? PALETTE.criticalRed : r.battery < 45 ? PALETTE.solarGold : PALETTE.emeraldOk;
        ctx.fillRect(-barW / 2, -r.radius - 9, barW * clamp(r.battery / 100, 0, 1), barH);

        // Warning badges
        if (!this.attractMode) {
          if (r.state === ROVER_STATES.STUNNED) {
            ctx.fillStyle = PALETTE.criticalRed;
            ctx.fillText('STUNNED', 0, r.radius + 16);
          } else if (r.battery <= 0) {
            ctx.fillStyle = PALETTE.criticalRed;
            ctx.fillText('NO POWER', 0, r.radius + 16);
          } else if (r.battery < 22) {
            ctx.fillStyle = PALETTE.hazardAmber;
            ctx.fillText('LOW BAT', 0, r.radius + 16);
          } else if (r.dust > 75) {
            ctx.fillStyle = PALETTE.hazardAmber;
            ctx.fillText('HIGH DUST', 0, r.radius + 16);
          }
        }

        ctx.restore();
      }
    }

    drawBlockers(ctx) {
      for (const b of this.blockers) {
        ctx.save();
        ctx.translate(b.x, b.y);

        // Danger aura
        const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, b.radius + 14);
        aura.addColorStop(0, 'rgba(239, 68, 68, 0.35)');
        aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius + 14, 0, Math.PI * 2);
        ctx.fill();

        // Spinning hazard blades
        ctx.save();
        ctx.rotate(b.spinAngle);
        ctx.strokeStyle = PALETTE.hazardAmber;
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(b.radius + 3, 0);
          ctx.stroke();
        }
        ctx.restore();

        // Armored core
        ctx.fillStyle = PALETTE.craterCharcoal;
        ctx.strokeStyle = PALETTE.criticalRed;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Flashing hazard beacon
        const flash = 0.45 + 0.55 * Math.abs(Math.sin(this.elapsed * 6));
        ctx.fillStyle = `rgba(239, 68, 68, ${flash})`;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    drawDragPreview(ctx) {
      if (!this.dragState) return;
      const rover = this.rovers.find((r) => r.id === this.dragState.roverId);
      if (!rover) return;

      const t = this.dragState.hoveredTarget;
      const endX = t ? t.entity.x : this.dragState.x;
      const endY = t ? t.entity.y : this.dragState.y;
      const color = t && t.kind === 'PAD' ? PALETTE.solarGold : PALETTE.routeLaser;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -this.elapsed * 50;
      ctx.beginPath();
      ctx.moveTo(rover.x, rover.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(endX, endY, t ? 9 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawParticles(ctx) {
      ctx.save();
      for (const p of this.particles) {
        const alpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        if (p.kind === 'RING') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawPopups(ctx) {
      ctx.save();
      ctx.textAlign = 'center';
      for (const pop of this.popups) {
        const alpha = clamp(pop.life / pop.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.font = '800 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillStyle = '#090b10';
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);

        if (pop.subText) {
          ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
          ctx.fillStyle = PALETTE.aerospaceWhite;
          ctx.fillText(pop.subText, pop.x, pop.y + 15);
        }
      }
      ctx.restore();
    }

    traceOctagon(ctx, r) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 8) + (i * Math.PI) / 4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  }

  // Boot safely on DOM ready
  window.addEventListener('DOMContentLoaded', () => {
    window.__lunarFactory = new LunarFactoryGame();
  });
})();
