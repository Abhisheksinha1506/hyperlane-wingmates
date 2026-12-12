/* Hyperlane Wingmates — pure simulation core.
   Pseudo-3D space dogfight with fighter select, weapon loadout,
   devices, and hyperspace sector progression. GF_SIM API. */
(function () {
  const GF = (window.GF = window.GF || {});
  const DATA = GF.DATA;
  const V3 = {
    add: (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }),
    sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }),
    scale: (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s }),
    len: (a) => Math.hypot(a.x, a.y, a.z),
    norm: (a) => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; },
    dot: (a, b) => a.x * b.x + a.y * b.y + a.z * b.z,
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
  };
  const fwd = (yaw, pitch) => {
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return { x: sy * cp, y: sp, z: -cy * cp };
  };
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  function makeShip(kind, faction, spec, pos, yaw) {
    return {
      kind, faction, spec,
      name: spec.name || kind,
      pos: pos || { x: 0, y: 0, z: 0 }, yaw: yaw || 0, pitch: 0, roll: 0,
      throttle: 50, speed: 0,
      hull: spec.hull, hullMax: spec.hull,
      shield: spec.shield || 0, shieldMax: spec.shield || 0,
      armor: spec.armor || 0, armorMax: spec.armor || 0,
      weapons: (spec.weapons || []).slice(), wpnIdx: 0,
      cooldowns: {}, ammo: {}, alive: true,
      hitR: spec.hitR || (kind === "heavy" ? 11 : kind === "ace" ? 7 : 6),
      score: spec.score || 100,
      evade: kind === "ace" || kind === "fighter" ? { t: Math.random() * 4 } : null,
      spin: 0,
    };
  }

  function newGame() {
    return {
      screen: "select", fighterId: "seraph", loadout: ["pulse", "missiles"],
      devices: [], sectorIdx: 0, waveIdx: 0,
      score: 0, kills: 0, time: 0, shake: 0,
      player: null, enemies: [], projectiles: [], particles: [],
      target: null, msg: "", stats: { shots: 0, hits: 0 },
      warp: 0, // hyperspace transition timer
    };
  }
  function fighterById(id) { return DATA.fighters.find(f => f.id === id) || DATA.fighters[0]; }

  function launch(s) {
    const f = fighterById(s.fighterId);
    const spec = {
      name: f.name, hull: f.hull, shield: f.shield, armor: f.armor,
      speed: f.speed, turn: f.turn, hitR: 6, score: 0,
      weapons: s.loadout.slice(),
    };
    const p = makeShip("player", "player", spec, { x: 0, y: 0, z: 0 }, 0);
    for (const w of s.loadout) {
      const wd = DATA.weapons[w];
      if (wd.ammo !== undefined) p.ammo[w] = wd.ammo;
    }
    for (const d of s.devices) {
      if (d === "overdrive") p.boostT = 0;
      if (d === "decoy") p.decoyT = 0;
      if (d === "repair") p.repairOn = true;
    }
    s.player = p;
    s.sectorIdx = 0; s.waveIdx = 0; s.score = 0; s.kills = 0;
    s.screen = "play";
    s.msg = "Hyperspace jump — " + DATA.sectors[0].name;
    s.warp = 1.6;
  }

  function spawnWave(s) {
    const sec = DATA.sectors[s.sectorIdx];
    const w = sec.waves[s.waveIdx];
    const p = s.player;
    const f = fwd(p.yaw, p.pitch);
    const right = { x: -f.z, y: 0, z: f.x };
    let n = 0;
    const spawn = (kind, count, spread) => {
      for (let i = 0; i < count; i++) {
        const side = (i % 2 ? 1 : -1) * (spread + (i >> 1) * 40);
        const up = ((i * 41) % 90) - 45;
        const spec = kind === "ace" ? { ...DATA.enemyTypes.ace, name: sec.ace } : DATA.enemyTypes[kind];
        const e = makeShip(kind, "enemy", spec,
          V3.add(V3.add(p.pos, V3.scale(f, 520 + n * 70)), V3.add(V3.scale(right, side), { x: 0, y: up, z: 0 })),
          p.yaw + Math.PI);
        s.enemies.push(e); n++;
      }
    };
    if (w.drones) spawn("drone", w.drones, 110);
    if (w.fighters) spawn("fighter", w.fighters, 130);
    if (w.heavy) spawn("heavy", w.heavy, 200);
    if (w.ace) spawn("ace", w.ace, 260);
    s.msg = `${sec.name} — wave ${s.waveIdx + 1}/${sec.waves.length}`;
  }
  const aliveEnemies = s => s.enemies.filter(e => e.alive);

  function fire(s, shooter, wpnId) {
    const w = DATA.weapons[wpnId];
    if (!w || (shooter.cooldowns[wpnId] || 0) > 0) return;
    if (shooter.ammo && shooter.ammo[wpnId] !== undefined && shooter.ammo[wpnId] <= 0) {
      if (shooter === s.player) s.msg = w.name + " expended";
      return;
    }
    shooter.cooldowns[wpnId] = w.rof;
    if (shooter.ammo && shooter.ammo[wpnId] !== undefined) shooter.ammo[wpnId]--;
    const fw = fwd(shooter.yaw, shooter.pitch);
    let dir = fw;
    const tgt = shooter === s.player ? s.target : s.player;
    if (tgt && tgt.alive) {
      const to = V3.norm(V3.sub(tgt.pos, shooter.pos));
      if (V3.dot(fw, to) > 0.55) dir = to;
    }
    dir = V3.norm({
      x: dir.x + (Math.random() - 0.5) * w.spread * 2,
      y: dir.y + (Math.random() - 0.5) * w.spread * 2,
      z: dir.z + (Math.random() - 0.5) * w.spread * 2,
    });
    s.projectiles.push({
      pos: V3.add(shooter.pos, V3.scale(fw, shooter.hitR + 2)),
      vel: V3.scale(dir, w.speed), life: w.range / w.speed,
      dmg: w.dmg, owner: shooter.faction, color: w.color,
      homing: w.homing || 0, splash: w.splash || 0,
      target: tgt && tgt.alive ? tgt : null, kind: w.kind,
    });
    if (shooter === s.player) s.stats.shots++;
  }

  function damage(s, ship, dmg) {
    if (!ship.alive) return;
    // decoy: redirect some fire
    if (ship === s.player && ship.decoyT > 0 && Math.random() < 0.6) return;
    let left = dmg;
    if (ship.shield > 0) { const a = Math.min(ship.shield, left); ship.shield -= a; left -= a; }
    if (left > 0 && ship.armor > 0) { const a = Math.min(ship.armor, left); ship.armor -= a; left -= a; }
    if (left > 0) ship.hull -= left;
    if (ship === s.player) s.shake = Math.min(1, s.shake + 0.22);
    if (ship.hull <= 0) {
      ship.alive = false; ship.hull = 0;
      explode(s, ship.pos, ship.spec && ship.spec.hitR > 8 ? 4 : 1);
      if (ship === s.player) { s.screen = "dead"; s.msg = "Fighter lost"; }
      else if (ship.faction === "enemy") {
        s.score += ship.score; s.kills++;
        s.msg = `${ship.name} destroyed +${ship.score}`;
      }
    }
  }
  function explode(s, pos, n) {
    for (let i = 0; i < 20 * n; i++) {
      const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.5) * Math.PI;
      s.particles.push({
        pos: { ...pos },
        vel: { x: Math.cos(a) * Math.cos(b) * 70, y: Math.sin(b) * 70, z: Math.sin(a) * Math.cos(b) * 70 },
        life: 0.7 + Math.random() * 0.8, t: 0,
        color: ["#ffb060", "#ff6040", "#ffe9a0"][i % 3], size: 2 + Math.random() * 3,
      });
    }
  }

  function enemyAI(s, e, dt) {
    const p = s.player;
    if (!p.alive) return;
    const toP = V3.sub(p.pos, e.pos);
    const dist = V3.len(toP);
    const desired = V3.norm(toP);
    // aces evade: periodic break-turn perpendicular to player
    let aim = desired;
    if (e.evade) {
      e.evade.t -= dt;
      if (e.evade.t <= 0) { e.evade.t = 2.5 + Math.random() * 3; e.evade.dir = Math.random() < 0.5 ? 1 : -1; e.evade.on = Math.random() < 0.6; }
      if (e.evade.on && dist < 200) {
        const side = { x: -desired.z * e.evade.dir, y: (Math.random() - 0.5) * 0.4, z: desired.x * e.evade.dir };
        aim = V3.norm(V3.add(desired, V3.scale(side, 0.9)));
      }
    }
    const ty = Math.atan2(aim.x, -aim.z);
    const tp = Math.asin(Math.max(-1, Math.min(1, aim.y)));
    const turn = e.spec.turn;
    e.yaw += wrap(ty - e.yaw) * Math.min(1, turn * dt * 3);
    e.pitch += (tp - e.pitch) * Math.min(1, turn * dt * 2);
    const want = e.kind === "drone" ? 55 : e.kind === "heavy" ? 240 : e.kind === "ace" ? 160 : 120;
    e.throttle = dist > want * 1.5 ? 95 : dist < want * 0.5 ? 40 : 65;
    const fw = fwd(e.yaw, e.pitch);
    if (V3.dot(fw, desired) > 0.9 && dist < 420) {
      fire(s, e, e.spec.weapons[0]);
      if (e.spec.weapons.length > 1 && Math.random() < dt * 0.5) {
        fire(s, e, e.spec.weapons[1 + Math.floor(Math.random() * (e.spec.weapons.length - 1))]);
      }
    }
    const spd = e.throttle / 100 * e.spec.speed;
    e.speed = spd;
    e.pos = V3.add(e.pos, V3.scale(fw, spd * dt));
    for (const o of s.enemies) {
      if (o === e || !o.alive) continue;
      const d = V3.sub(e.pos, o.pos), l = V3.len(d);
      if (l < 28 && l > 0.01) e.pos = V3.add(e.pos, V3.scale(V3.norm(d), -10 * dt));
    }
  }

  function cycleTarget(s) {
    const list = aliveEnemies(s);
    if (!list.length) { s.target = null; return; }
    const i = s.target ? list.indexOf(s.target) : -1;
    s.target = list[(i + 1) % list.length];
  }

  function step(s, input, dt) {
    s.time += dt;
    for (const pt of s.particles) { pt.t += dt; pt.pos = V3.add(pt.pos, V3.scale(pt.vel, dt)); }
    s.particles = s.particles.filter(p => p.t < p.life);
    s.shake = Math.max(0, s.shake - dt * 2);
    if (s.screen !== "play") return;
    const p = s.player;
    input = input || {};

    if (s.warp > 0) {
      s.warp -= dt;
      // drift stars visually; no control
      for (const pr of s.projectiles) pr.life -= dt;
      s.projectiles = s.projectiles.filter(pr => pr.life > 0);
      if (s.warp <= 0) spawnWave(s);
      return;
    }

    // ---- flight ----
    const spec = p.spec;
    if (input.thrust) p.throttle = Math.max(0, Math.min(100, p.throttle + input.thrust * 45 * dt));
    const turn = spec.turn * (p.boostT > 0 ? 0.75 : 1);
    p.yaw += (input.yaw || 0) * turn * dt;
    p.pitch = Math.max(-1.2, Math.min(1.2, p.pitch + (input.pitch || 0) * turn * dt));
    p.roll += ((input.bank || 0) * 0.8 - p.roll) * Math.min(1, 6 * dt);
    if (input.cycleWpn) { p.wpnIdx = (p.wpnIdx + 1) % p.weapons.length; s.msg = "Hardpoint: " + DATA.weapons[p.weapons[p.wpnIdx]].name; }
    if (input.targetNext) cycleTarget(s);
    p.afterburn = !!input.afterburn && p.throttle > 10;

    // devices
    if (p.boostT > 0) p.boostT -= dt;
    if (p.decoyT > 0) p.decoyT -= dt;
    if (p.repairOn && p.hull < p.hullMax) p.hull = Math.min(p.hullMax, p.hull + DATA.devices.repair.heal * dt);
    if (input.useDevice !== undefined && p.devicesUsed) {
      // handled by game shell calling useDevice
    }

    for (const k in p.cooldowns) p.cooldowns[k] = Math.max(0, p.cooldowns[k] - dt);
    if (input.fire1) fire(s, p, p.weapons[p.wpnIdx % p.weapons.length]);
    if (input.fire2) fire(s, p, p.weapons[(p.wpnIdx + 1) % p.weapons.length]);

    const boost = p.boostT > 0 ? DATA.devices.overdrive.boost : 1;
    const targetSpeed = p.throttle / 100 * spec.speed * (p.afterburn ? 1.6 : 1) * boost;
    p.speed += (targetSpeed - p.speed) * Math.min(1, 1.4 * dt);
    const fw = fwd(p.yaw, p.pitch);
    p.pos = V3.add(p.pos, V3.scale(fw, p.speed * dt));
    const R = 1700;
    if (V3.len(p.pos) > R) { const n = V3.norm(p.pos); p.pos = V3.scale(n, R); s.msg = "Returning to the fight"; }

    for (const e of s.enemies) {
      if (!e.alive) continue;
      enemyAI(s, e, dt);
      for (const k in e.cooldowns) e.cooldowns[k] = Math.max(0, e.cooldowns[k] - dt);
    }

    for (const pr of s.projectiles) {
      pr.life -= dt;
      if (pr.homing && pr.target && pr.target.alive) {
        const want = V3.norm(V3.sub(pr.target.pos, pr.pos));
        const cur = V3.norm(pr.vel);
        const mix = V3.norm({
          x: cur.x + (want.x - cur.x) * Math.min(1, pr.homing * dt),
          y: cur.y + (want.y - cur.y) * Math.min(1, pr.homing * dt),
          z: cur.z + (want.z - cur.z) * Math.min(1, pr.homing * dt),
        });
        pr.vel = V3.scale(mix, V3.len(pr.vel));
      }
      pr.pos = V3.add(pr.pos, V3.scale(pr.vel, dt));
      const targets = pr.owner === "player"
        ? s.enemies.filter(e => e.alive)
        : [s.player].filter(x => x.alive);
      for (const t of targets) {
        if (V3.dist(pr.pos, t.pos) < t.hitR + 1.5) {
          pr.life = 0;
          if (pr.owner === "player") { s.stats.hits++; s.score += DATA.scoring.hit; }
          damage(s, t, pr.dmg);
          if (pr.splash) {
            for (const o of targets) if (o !== t && V3.dist(pr.pos, o.pos) < pr.splash) damage(s, o, pr.dmg * 0.5);
            explode(s, pr.pos, 1);
          }
          break;
        }
      }
    }
    s.projectiles = s.projectiles.filter(pr => pr.life > 0);
    s.enemies = s.enemies.filter(e => e.alive);

    // wave/sector flow
    if (aliveEnemies(s).length === 0 && s.screen === "play" && s.warp <= 0) {
      const sec = DATA.sectors[s.sectorIdx];
      s.score += DATA.scoring.sectorClear;
      if (s.waveIdx < sec.waves.length - 1) {
        s.waveIdx++;
        s.warp = 1.2;
        s.msg = "Hyperspace jump";
      } else if (s.sectorIdx < DATA.sectors.length - 1) {
        s.sectorIdx++;
        s.waveIdx = 0;
        s.warp = 1.8;
        s.msg = "Hyperspace jump — " + DATA.sectors[s.sectorIdx].name;
      } else {
        s.score += DATA.scoring.campaignBonus;
        s.screen = "victory";
        s.msg = "All sectors cleared — hyperlane wingmates";
      }
    }
  }

  function useDevice(s, idx) {
    const id = s.devices[idx];
    const p = s.player;
    if (!id || !p || !p.alive || s.screen !== "play") return;
    const d = DATA.devices[id];
    if (id === "repair") p.repairOn = !p.repairOn;
    else if (id === "shieldcell") { p.shield = Math.min(p.shieldMax, p.shield + d.shield); s.msg = "Shield cell deployed"; }
    else if (id === "overdrive") { p.boostT = d.dur; s.msg = "Overdrive engaged"; }
    else if (id === "decoy") { p.decoyT = d.decoy; s.msg = "Decoy deployed"; }
  }

  GF.SIM = { newGame, launch, step, useDevice, cycleTarget, aliveEnemies, fighterById };
  if (typeof module !== "undefined" && module.exports) module.exports = GF.SIM;
})();
