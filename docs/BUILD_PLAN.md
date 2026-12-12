# Build Plan — Hyperlane Wingmates

## Architecture

Vanilla JS static site, zero dependencies, pseudo-3D canvas.

- `js/data.js` — 4 nations, 20 fighters, 8 weapons, 4 devices,
  3 sectors with waves and named aces, enemy types, scoring
- `js/sim.js` — pure sim (`GF_SIM.step`): flight model, aces with
  evade AI, loadout hardpoints, devices, hyperspace transitions,
  wave/sector flow, damage/score
- `js/render.js` — fighter-select + loadout menus, 3D view, HUD
- `js/game.js` — keyboard + click shell
- `tests/smoke.js` — headless Node test

## Fidelity notes

- All names/stats/missions invented and labeled as such.

## Verification

`node game/tests/smoke.js` — select, loadout, launch, flight,
firing, kills, devices, death, full campaign, stability.
