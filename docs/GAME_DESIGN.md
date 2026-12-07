# G0191 — Lunar Factory: Design & Architecture

## Phase 1: Concept & Core Gameplay Loop
- **Setting:** Single-screen sunlit/shadowed lunar crater industrial facility (`1280 x 720` virtual canvas).
- **Player Role:** Mission Director commanding autonomous mining rovers between crystalline mineral veins, golden Solar Charging Pads, and a central Lunar Refinery Hub.
- **Core Loop:**
  1. Inspect rovers, Refinery Hub, Solar Charging Pads, and mineral deposits.
  2. Assign rovers via click-and-drag, click-to-assign, or keyboard shortcuts (`1`–`3`, `C`).
  3. Rovers autonomously travel (`MOVING_TO_NODE`), drill (`MINING`), haul (`RETURNING_TO_HUB`), and unload ore to advance the sector quota.
  4. Monitor battery drain and electrostatic dust buildup; route rovers to Solar Pads (`CHARGING`) before stalling.
  5. In Sector 2, avoid sweeping patrol blockers (`STUNNED` penalty & cargo loss on impact) and beat the `90s` countdown timer.

## Module Architecture (`src/` + `game.js`)
- `src/config.js` — Palette tokens, mineral economics, state enums, and math helpers.
- `src/renderer.js` — Lunar backdrop generator and 2D Canvas entity/VFX renderer.
- `src/ui.js` — HUD, Fleet Dock, and screen overlay controller.
- `src/simulation.js` — Rover AI state machine, avoidance steering, energy/dust, and blocker collisions.
- `src/levels.js` — Sector 01 (Tranquillity Training Basin) through Sector 05 (Copernicus Core Extraction) definitions.
- `src/audio.js` — Procedural Web Audio API synthesizer.
- `src/storage.js` — `localStorage` progression & settings persistence.
- `game.js` — Centralized game loop, state transitions, and input coordination.
