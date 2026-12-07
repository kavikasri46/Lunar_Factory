(() => {
  'use strict';

  const { STORAGE_KEY } = window.LF_CONFIG;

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

  window.LF_STORAGE = { loadSave, persistSave };
})();
