# AI & Behavior

## What survives

Nothing — the supplied docs mark all computer-controlled behavior
Unknown, and no code, design notes, or recordings exist.

## Period hints

The game was designed around multiplayer dogfights "in assault
formations" with territory control — implying squad-level AI or
at least formation flying for NPCs/wingmen.

## What the does

Invented but genre-consistent AI:

- **Pursuit**: enemies steer toward the player with class-based
  preferred range (drone 55m, fighter 120m, gunship 240m, ace
  160m) and throttle modulation.
- **Aces evade**: fighters and named aces periodically break off
  on a perpendicular vector when the player closes inside 200m.
- **Weapons**: enemies fire when roughly aimed; heavies mix
  railgun and torpedo salvos; aces cycle rail/missile/arc.
- **Separation**: light flocking push-apart to avoid stacking.
- **Decoy device**: probabilistically negates player hits while
  active (invented mechanic standing in for the unknown
  threat-response AI).
