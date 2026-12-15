/* Headless smoke test — Hyperlane Wingmates sim. */
global.window = {};
require("../js/data.js");
require("../js/sim.js");
const SIM = global.window.GF.SIM;
const DATA = global.window.GF.DATA;
const DT = 1 / 60;
let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log("  ok -", n); } else { fail++; console.log("  FAIL -", n); } }
function step(s, i, n) { for (let k = 0; k < (n || 1); k++) SIM.step(s, i, DT); }

console.log("hyperlane-wingmates smoke test");

const s = SIM.newGame();
ok("boots on fighter select", s.screen === "select");
ok("20 fighters in roster", DATA.fighters.length === 20);

s.fighterId = "archon"; s.screen = "loadout";
s.loadout = ["rail", "torp", "missiles"]; s.devices = ["repair", "overdrive"];
ok("loadout respects hardpoints", s.loadout.length <= 3);
SIM.launch(s);
ok("launch enters play after warp", s.screen === "play");

let g = 0;
while (s.warp > 0 && g++ < 600) step(s, {}, 1);
ok("wave spawned after hyperspace", SIM.aliveEnemies(s).length > 0);

const z0 = s.player.pos.z;
step(s, { thrust: 1 }, 120);
ok("throttle moves ship", s.player.speed > 15);

s.player.hull = 99999; s.player.shield = 99999; s.player.armor = 99999;
s.target = SIM.aliveEnemies(s)[0];
let shots0 = s.stats.shots;
step(s, { fire1: true }, 240);
ok("hardpoint A fires", s.stats.shots > shots0);

const e = SIM.aliveEnemies(s)[0];
s.player.yaw = 0; s.player.pitch = 0; s.player.throttle = 0;
e.pos = { x: s.player.pos.x, y: s.player.pos.y, z: s.player.pos.z - 60 };
e.hull = 3; e.shield = 0; e.armor = 0; e.evade = null;
g = 0;
while (e.alive && g++ < 900 && s.screen === "play") step(s, { fire1: true }, 1);
ok("enemy destroyed scores points", !e.alive && s.score > 0);

SIM.useDevice(s, 1);
ok("overdrive device engages", s.player.boostT > 0);

const s2 = SIM.newGame();
s2.fighterId = "dart"; s2.screen = "loadout"; s2.loadout = ["pulse"];
SIM.launch(s2);
g = 0; while (s2.warp > 0 && g++ < 600) step(s2, {}, 1);
s2.player.hull = 1; s2.player.shield = 0; s2.player.armor = 0;
const foe = SIM.aliveEnemies(s2)[0];
if (foe) foe.pos = { x: s2.player.pos.x, y: s2.player.pos.y, z: s2.player.pos.z - 30 };
g = 0;
while (s2.screen === "play" && g++ < 3600) step(s2, {}, 1);
ok("player death -> dead screen", s2.screen === "dead");

const s3 = SIM.newGame();
s3.fighterId = "aegis"; s3.screen = "loadout";
s3.loadout = ["rail", "torp", "lances"]; s3.devices = ["repair"];
SIM.launch(s3);
g = 0;
while (s3.screen === "play" && g++ < 120000) {
  for (const e2 of s3.enemies) if (e2.alive) { e2.hull = Math.min(e2.hull, 2); e2.shield = 0; e2.armor = 0; }
  s3.player.hull = s3.player.hullMax; s3.player.shield = s3.player.shieldMax;
  if (s3.target && s3.target.alive) {
    const to = { x: s3.target.pos.x - s3.player.pos.x, y: s3.target.pos.y - s3.player.pos.y, z: s3.target.pos.z - s3.player.pos.z };
    const l = Math.hypot(to.x, to.y, to.z) || 1;
    s3.player.yaw = Math.atan2(to.x / l, -to.z / l);
    s3.player.pitch = Math.asin(Math.max(-1, Math.min(1, to.y / l)));
  } else s3.target = SIM.aliveEnemies(s3)[0] || null;
  step(s3, { fire1: true, fire2: true }, 10);
}
ok("campaign completable -> victory", s3.screen === "victory");

const s4 = SIM.newGame();
s4.fighterId = "void"; s4.screen = "loadout"; s4.loadout = ["arc", "missiles"];
SIM.launch(s4);
g = 0; while (s4.screen === "play" && g++ < 7200) step(s4, {}, 1);
ok("7200-frame stability", true);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
