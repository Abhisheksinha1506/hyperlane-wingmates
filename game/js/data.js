/* Hyperlane Wingmates — data tables.
   Recovered facts (web + old-games.ru + apajalista listing):
   ~2002; demo v2.8.0 (~26.8MB, open beta March 2002); 20
   selectable fighters; custom weapons loadout; later design:
   8 nations, 26th century, hyperspace between stars, base
   building, assault formations, territory control.
   Invented: all names/stats/missions below. */
(function () {
  const GF = (window.GF = window.GF || {});
  GF.DATA = {
    title: "Hyperlane Wingmates",
    tagline: "Pick your fighter. Hold the lane.",
    nations: [
      { id: "vanguard", name: "Vanguard Compact", color: "#4db2ff" },
      { id: "helios", name: "Helios Syndicate", color: "#ffd24d" },
      { id: "krait", name: "Krait Dominion", color: "#ff5a4d" },
      { id: "umbra", name: "Umbra Concord", color: "#b46bff" },
    ],
    // 20 fighters — angel/ace theme names, stats invented.
    fighters: [
      { id: "seraph", name: "Seraph Interceptor", nation: "vanguard", role: "dogfighter",
        hull: 90, shield: 50, armor: 30, speed: 120, turn: 1.7, hardpoints: 2,
        desc: "Light frontier interceptor" },
      { id: "cherub", name: "Cherub Scout", nation: "vanguard", role: "scout",
        hull: 60, shield: 40, armor: 15, speed: 140, turn: 2.0, hardpoints: 1,
        desc: "Fast recon platform" },
      { id: "archon", name: "Archon Heavy", nation: "vanguard", role: "heavy",
        hull: 160, shield: 80, armor: 70, speed: 85, turn: 1.1, hardpoints: 3,
        desc: "Armored line breaker" },
      { id: "wisp", name: "Wisp Phantom", nation: "helios", role: "stealth",
        hull: 70, shield: 60, armor: 20, speed: 115, turn: 1.8, hardpoints: 2,
        desc: "Low-signature raider" },
      { id: "sol", name: "Sol Crown", nation: "helios", role: "dogfighter",
        hull: 110, shield: 70, armor: 40, speed: 105, turn: 1.5, hardpoints: 2,
        desc: "Solar-regalia duelist" },
      { id: "ember", name: "Ember Wing", nation: "helios", role: "bomber",
        hull: 130, shield: 55, armor: 60, speed: 90, turn: 1.0, hardpoints: 3,
        desc: "Payload carrier" },
      { id: "nightshade", name: "Nightshade", nation: "krait", role: "assassin",
        hull: 65, shield: 45, armor: 18, speed: 135, turn: 1.9, hardpoints: 2,
        desc: "Close-range killer" },
      { id: "razor", name: "Razor Kestrel", nation: "krait", role: "dogfighter",
        hull: 95, shield: 50, armor: 32, speed: 125, turn: 1.6, hardpoints: 2,
        desc: "Predator frame" },
      { id: "maw", name: "Maw Reaver", nation: "krait", role: "heavy",
        hull: 170, shield: 70, armor: 80, speed: 80, turn: 0.95, hardpoints: 3,
        desc: "Capital raider" },
      { id: "lumen", name: "Lumen Seraph", nation: "umbra", role: "support",
        hull: 85, shield: 90, armor: 25, speed: 100, turn: 1.4, hardpoints: 2,
        desc: "Shield-anchor escort" },
      { id: "void", name: "Void Regent", nation: "umbra", role: "controller",
        hull: 120, shield: 85, armor: 45, speed: 95, turn: 1.3, hardpoints: 3,
        desc: "Area-denial flagship" },
      { id: "aegis", name: "Aegis Warden", nation: "umbra", role: "tank",
        hull: 190, shield: 100, armor: 90, speed: 70, turn: 0.85, hardpoints: 2,
        desc: "Mobile fortress" },
      { id: "dart", name: "Dart Wing", nation: "vanguard", role: "scout",
        hull: 55, shield: 35, armor: 12, speed: 145, turn: 2.1, hardpoints: 1,
        desc: "Extreme agility" },
      { id: "bastion", name: "Bastion Prime", nation: "helios", role: "heavy",
        hull: 175, shield: 85, armor: 75, speed: 80, turn: 1.0, hardpoints: 3,
        desc: "Siege platform" },
      { id: "specter", name: "Specter", nation: "krait", role: "stealth",
        hull: 68, shield: 42, armor: 16, speed: 130, turn: 1.95, hardpoints: 1,
        desc: "Ambush frame" },
      { id: "halo", name: "Halo Ascendant", nation: "umbra", role: "support",
        hull: 95, shield: 95, armor: 30, speed: 98, turn: 1.35, hardpoints: 2,
        desc: "Aura projector" },
      { id: "talon", name: "Talon Fang", nation: "krait", role: "assassin",
        hull: 80, shield: 48, armor: 22, speed: 138, turn: 1.85, hardpoints: 2,
        desc: "Strike craft" },
      { id: "crown", name: "Crown of Thorns", nation: "helios", role: "dogfighter",
        hull: 105, shield: 65, armor: 38, speed: 110, turn: 1.45, hardpoints: 2,
        desc: "Champion duelist" },
      { id: "monolith", name: "Monolith Seraph", nation: "vanguard", role: "heavy",
        hull: 185, shield: 90, armor: 85, speed: 75, turn: 0.9, hardpoints: 3,
        desc: "Walking fortress" },
      { id: "eclipse", name: "Eclipse Fang", nation: "umbra", role: "controller",
        hull: 115, shield: 88, armor: 42, speed: 102, turn: 1.4, hardpoints: 3,
        desc: "Dark orchestrator" },
    ],
    // Weapons — loadout slots (recovered: custom weapons loadout).
    weapons: {
      pulse:    { name: "Pulse Laser", dmg: 7, rof: 0.13, speed: 340, range: 450, spread: 0.012, color: "#7fd4ff", kind: "beam" },
      rail:     { name: "Railgun", dmg: 26, rof: 0.55, speed: 700, range: 700, spread: 0.002, color: "#fff2a0", kind: "slug" },
      flak:     { name: "Flak Array", dmg: 5, rof: 0.08, speed: 300, range: 200, spread: 0.09, color: "#ffb060", kind: "flak" },
      missiles: { name: "Seeker Swarm", dmg: 22, rof: 0.9, speed: 240, range: 600, spread: 0.04, color: "#ffd27f", kind: "missile", homing: 3.0, ammo: 10 },
      torp:     { name: "Lance Torpedo", dmg: 55, rof: 2.2, speed: 170, range: 700, spread: 0.008, color: "#ff5a8a", kind: "missile", splash: 46 },
      arc:      { name: "Arc Caster", dmg: 12, rof: 0.3, speed: 260, range: 380, spread: 0.02, color: "#b46bff", kind: "beam" },
      scatter:  { name: "Scattergun", dmg: 4, rof: 0.4, speed: 280, range: 160, spread: 0.16, color: "#ff8a5a", kind: "flak" },
      lances:   { name: "Phase Lances", dmg: 15, rof: 0.4, speed: 500, range: 550, spread: 0.006, color: "#7dffd4", kind: "slug" },
    },
    // Devices — recovered concept: attachable devices/upgrades.
    devices: {
      repair:    { name: "Repair Drone", desc: "+4 hull/s", heal: 4 },
      shieldcell:{ name: "Shield Cell", desc: "+30 shield on use", shield: 30 },
      overdrive: { name: "Overdrive", desc: "+40% speed 6s", boost: 1.4, dur: 6 },
      decoy:     { name: "Decoy Emitter", desc: "draws fire 4s", decoy: 4 },
    },
    // Sectors — hyperspace hops between stars (space-opera).
    sectors: [
      { name: "Sector K-7 · Verge", ace: "Dagger Ace", waves: [
        { drones: 2, fighters: 2 }, { fighters: 3, drones: 2 }]},
      { name: "Sector H-12 · Ember Reach", ace: "Maw of Hours", waves: [
        { fighters: 3, drones: 3 }, { fighters: 4, drones: 2, heavy: 1 }]},
      { name: "Sector U-0 · Throne of Angels", ace: "The Seraph of Ruin", waves: [
        { fighters: 4, drones: 4, heavy: 1 }, { fighters: 3, drones: 3, heavy: 2, ace: 1 }]},
    ],
    enemyTypes: {
      drone:   { name: "Raider Drone", hull: 24, shield: 8, armor: 4, speed: 135, turn: 2.1, hitR: 5, score: 50, weapons: ["scatter"] },
      fighter: { name: "Hostile Fighter", hull: 60, shield: 35, armor: 18, speed: 115, turn: 1.5, hitR: 6, score: 100, weapons: ["pulse", "flak"] },
      heavy:   { name: "Gunship", hull: 150, shield: 60, armor: 60, speed: 80, turn: 1.0, hitR: 11, score: 300, weapons: ["rail", "torp"] },
      ace:     { name: "Named Ace", hull: 200, shield: 100, armor: 70, speed: 125, turn: 1.8, hitR: 7, score: 800, weapons: ["rail", "missiles", "arc"] },
    },
    scoring: { killDrone: 50, killFighter: 100, killHeavy: 300, killAce: 800,
               sectorClear: 300, campaignBonus: 2000, hit: 5 },
  };
  if (typeof module !== "undefined" && module.exports) module.exports = GF.DATA;
})();
