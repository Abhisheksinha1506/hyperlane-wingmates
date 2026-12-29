# Hyperlane Wingmates

![Concept art: White winged fighters break formation through a golden nebula as a hyperspace gate opens.](docs/concept-art.svg)

Pick from 20 fighters, tune the loadout and fight through hyperspace sectors in a space combat sim.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://hyperlane-wingmates.vercel.app

![hyperlane-wingmates Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, sim.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["shipModel, makeShip, newGame, fighterById"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **20 selectable fighters** — angel/ace-themed hulls across 4
  invented nations (Vanguard Compact, Helios Syndicate, Krait
  Dominion, Umbra Concord) with real trade-offs in hull, shield,
  armor, speed, turn rate, and hardpoint count.
- **Custom weapons loadout** — fill 1–3 hardpoints from 8 ordnance
  types: pulse lasers, railguns, flak arrays, seeker swarms,
  lance torpedoes, arc casters, scatterguns, and phase lances.
- **Attachable devices** — up to 2 per sortie: repair drone,
  shield cell, overdrive, and decoy emitter.
- **Hyperspace campaign** — three sectors (K-7 Verge, H-12 Ember
  Reach, U-0 Throne of Angels) linked by warp transitions, each
  fielding escalating waves of drones, fighters, gunships, and
  named aces — capped by the boss, "The Seraph of Ruin".
- **Ace AI** — enemies pursue at class-appropriate range and
  periodically break off into evasive maneuvers when the player
  closes in.
- **Shield → armor → hull damage** with score rewards by kill
  class and accuracy tracking.
- **Headless-testable sim** — pure JS core; `tests/smoke.js`
  validates the full campaign path without a browser.
- **Zero dependencies** — plain HTML5 canvas and vanilla JS.

## How to play / controls

Open `game/index.html` directly in any modern browser — no server required.

| Input | Action |
|---|---|
| W / S | Throttle up / down |
| Arrow keys | Pitch / yaw |
| Numpad 7 / 9 | Bank left / right |
| Ctrl | Fire weapon A |
| Space | Fire weapon B |
| T | Cycle target |
| X | Cycle hardpoint |
| Shift | Afterburner |
| 1 / 2 / 3 | Use device |
| Enter / Esc | Advance screens / menu |

## Getting started

1. Clone or download this repository.
2. Open `game/index.html` in a browser, or run
   `python3 -m http.server` inside `game/` and visit
   `http://localhost:8000`.
3. Pick a fighter, fit weapons and devices, press ENTER to launch.

To verify the simulation without a browser:

```
node game/tests/smoke.js
```

To lint all JavaScript:

```
for f in game/js/*.js game/tests/*.js; do node --check "$f"; done
```

## Game content

The campaign fields three hyperspace-linked sectors. Each opens
with a warp transition, then waves of hostile drones, fighters,
and gunships — the final sector adds named aces with evasion AI
and mixed ordnance. Your loadout determines the fight: railguns
hit hard at range, flak and scatterguns shred drones up close,
seeker swarms home on your locked target, and torpedoes splash
gunships. Devices patch you up mid-fight — repair drones heal
over time, shield cells restore the shield layer, overdrive boosts
top speed, and decoys draw fire. Clear all three sectors to earn
the campaign bonus.

## Project structure

```
game/            Playable browser game (static site)
  index.html     Entry point
  css/style.css  Page styling
  js/data.js     Fighters, nations, weapons, devices, sectors
  js/sim.js      Pure simulation core (GF_SIM.step + actions)
  js/render.js   Canvas UI: menus, 3D view, HUD
  js/game.js     Input/click shell
  tests/smoke.js Headless Node smoke test
wiki/            Documentation wiki (open wiki/index.html)
  01-overview.md … 06-faq.md
docs/            Build plan, playtest notes, known issues
TITLE.txt        Canonical game title
DESCRIPTION.txt  One-line repo description
TOPICS.txt       GitHub topics
LICENSE          MIT license
TODO.md          Future work
BUILD_COMMANDS.txt  Lint/smoke commands used by the build gate
```

## Roadmap / known issues

See `docs/KNOWN_ISSUES.md` and `TODO.md`. Highlights: all fighter
names, stats, missions, and AI are invented because the demo
executable and game data are absent; the real game was
multiplayer, so this is a single-player interpretation; there are
no bases, formations, territory, or true hyperspace travel
beyond the transition effect.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
