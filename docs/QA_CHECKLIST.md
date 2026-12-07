# G0191 — Lunar Factory QA Verification Checklist

## 1. Main Menu & Navigation
- [ ] Title `LUNAR FACTORY` and badge `G0191 | SPACE SIMULATION` display cleanly.
- [ ] Background canvas runs autonomous attract-mode rover simulation smoothly.
- [ ] `HOW TO PLAY` opens 3-step visual briefing and closes cleanly (`Close` button or `Esc`).
- [ ] `LEVEL SELECT` displays Sector 01 (Training) and Sector 02 (Escalation, locked until Sector 01 clear).
- [ ] `AUDIO: ON/OFF` persists across page reloads via `localStorage`.

## 2. Level 1 — Tranquillity Training Basin
- [ ] 2 Rovers, 2 Regolith veins, 1 Ilmenite deposit, 1 Solar Pad, 0 blockers, `∞ TRAINING` timer.
- [ ] Guided directive banner updates from Step 1 (assign rover) to Step 2 (mine & recharge) and hides after first delivery.
- [ ] Quota completes at `150 / 150 Units`, unlocking Sector 02 and saving stars/best score.

## 3. Level 2 — Shackleton Patrol Sector
- [ ] 3 Rovers, 4 mineral deposits (Regolith, Ilmenite, 2 Helium-3 vents), 2 Solar Pads, 2 moving Patrol Blockers, `90s` countdown timer.
- [ ] Patrol Blocker impacts trigger spark particles, drop unrefined cargo, deduct 18% battery, and stun the rover for `2.5s`.
- [ ] Timer reaching `00:00` or all 3 rovers depleting battery simultaneously triggers `GAME_OVER` with instant `RETRY SECTOR`.
- [ ] Reaching `250 / 250 Units` before timeout opens the Final Victory screen with time bonus, haul/charge counts, and efficiency multiplier.

## 4. Controls & Audio
- [ ] Mouse/Touch click-and-drag locks route to mineral veins, Solar Pads, or Hub.
- [ ] Click-to-assign works with mouse and keyboard (`1`–`3`, `C` to nearest pad).
- [ ] `Space` / `Esc` pauses and resumes cleanly without duplicate `requestAnimationFrame` loops.
- [ ] `R` restarts the active sector cleanly without timer drift.
