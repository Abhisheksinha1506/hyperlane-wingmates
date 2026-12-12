/* Hyperlane Wingmates — canvas renderer: select/loadout menus, 3D dogfight, HUD. */
(function () {
  const GF = (window.GF = window.GF || {});
  const DATA = GF.DATA, SIM = GF.SIM;
  const V3 = {
    sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }),
    dot: (a, b) => a.x * b.x + a.y * b.y + a.z * b.z,
    len: (a) => Math.hypot(a.x, a.y, a.z),
  };
  const W = 960, H = 540, FOCAL = 520;
  function forward(yaw, pitch) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return { x: sy * cp, y: sp, z: -cy * cp };
  }
  function project(cam, pos) {
    const f = forward(cam.yaw, cam.pitch);
    const r = { x: -f.z, y: 0, z: f.x };
    const u = { x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x };
    const d = V3.sub(pos, cam.pos);
    const z = V3.dot(d, f);
    if (z < 1) return null;
    return { x: W / 2 + (V3.dot(d, r) / z) * FOCAL, y: H / 2 - (V3.dot(d, u) / z) * FOCAL, z,
             sx: V3.dot(d, r), sy: V3.dot(d, u) };
  }

  function drawShip(ctx, p, ship, isPlayer) {
    const size = ship.hitR > 9 ? 26 : ship.hitR > 6 ? 13 : 10;
    const sc = FOCAL / Math.max(30, p.z);
    const s = Math.max(3, size * sc * 0.09);
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.rotate(isPlayer ? ship.roll * 0.4 : Math.atan2(p.sx, -p.sy) * 0.15);
    const col = ship.faction === "player" ? "#7fd4ff" : ship.kind === "ace" ? "#ffd24d" : "#ff5a4d";
    ctx.strokeStyle = col; ctx.fillStyle = col + "33"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ship.hitR > 9) { // gunship/ace: chunky
      ctx.moveTo(0, -s * 1.8); ctx.lineTo(s * 0.7, s * 0.3); ctx.lineTo(s, s * 1.3);
      ctx.lineTo(s * 0.3, s * 1.0); ctx.lineTo(-s * 0.3, s * 1.0); ctx.lineTo(-s, s * 1.3);
      ctx.lineTo(-s * 0.7, s * 0.3); ctx.closePath();
    } else {
      ctx.moveTo(0, -s * 1.7); ctx.lineTo(s * 0.55, s * 0.7); ctx.lineTo(0, s * 0.35);
      ctx.lineTo(-s * 0.55, s * 0.7); ctx.closePath();
    }
    ctx.fill(); ctx.stroke(); ctx.restore();
    if (ship.speed > 15) {
      ctx.fillStyle = ship.afterburn ? "#66e0ff" : "#ff9040";
      ctx.beginPath(); ctx.arc(p.x, p.y + s * 1.2, 2 + Math.random() * 2, 0, 7); ctx.fill();
    }
  }
  function bar(ctx, x, y, w, h, frac, color, label) {
    ctx.fillStyle = "#000a"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
    ctx.strokeStyle = "#ffffff55"; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#fff"; ctx.font = "10px monospace"; ctx.fillText(label, x + 3, y + h - 2);
  }

  function render(s, ctx) {
    ctx.fillStyle = "#030612"; ctx.fillRect(0, 0, W, H);
    if (["select", "loadout"].includes(s.screen)) { drawSetup(s, ctx); return; }
    const cam = s.player;
    // starfield (fixed for menu-like warp or world for play)
    if (s.stars) drawStars(s, ctx, cam);
    else {
      // generate lazily
      s.stars = [];
      let seed = 42;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 380; i++) s.stars.push({ x: (rnd() - 0.5) * 2000, y: (rnd() - 0.5) * 1200, z: -(rnd() * 1800 + 100), s: rnd() < 0.85 ? 1 : 2, c: ["#fff", "#cfe4ff", "#ffd9a8", "#ffb0c8"][i % 4] });
      drawStars(s, ctx, cam);
    }
    if (s.screen === "play" || s.screen === "dead" || s.screen === "victory") {
      const shake = s.shake * 6, ox = (Math.random() - 0.5) * shake, oy = (Math.random() - 0.5) * shake;
      // warp streaks
      if (s.warp > 0) {
        ctx.strokeStyle = "#7fd4ff"; ctx.globalAlpha = Math.min(1, s.warp);
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2, r = 60 + (1.6 - s.warp) * 900;
          ctx.beginPath();
          ctx.moveTo(W / 2 + Math.cos(a) * r * 0.4, H / 2 + Math.sin(a) * r * 0.25);
          ctx.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * 0.6);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      for (const pr of s.projectiles) {
        const p = project(cam, pr.pos);
        if (!p) continue;
        ctx.strokeStyle = pr.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x + ox, p.y + oy); ctx.lineTo(p.x + ox, p.y + oy - 9); ctx.stroke();
      }
      const list = s.enemies.filter(e => e.alive).map(e => ({ e, p: project(cam, e.pos) })).filter(x => x.p).sort((a, b) => b.p.z - a.p.z);
      for (const { e, p } of list) drawShip(ctx, p, e, false);
      for (const pt of s.particles) {
        const p = project(cam, pt.pos);
        if (!p) continue;
        ctx.globalAlpha = 1 - pt.t / pt.life; ctx.fillStyle = pt.color;
        ctx.fillRect(p.x + ox - pt.size / 2, p.y + oy - pt.size / 2, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
      drawShipFrame(ctx, s);
      drawHUD(s, ctx);
      drawOverlay(s, ctx);
    }
  }
  function drawStars(s, ctx, cam) {
    for (const st of s.stars) {
      const p = project(cam, st);
      if (!p) continue;
      ctx.globalAlpha = Math.min(1, 200 / p.z) * (0.6 + 0.4 * Math.sin(s.time * 2 + st.x));
      ctx.fillStyle = st.c; ctx.fillRect(p.x, p.y, st.s, st.s);
    }
    ctx.globalAlpha = 1;
  }
  function drawShipFrame(ctx, s) {
    ctx.strokeStyle = "#7fd4ff88"; ctx.lineWidth = 2;
    const cx = W / 2, cy = H / 2;
    ctx.beginPath(); ctx.moveTo(cx - 14, cy + 26); ctx.lineTo(cx, cy + 12); ctx.lineTo(cx + 14, cy + 26); ctx.stroke();
    ctx.save(); ctx.translate(cx, cy + 34); ctx.rotate(-s.player.roll * 0.5);
    ctx.strokeStyle = "#7fd4ff"; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = "#ffffff88"; ctx.strokeRect(cx - 10, cy - 10, 20, 20);
  }
  function drawHUD(s, ctx) {
    const p = s.player, sec = DATA.sectors[s.sectorIdx];
    const bx = 16;
    bar(ctx, bx, H - 130, 170, 12, p.hull / p.hullMax, "#ff5040", `HULL ${Math.ceil(p.hull)}`);
    bar(ctx, bx, H - 114, 170, 12, p.armor / p.armorMax, "#ffb040", `ARMOR ${Math.ceil(p.armor)}`);
    bar(ctx, bx, H - 98, 170, 12, p.shield / p.shieldMax, "#40c0ff", `SHLD ${Math.ceil(p.shield)}`);
    bar(ctx, bx, H - 80, 170, 10, p.throttle / 100, p.afterburn || (p.boostT > 0) ? "#66e0ff" : "#40ff90", `THR ${Math.round(p.throttle)}`);
    // devices
    let dy = H - 60;
    ctx.font = "10px monospace";
    for (const d of s.devices) {
      const on = d === "repair" ? p.repairOn : d === "overdrive" ? p.boostT > 0 : d === "decoy" ? p.decoyT > 0 : false;
      ctx.fillStyle = on ? "#ffe9a0" : "#567";
      ctx.fillText(`[${s.devices.indexOf(d) + 1}] ${DATA.devices[d].name}${on ? " ON" : ""}`, bx, dy);
      dy += 14;
    }
    // weapons right
    const wx = W - 200;
    ctx.fillStyle = "#fff"; ctx.font = "12px monospace";
    p.weapons.forEach((w, i) => {
      const wd = DATA.weapons[w];
      const ammo = wd.ammo !== undefined ? ` (${p.ammo[w] !== undefined ? p.ammo[w] : "∞"})` : "";
      ctx.fillStyle = i === (p.wpnIdx % p.weapons.length) ? "#ffe9a0" : "#9cf";
      ctx.fillText(`${i === 0 ? "A" : i === 1 ? "B" : "C"}: ${wd.name}${ammo}`, wx, 40 + i * 16);
    });
    if (s.target && s.target.alive) {
      const tp = project(cam, s.target.pos);
      ctx.fillStyle = "#ffd040"; ctx.fillText(`TGT ${s.target.name}`, wx, 40 + p.weapons.length * 16 + 8);
      if (tp) {
        ctx.strokeStyle = "#ffd040"; ctx.strokeRect(tp.x - 13, tp.y - 9, 26, 18);
        ctx.fillText(`${Math.round(V3.len(V3.sub(p.pos, s.target.pos)))}m`, tp.x - 13, tp.y - 13);
      }
    }
    ctx.fillStyle = "#fff"; ctx.font = "bold 14px monospace"; ctx.textAlign = "center";
    ctx.fillText(`SCORE ${s.score}`, W / 2, 24);
    ctx.font = "11px monospace"; ctx.fillStyle = "#9cf";
    ctx.fillText(`${sec.name} — wave ${s.waveIdx + 1}/${sec.waves.length} — hostiles ${SIM.aliveEnemies(s).length}`, W / 2, 42);
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff"; ctx.font = "bold 22px monospace"; ctx.textAlign = "right";
    ctx.fillText(`${Math.round(p.speed * 3.6)}`, W - 20, H - 30);
    ctx.font = "10px monospace"; ctx.fillStyle = "#9cf"; ctx.fillText("km/h", W - 20, H - 16);
    ctx.textAlign = "left";
    if (s.msg) { ctx.fillStyle = "#ffe9a0"; ctx.font = "12px monospace"; ctx.textAlign = "center"; ctx.fillText(s.msg, W / 2, H - 14); ctx.textAlign = "left"; }
  }
  function drawOverlay(s, ctx) {
    if (!["dead", "victory"].includes(s.screen)) return;
    ctx.fillStyle = "#000000aa"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = s.screen === "dead" ? "#ff5040" : "#7fd4ff";
    ctx.font = "bold 32px monospace"; ctx.textAlign = "center";
    ctx.fillText(s.screen === "dead" ? "FIGHTER LOST" : "HYPERLANE WINGMATES", W / 2, H / 2 - 40);
    ctx.fillStyle = "#fff"; ctx.font = "15px monospace";
    ctx.fillText(s.msg, W / 2, H / 2);
    ctx.font = "13px monospace"; ctx.fillStyle = "#9cf";
    ctx.fillText(`Score ${s.score} — Kills ${s.kills} — Acc ${s.stats.shots ? Math.round(100 * s.stats.hits / s.stats.shots) : 0}%`, W / 2, H / 2 + 28);
    ctx.fillStyle = "#ffe9a0";
    ctx.fillText(s.screen === "dead" ? "ENTER — retry   ESC — hangar" : "ENTER — hangar   ESC — hangar", W / 2, H / 2 + 60);
    ctx.textAlign = "left";
  }
  function drawSetup(s, ctx) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#b46bff"; ctx.font = "bold 34px monospace";
    ctx.fillText("HYPERLANE WINGMATES", W / 2, 70);
    ctx.fillStyle = "#9cf"; ctx.font = "12px monospace";
    ctx.fillText("Pick your fighter. Hold the lane.", W / 2, 94);
    if (s.screen === "select") {
      // fighter grid
      const perRow = 5, cw = 176, ch = 74, x0 = (W - perRow * cw) / 2, y0 = 130;
      DATA.fighters.forEach((f, i) => {
        const cx = x0 + (i % perRow) * cw, cy = y0 + Math.floor(i / perRow) * ch;
        const sel = f.id === s.fighterId;
        const nat = DATA.nations.find(n => n.id === f.nation);
        ctx.fillStyle = sel ? "#2a3a5a" : "#0a1220";
        ctx.strokeStyle = sel ? "#ffe9a0" : "#234";
        ctx.fillRect(cx, cy, cw - 8, ch - 8); ctx.strokeRect(cx, cy, cw - 8, ch - 8);
        ctx.fillStyle = nat ? nat.color : "#fff"; ctx.font = "bold 12px monospace";
        ctx.fillText(f.name, cx + (cw - 8) / 2, cy + 20);
        ctx.fillStyle = "#89a"; ctx.font = "10px monospace";
        ctx.fillText(`${f.role} · HP${f.hull} SP${f.shield} · ${f.hardpoints}hp`, cx + (cw - 8) / 2, cy + 40);
        ctx.fillText(`SPD${f.speed} TURN${f.turn}`, cx + (cw - 8) / 2, cy + 56);
      });
      ctx.fillStyle = "#ffe9a0"; ctx.font = "14px monospace";
      ctx.fillText("Click a fighter — ENTER to continue", W / 2, H - 30);
    } else if (s.screen === "loadout") {
      const f = SIM.fighterById(s.fighterId);
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px monospace";
      ctx.fillText(`${f.name} — weapons loadout (${f.hardpoints} hardpoints)`, W / 2, 130);
      const wids = Object.keys(DATA.weapons);
      const x0 = 90, cw = 180, ch = 60;
      wids.forEach((wid, i) => {
        const cx = x0 + (i % 4) * (cw + 14), cy = 160 + Math.floor(i / 4) * (ch + 10);
        const inLoad = s.loadout.includes(wid);
        const w = DATA.weapons[wid];
        ctx.fillStyle = inLoad ? "#2a4a2a" : "#0a1220";
        ctx.strokeStyle = inLoad ? "#40ff90" : "#234";
        ctx.fillRect(cx, cy, cw, ch); ctx.strokeRect(cx, cy, cw, ch);
        ctx.fillStyle = inLoad ? "#40ff90" : "#9cf"; ctx.font = "bold 12px monospace";
        ctx.fillText(w.name, cx + cw / 2, cy + 22);
        ctx.fillStyle = "#678"; ctx.font = "10px monospace";
        ctx.fillText(`DMG${w.dmg} ROF${w.rof}/s RNG${w.range}`, cx + cw / 2, cy + 40);
        if (w.ammo !== undefined) ctx.fillText(`ammo ${w.ammo}`, cx + cw / 2, cy + 52);
      });
      // devices row
      ctx.fillStyle = "#fff"; ctx.font = "bold 14px monospace";
      ctx.fillText("Devices (click to toggle, max 2)", W / 2, 160 + Math.ceil(wids.length / 4) * (ch + 10) + 16);
      const dids = Object.keys(DATA.devices);
      const dy = 160 + Math.ceil(wids.length / 4) * (ch + 10) + 34;
      dids.forEach((did, i) => {
        const cx = x0 + i * 190;
        const inLoad = s.devices.includes(did);
        const d = DATA.devices[did];
        ctx.fillStyle = inLoad ? "#4a2a4a" : "#0a1220";
        ctx.strokeStyle = inLoad ? "#c07fff" : "#234";
        ctx.fillRect(cx, dy, 180, 44); ctx.strokeRect(cx, dy, 180, 44);
        ctx.fillStyle = inLoad ? "#e0b0ff" : "#9cf"; ctx.font = "bold 11px monospace";
        ctx.fillText(d.name, cx + 90, dy + 18);
        ctx.fillStyle = "#678"; ctx.font = "9px monospace";
        ctx.fillText(d.desc, cx + 90, dy + 34);
      });
      ctx.fillStyle = "#ffe9a0"; ctx.font = "14px monospace";
      ctx.fillText(`Loadout: ${s.loadout.join(", ") || "(empty)"} + devices [${s.devices.join(", ")}] — ENTER to launch`, W / 2, H - 24);
    }
    ctx.textAlign = "left";
  }

  GF.RENDER = { render, W, H };
  if (typeof module !== "undefined" && module.exports) module.exports = GF.RENDER;
})();
