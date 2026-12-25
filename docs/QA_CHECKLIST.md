# G0191 — Lunar Factory QA Verification Checklist

## 1. Main Menu & Navigation
- [ ] Title `LUNAR FACTORY` and badge `G0191 | SPACE SIMULATION` display cleanly.
- [ ] Background canvas runs autonomous attract-mode rover simulation smoothly.
- [ ] `HOW TO PLAY` opens 3-step visual briefing and closes cleanly (`Close` button or `Esc`).
- [ ] `LEVEL SELECT` displays Sectors 01–05 dynamically with unlock status, star ratings, best scores, and two-click `RESET SAVE`.
- [ ] `AUDIO: ON/OFF` persists across page reloads via `localStorage`.

## 2. Level 1 — Tranquillity Training Basin
- [ ] 2 Rovers, 2 Regolith veins, 1 Ilmenite deposit, 1 Solar Pad, 0 blockers, `∞ TRAINING` timer.
- [ ] Guided directive banner updates from Step 1 (assign rover) to Step 2 (mine & recharge) and hides after first delivery.
- [ ] Quota completes at `150 / 150 Units`, unlocking Sector 02 and saving stars/best score.

## 3. Sectors 02–05 — Escalation & Dust Storm Campaigns
- [ ] Sector 02 (`250u`, `90s`, 3 rovers, 2 blockers), Sector 03 (`320u`, `95s`, 3 rovers, 3 blockers), Sector 04 (`400u`, `100s`, 4 rovers, 3 blockers, `1.5x` dust), and Sector 05 (`500u`, `105s`, 4 rovers, 4 blockers).
- [ ] Patrol Blocker impacts trigger spark particles, drop unrefined cargo, deduct 18% battery, and stun the rover for `2.5s`.
- [ ] Timer reaching `00:00` or all rovers depleting battery simultaneously triggers `GAME_OVER` with instant `RETRY SECTOR`.
- [ ] Clearing Sectors 01–04 unlocks the next sector via `NEXT SECTOR`; clearing Sector 05 (`500 / 500 Units`) opens the Final Victory screen with combined 5-sector campaign score.

## 4. Controls & Audio
- [ ] Mouse/Touch click-and-drag locks route to mineral veins, Solar Pads, or Hub.
- [ ] Click-to-assign works with mouse and keyboard (`1`–`4`, `Tab`/`Shift+Tab` to cycle, `C` to nearest pad, `H` to recall cargo to Hub).
- [ ] `Space` / `Esc` pauses and resumes cleanly without duplicate `requestAnimationFrame` loops.
- [ ] `R` restarts the active sector cleanly without timer drift.
