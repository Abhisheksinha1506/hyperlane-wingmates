# Playtest Notes — Hyperlane Wingmates

## How to run

Open `game/index.html` in a browser.

## Flow

1. Click a fighter (20 hulls, 4 nations) → ENTER.
2. Click weapons (up to hardpoint count) + devices (max 2) →
   ENTER to launch.
3. Dogfight through 3 sectors; hyperspace jumps between waves.
4. ENTER after victory/death returns to hangar.

## Controls

W/S throttle · arrows pitch/yaw · numpad 7/9 bank · Ctrl fire A ·
Space fire B · T target · X hardpoint · Shift boost · 1-3 devices.

## Automated coverage

`game/tests/smoke.js` — 12 checks incl. full campaign victory.
