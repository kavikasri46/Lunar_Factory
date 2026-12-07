(() => {
  'use strict';

  const WORLD_W = 1280;
  const WORLD_H = 720;
  const TOTAL_LEVELS = 5;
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

  window.LF_CONFIG = {
    WORLD_W,
    WORLD_H,
    TOTAL_LEVELS,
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
  };
})();
