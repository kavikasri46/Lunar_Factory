(() => {
  'use strict';

  const {
    TOTAL_LEVELS,
    GAME_STATES,
    ROVER_STATES,
    MINERAL_TYPES,
    clamp,
    formatTime,
    starsText
  } = window.LF_CONFIG;

  class UIController {
    constructor() {
      this.roverCardEls = {};
      this.dom = this.cacheDom();
    }

    cacheDom() {
      return {
        hudTop: document.getElementById('hud-top'),
        hudBottom: document.getElementById('hud-bottom'),
        hudLevelLabel: document.getElementById('hud-level-label'),
        hudSectorName: document.getElementById('hud-sector-name'),
        hudHazardPill: document.getElementById('hud-hazard-pill'),
        hudQuotaText: document.getElementById('hud-quota-text'),
        hudQuotaFill: document.getElementById('hud-quota-fill'),
        hudTimer: document.getElementById('hud-timer'),
        hudHits: document.getElementById('hud-hits'),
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
        menuSectorsCleared: document.getElementById('menu-sectors-cleared'),
        menuCampaignBest: document.getElementById('menu-campaign-best'),
        levelGrid: document.getElementById('level-grid'),

        completeTitle: document.getElementById('complete-title'),
        completeStars: document.getElementById('complete-stars'),
        completeUnits: document.getElementById('complete-units'),
        completeBreakdown: document.getElementById('complete-breakdown'),
        completeTrips: document.getElementById('complete-trips'),
        completeEfficiency: document.getElementById('complete-efficiency'),
        completeTimebonus: document.getElementById('complete-timebonus'),
        completeScore: document.getElementById('complete-score'),
        btnCompleteNext: document.getElementById('btn-complete-next'),

        gameoverReason: document.getElementById('gameover-reason'),
        gameoverQuota: document.getElementById('gameover-quota'),
        gameoverScore: document.getElementById('gameover-score'),

        victoryStars: document.getElementById('victory-stars'),
        victoryUnits: document.getElementById('victory-units'),
        victoryTime: document.getElementById('victory-time'),
        victoryEfficiency: document.getElementById('victory-efficiency'),
        victoryTrips: document.getElementById('victory-trips'),
        victoryScore: document.getElementById('victory-score'),
        victoryCampaign: document.getElementById('victory-campaign')
      };
    }

    showOverlay(targetState, previousOverlayReturn) {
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

      const inGame =
        targetState === GAME_STATES.PLAYING ||
        targetState === GAME_STATES.PAUSED ||
        targetState === GAME_STATES.LEVEL_COMPLETE ||
        targetState === GAME_STATES.GAME_OVER ||
        targetState === GAME_STATES.VICTORY ||
        (targetState === GAME_STATES.HOW_TO_PLAY && previousOverlayReturn === GAME_STATES.PAUSED);

      this.dom.hudTop.classList.toggle('hidden', !inGame);
      this.dom.hudBottom.classList.toggle('hidden', !inGame);

      if (targetState === GAME_STATES.MENU) this.dom.overlayMenu.classList.remove('hidden');
      if (targetState === GAME_STATES.LEVEL_SELECT) this.dom.overlayLevels.classList.remove('hidden');
      if (targetState === GAME_STATES.HOW_TO_PLAY) this.dom.overlayHowto.classList.remove('hidden');
      if (targetState === GAME_STATES.PAUSED) this.dom.overlayPause.classList.remove('hidden');
      if (targetState === GAME_STATES.LEVEL_COMPLETE) this.dom.overlayComplete.classList.remove('hidden');
      if (targetState === GAME_STATES.GAME_OVER) this.dom.overlayGameover.classList.remove('hidden');
      if (targetState === GAME_STATES.VICTORY) this.dom.overlayVictory.classList.remove('hidden');
    }

    syncMenuStats(save, levels, onDeploy) {
      let cleared = 0;
      let totalBest = 0;
      for (let i = 1; i <= TOTAL_LEVELS; i++) {
        if ((save.stars[i] || 0) > 0) cleared++;
        totalBest += save.bestScores[i] || 0;
      }
      this.dom.menuSectorsCleared.textContent = `${cleared} / ${TOTAL_LEVELS}`;
      this.dom.menuCampaignBest.textContent = totalBest > 0 ? totalBest.toLocaleString() : '--';

      if (!levels || !this.dom.levelGrid) return;
      this.dom.levelGrid.innerHTML = '';

      for (let i = 1; i <= TOTAL_LEVELS; i++) {
        const lvl = levels[i];
        const unlocked = i <= save.unlockedLevel;
        const stars = save.stars[i] || 0;
        const best = save.bestScores[i] || 0;
        const timerTxt = lvl.timeLimit === null ? '&infin;' : `${lvl.timeLimit}s`;
        const hazardTxt = lvl.blockers.length === 0 ? 'None' : `${lvl.blockers.length} Patrol Blockers`;

        const uniqueTypes = [...new Set(lvl.nodes.map((n) => MINERAL_TYPES[n.type].name))];
        const dustNote = lvl.dustMultiplier > 1.2 ? ` &bull; Dust ${Math.round(lvl.dustMultiplier * 100)}%` : '';

        const card = document.createElement('article');
        card.className = `level-card${unlocked ? '' : ' locked'}`;
        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-num">SECTOR 0${lvl.id}</span>
            <span class="level-diff ${lvl.diffClass}">${lvl.difficulty}</span>
          </div>
          <h3>${lvl.name}</h3>
          <p>${lvl.description}</p>
          <ul class="level-specs">
            <li><strong>Fleet:</strong> ${lvl.roverSpawns.length} Mining Rovers</li>
            <li><strong>Deposits:</strong> ${uniqueTypes.join(', ')}</li>
            <li><strong>Hazards:</strong> ${hazardTxt} &bull; Timer: ${timerTxt}${dustNote}</li>
            <li><strong>Quota:</strong> ${lvl.quota} Units</li>
          </ul>
          <div class="level-card-footer">
            <div class="level-record">
              <span class="stars-display">${starsText(stars)}</span>
              <span class="best-score">${best > 0 ? `Best: ${best.toLocaleString()}` : 'Best: --'}</span>
            </div>
            <button class="btn-primary" ${unlocked ? '' : 'disabled'}>
              ${unlocked ? 'DEPLOY' : `LOCKED (CLEAR S${i - 1})`}
            </button>
          </div>
        `;

        if (unlocked && onDeploy) {
          card.querySelector('button').addEventListener('click', () => onDeploy(lvl.id));
        }
        this.dom.levelGrid.appendChild(card);
      }
    }

    updateSoundButtons(on) {
      this.dom.menuSoundState.textContent = on ? 'ON' : 'OFF';
      this.dom.hudSoundIcon.textContent = on ? 'SFX ON' : 'SFX OFF';
      this.dom.hudSoundBtn.classList.toggle('muted', !on);
    }

    buildFleetCards(rovers, onSelect, onCharge) {
      this.dom.fleetCards.innerHTML = '';
      this.roverCardEls = {};

      for (const r of rovers) {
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
          onSelect(r.id);
        });

        card.querySelector('[data-role="charge"]').addEventListener('click', (ev) => {
          ev.stopPropagation();
          onCharge(r);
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
    }

    syncFleetCardSelection(rovers, selectedRoverId) {
      for (const r of rovers) {
        const els = this.roverCardEls[r.id];
        if (!els) continue;
        els.card.classList.toggle('selected', r.id === selectedRoverId);
      }
    }

    updateTutorialBanner(state, currentLevelId, tutorialStage) {
      if (state !== GAME_STATES.PLAYING || currentLevelId !== 1 || tutorialStage >= 2) {
        this.dom.tutorialBanner.classList.add('hidden');
        return;
      }
      this.dom.tutorialBanner.classList.remove('hidden');
      if (tutorialStage === 0) {
        this.dom.tutorialText.textContent = 'STEP 1: Click & drag from Rover 1 (or click Rover then Node) to assign a Regolith vein.';
      } else if (tutorialStage === 1) {
        this.dom.tutorialText.textContent = 'STEP 2: Watch it mine & haul to the Refinery Hub. Route to the Solar Pad when Battery drops or Dust rises!';
      }
    }

    updateHud({ levelCfg, extractedUnits, quota, timeRemaining, score, collisions, rovers, nodes }) {
      this.dom.hudLevelLabel.textContent = levelCfg.hudLabel;
      this.dom.hudSectorName.textContent = levelCfg.name;
      if (this.dom.hudHazardPill) {
        if (levelCfg.dustMultiplier > 1.2) {
          this.dom.hudHazardPill.textContent = `DUST ${levelCfg.dustMultiplier}x`;
          this.dom.hudHazardPill.classList.remove('hidden');
        } else if (levelCfg.blockers.length > 0) {
          this.dom.hudHazardPill.textContent = `${levelCfg.blockers.length} PATROLS`;
          this.dom.hudHazardPill.classList.remove('hidden');
        } else {
          this.dom.hudHazardPill.classList.add('hidden');
        }
      }

      const pct = clamp((extractedUnits / quota) * 100, 0, 100);
      this.dom.hudQuotaText.textContent = `${extractedUnits} / ${quota} UNITS`;
      this.dom.hudQuotaFill.style.width = `${pct}%`;
      this.dom.hudQuotaFill.classList.toggle('complete', pct >= 100);

      if (timeRemaining === null) {
        this.dom.hudTimer.textContent = '\u221E TRAINING';
        this.dom.hudTimer.className = 'metric-value metric-timer';
      } else {
        this.dom.hudTimer.textContent = formatTime(timeRemaining);
        let cls = 'metric-value metric-timer';
        if (timeRemaining <= 12) cls += ' timer-crit';
        else if (timeRemaining <= 25) cls += ' timer-warn';
        this.dom.hudTimer.className = cls;
      }

      if (this.dom.hudHits) {
        this.dom.hudHits.textContent = String(collisions || 0);
        this.dom.hudHits.style.color = collisions > 0 ? 'var(--hazard-amber)' : 'var(--mint-telemetry)';
      }

      this.dom.hudScore.textContent = String(score).padStart(4, '0');
      const activeCount = rovers.filter((r) => r.battery > 0 && r.state !== ROVER_STATES.STUNNED).length;
      this.dom.hudFleetCount.textContent = `${activeCount} / ${rovers.length} ONLINE`;

      for (const r of rovers) {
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
          ? (nodes.find((n) => n.id === r.assignedNodeId)?.mineral.unitsPerLoad || r.maxCargo)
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

    showLevelComplete({ levelId, nextLevelName, stars, extractedUnits, quota, breakdown, totalTrips, padsUsed, effMult, timeBonus, finalScore }) {
      this.dom.completeTitle.textContent = `SECTOR 0${levelId} COMPLETE`;
      this.dom.btnCompleteNext.textContent = `NEXT SECTOR: ${nextLevelName}`;
      this.dom.completeStars.textContent = starsText(stars);
      this.dom.completeUnits.textContent = `${extractedUnits} / ${quota} Units`;
      this.dom.completeBreakdown.textContent = breakdown;
      this.dom.completeTrips.textContent = `${totalTrips} hauls / ${padsUsed} charges`;
      this.dom.completeEfficiency.textContent = `${effMult.toFixed(2)}x`;
      this.dom.completeTimebonus.textContent = `+${timeBonus} pts`;
      this.dom.completeScore.textContent = finalScore.toLocaleString();
    }

    showVictory({ stars, extractedUnits, quota, timeRemaining, totalTrips, padsUsed, effMult, collisions, finalScore, campaignBest }) {
      this.dom.victoryStars.textContent = starsText(stars);
      this.dom.victoryUnits.textContent = `${extractedUnits} / ${quota} Units`;
      this.dom.victoryTime.textContent = formatTime(timeRemaining);
      this.dom.victoryEfficiency.textContent = `${effMult.toFixed(2)}x (${collisions} hits)`;
      this.dom.victoryTrips.textContent = `${totalTrips} hauls / ${padsUsed} charges`;
      this.dom.victoryScore.textContent = finalScore.toLocaleString();
      this.dom.victoryCampaign.textContent = campaignBest.toLocaleString();
    }

    showGameOver({ reason, extractedUnits, quota, score }) {
      this.dom.gameoverReason.textContent = reason;
      this.dom.gameoverQuota.textContent = `${extractedUnits} / ${quota} Units`;
      this.dom.gameoverScore.textContent = score.toLocaleString();
    }
  }

  window.LF_UI = { UIController };
})();
