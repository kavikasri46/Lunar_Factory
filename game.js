(() => {
  'use strict';

  // =========================================================================
  // CONFIGURATION & MATH IMPORTS
  // =========================================================================
  const {
    WORLD_W,
    WORLD_H,
    STORAGE_KEY,
    PALETTE,
    MINERAL_TYPES,
    ROVER_STATES,
    GAME_STATES,
    clamp,
    dist,
    lerp,
    angleLerp,
    formatTime,
    starsText
  } = window.LF_CONFIG;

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

  // Math helpers are imported from window.LF_CONFIG

  const { LunarRenderer } = window.LF_RENDERER;
  const { UIController } = window.LF_UI;
  const { SimulationEngine } = window.LF_SIM;

  // =========================================================================
  // MAIN GAME CONTROLLER
  // =========================================================================
  class LunarFactoryGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.save = loadSave();
      this.sound = new SoundEngine(this.save.soundEnabled);
      this.renderer = new LunarRenderer(this.canvas);
      this.ui = new UIController();
      this.sim = new SimulationEngine(this);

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

      this.bindEvents();
      this.loadLevel(1, true);
      this.syncMenuStats();
      this.updateSoundButtons();
      this.showOverlay(GAME_STATES.MENU);
      this.startLoop();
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
      this.ui.dom.hudSoundBtn.addEventListener('click', () => this.toggleSound());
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
      this.ui.showOverlay(targetState, this.previousOverlayReturn);
      this.updateTutorialBanner();
    }

    syncMenuStats() {
      this.ui.syncMenuStats(this.save);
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
      this.ui.updateSoundButtons(this.sound.enabled);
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
      this.renderer.updateBackdropMotes(dt);

      const shouldSimulate =
        this.state === GAME_STATES.PLAYING ||
        (this.attractMode && (this.state === GAME_STATES.MENU || this.state === GAME_STATES.LEVEL_SELECT ||
          (this.state === GAME_STATES.HOW_TO_PLAY && this.previousOverlayReturn === GAME_STATES.MENU)));

      if (!shouldSimulate) {
        this.sim.updateParticles(dt);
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

      this.sim.updateBlockers(dt);
      this.sim.updateRovers(dt);
      this.sim.updateParticles(dt);
      this.sim.updatePopups(dt);

      if (!this.attractMode) {
        this.checkWinLoss();
        this.updateHud();
      }
    }

    // Physics, steering, extraction, and collision methods live in src/simulation.js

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
        this.ui.showLevelComplete({
          stars,
          extractedUnits: this.extractedUnits,
          quota: this.quota,
          breakdown: parts.join(', ') || '150 Units',
          effMult,
          timeBonus,
          finalScore
        });
        this.showOverlay(GAME_STATES.LEVEL_COMPLETE);
      } else {
        this.ui.showVictory({
          stars,
          extractedUnits: this.extractedUnits,
          quota: this.quota,
          timeRemaining: this.timeRemaining,
          effMult,
          collisions: this.collisions,
          finalScore,
          campaignBest: this.save.bestScores[1] + this.save.bestScores[2]
        });
        this.showOverlay(GAME_STATES.VICTORY);
      }
    }

    triggerGameOver(reason) {
      this.sound.playGameOver();
      this.ui.showGameOver({
        reason,
        extractedUnits: this.extractedUnits,
        quota: this.quota,
        score: this.score
      });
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

    // =========================================================================
    // HUD & FLEET DOCK SYNC
    // =========================================================================
    buildFleetCards() {
      this.ui.buildFleetCards(
        this.rovers,
        (roverId) => {
          this.selectedRoverId = roverId;
          this.sound.playSelect();
          this.syncFleetCardSelection();
        },
        (rover) => {
          this.selectedRoverId = rover.id;
          this.sendRoverToNearestPad(rover);
          this.syncFleetCardSelection();
        }
      );
      this.syncFleetCardSelection();
    }

    syncFleetCardSelection() {
      this.ui.syncFleetCardSelection(this.rovers, this.selectedRoverId);
    }

    updateTutorialBanner() {
      this.ui.updateTutorialBanner(this.state, this.currentLevelId, this.tutorialStage);
    }

    updateHud() {
      this.ui.updateHud({
        levelCfg: LEVELS[this.currentLevelId],
        extractedUnits: this.extractedUnits,
        quota: this.quota,
        timeRemaining: this.timeRemaining,
        score: this.score,
        rovers: this.rovers,
        nodes: this.nodes
      });
    }

    render() {
      this.renderer.render({
        elapsed: this.elapsed,
        screenShake: this.screenShake,
        hub: this.hub,
        nodes: this.nodes,
        solarPads: this.solarPads,
        rovers: this.rovers,
        blockers: this.blockers,
        particles: this.particles,
        popups: this.popups,
        dragState: this.dragState,
        hoverTarget: this.hoverTarget,
        extractedUnits: this.extractedUnits,
        quota: this.quota,
        attractMode: this.attractMode,
        selectedRoverId: this.selectedRoverId,
        tutorialStage: this.tutorialStage
      });
    }
  }

  // Boot safely on DOM ready
  window.addEventListener('DOMContentLoaded', () => {
    window.__lunarFactory = new LunarFactoryGame();
  });
})();
