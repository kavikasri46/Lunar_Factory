(() => {
  'use strict';

  const { STORAGE_KEY, TOTAL_LEVELS } = window.LF_CONFIG;

  const emptyLevelMap = () => {
    const map = {};
    for (let i = 1; i <= TOTAL_LEVELS; i++) map[i] = 0;
    return map;
  };

  const defaultSave = () => ({
    unlockedLevel: 1,
    bestScores: emptyLevelMap(),
    stars: emptyLevelMap(),
    soundEnabled: true
  });

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);

      let unlocked = Number(parsed.unlockedLevel) || 1;
      if (parsed.level2Unlocked && unlocked < 2) unlocked = 2;
      unlocked = Math.max(1, Math.min(TOTAL_LEVELS, unlocked));

      const bestScores = emptyLevelMap();
      const stars = emptyLevelMap();
      for (let i = 1; i <= TOTAL_LEVELS; i++) {
        bestScores[i] = Number(parsed.bestScores && parsed.bestScores[i]) || 0;
        stars[i] = Number(parsed.stars && parsed.stars[i]) || 0;
      }

      return {
        unlockedLevel: unlocked,
        bestScores,
        stars,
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

  function resetSave(soundEnabled = true) {
    const fresh = defaultSave();
    fresh.soundEnabled = Boolean(soundEnabled);
    persistSave(fresh);
    return fresh;
  }

  window.LF_STORAGE = { loadSave, persistSave, resetSave };
})();
