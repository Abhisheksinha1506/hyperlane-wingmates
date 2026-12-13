/* Hyperlane Wingmates — canvas renderer: select/loadout menus, 3D dogfight, HUD.
   Upgraded pass: layered starfield with nebula, glowing tracers, faction
   ship sprites with engine trails, cockpit HUD, styled menus. */
(function () {
  const GF = (window.GF = window.GF || {});
  const DATA = GF.DATA, SIM = GF.SIM;
  const FX = (window.FX = window.FX || {});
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

  // ---------- starfield ----------
  function makeStars(s) {
    s.stars = [];
    let seed = 42;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 480; i++) {
      const layer = i % 3; // 0 far, 1 mid, 2 near
      s.stars.push({
        x: (rnd() - 0.5) * (1400 + layer * 900),
        y: (rnd() - 0.5) * (900 + layer * 500),
        z: -(rnd() * (1400 + layer * 900) + 80),
        s: layer === 2 ? (rnd() < 0.3 ? 2.4 : 1.6) : layer === 1 ? 1.2 : 0.9,
        c: ["#8fa8d8", "#cfe4ff", "#ffd9a8", "#ffb0c8", "#ffffff"][Math.floor(rnd() * 5)],
        tw: rnd() * Math.PI * 2,
      });
    }
    // nebula blobs (screen-space, drawn behind stars)
    s.nebulae = [];
    for (let i = 0; i < 5; i++) {
      s.nebulae.push({ x: rnd() * W, y: rnd() * H, r: 140 + rnd() * 220,
        c: ["rgba(90,60,180,0.10)", "rgba(40,120,160,0.10)", "rgba(160,60,120,0.08)", "rgba(60,140,90,0.08)"][i % 4] });
    }
  }
  function drawStars(s, ctx, cam) {
    // nebula
    for (const n of s.nebulae) {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (const st of s.stars) {
      const p = project(cam, st);
      if (!p) continue;
      const tw = 0.65 + 0.35 * Math.sin(s.time * 2.4 + st.tw);
      ctx.globalAlpha = Math.min(1, 200 / p.z) * tw;
      ctx.fillStyle = st.c;
      ctx.fillRect(p.x, p.y, st.s, st.s);
      // cross sparkle on brightest near stars
      if (st.s >= 1.6 && p.z < 300) {
        ctx.globalAlpha *= 0.5;
        ctx.fillRect(p.x - st.s, p.y + st.s / 2 - 0.5, st.s * 3, 1);
        ctx.fillRect(p.x + st.s / 2 - 0.5, p.y - st.s, 1, st.s * 3);
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- ships ----------
  function drawShip(ctx, p, ship, isPlayer, time) {
    const big = ship.hitR > 9, mid = ship.hitR > 6;
    const base = big ? 30 : mid ? 15 : 11;
    const sc = FOCAL / Math.max(30, p.z);
    const s = Math.max(3, base * sc * 0.09);
    ctx.save(); ctx.translate(p.x, p.y);
    const rollA = (isPlayer ? ship.roll : Math.atan2(p.sx, -p.sy)) * 0.4;
    ctx.rotate(rollA);
    const col = ship.faction === "player" ? "#7fd4ff" : ship.kind === "ace" ? "#ffd24d" : "#ff5a4d";
    // engine glow
    const eng = (0.6 + 0.4 * Math.sin(time * 20 + ship.id * 3)) * (ship.speed > 15 ? 1 : 0.3);
    ctx.fillStyle = ship.afterburn ? `rgba(102,224,255,${0.8 * eng})` : `rgba(255,144,64,${0.7 * eng})`;
    ctx.beginPath(); ctx.arc(0, s * (big ? 1.5 : 1.25), (big ? 3.5 : 2.2) * eng + 1, 0, 7); ctx.fill();
    // hull silhouette
    ctx.fillStyle = col + "33";
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, s * 0.12);
    ctx.beginPath();
    if (big) { // gunship: broad armored hull
      ctx.moveTo(0, -s * 1.8); ctx.lineTo(s * 0.75, s * 0.35); ctx.lineTo(s * 1.05, s * 1.35);
      ctx.lineTo(s * 0.32, s * 1.05); ctx.lineTo(-s * 0.32, s * 1.05); ctx.lineTo(-s * 1.05, s * 1.35);
      ctx.lineTo(-s * 0.75, s * 0.35); ctx.closePath();
      // wing cannons
      ctx.moveTo(-s * 0.9, s * 0.8); ctx.lineTo(-s * 1.25, s * 1.5);
      ctx.moveTo(s * 0.9, s * 0.8); ctx.lineTo(s * 1.25, s * 1.5);
    } else { // fighter: swept delta
      ctx.moveTo(0, -s * 1.75); ctx.lineTo(s * 0.6, s * 0.75); ctx.lineTo(0, s * 0.35);
      ctx.lineTo(-s * 0.6, s * 0.75); ctx.closePath();
      if (mid) { ctx.moveTo(-s * 0.5, s * 0.5); ctx.lineTo(-s * 0.85, s * 1.1); ctx.moveTo(s * 0.5, s * 0.5); ctx.lineTo(s * 0.85, s * 1.1); }
    }
    ctx.fill(); ctx.stroke();
    // cockpit dot
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -s * 0.55, Math.max(1.2, s * 0.1), 0, 7); ctx.fill();
    // damage smoke when hull low
    const hullFrac = ship.hull / (ship.hullMax || ship.hull || 1);
    if (hullFrac < 0.35 && ship.alive !== false) {
      ctx.fillStyle = "rgba(60,60,60,0.55)";
      for (let i = 0; i < 3; i++) {
        const ph = (time * 1.5 + i * 0.33 + ship.id * 0.1) % 1;
        ctx.globalAlpha = (1 - ph) * 0.5;
        ctx.beginPath();
        ctx.arc(Math.sin(time * 3 + i) * s * 0.4, -s * 1.2 - ph * s * 2, (1.5 + ph * 3) * s * 0.14 + 0.8, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function bar(ctx, x, y, w, h, frac, color, label, rightLabel) {
    // panel
    ctx.fillStyle = "rgba(6,10,20,0.72)"; ctx.fillRect(x - 4, y - 3, w + 8, h + 9);
    ctx.strokeStyle = "rgba(127,212,255,0.25)"; ctx.lineWidth = 1;
    ctx.strokeRect(x - 4.5, y - 3.5, w + 9, h + 10);
    // track + fill with gradient
    ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(x, y, w, h);
    const f = Math.max(0, Math.min(1, frac));
    if (f > 0) {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, color); g.addColorStop(1, shade(color, 40));
      ctx.fillStyle = g; ctx.fillRect(x, y, w * f, h);
      ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(x, y, w * f, h / 2);
    }
    ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace";
    ctx.fillText(label, x + 4, y + h - 1.5);
    if (rightLabel) { ctx.textAlign = "right"; ctx.fillText(rightLabel, x + w - 3, y + h - 1.5); ctx.textAlign = "left"; }
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, (n >> 16) + amt), g = Math.min(255, ((n >> 8) & 255) + amt), b = Math.min(255, (n & 255) + amt);
    return `rgb(${r},${g},${b})`;
  }

  function render(s, ctx) {
    ctx.fillStyle = "#030612"; ctx.fillRect(0, 0, W, H);
    if (["select", "loadout"].includes(s.screen)) { drawSetup(s, ctx); return; }
    const cam = s.player;
    if (!s.stars) makeStars(s);
    drawStars(s, ctx, cam);
    if (s.screen === "play" || s.screen === "dead" || s.screen === "victory") {
      const shake = s.shake * 6, ox = (Math.random() - 0.5) * shake, oy = (Math.random() - 0.5) * shake;
      // warp streaks — radial burst
      if (s.warp > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "#7fd4ff"; ctx.globalAlpha = Math.min(1, s.warp) * 0.8;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 80; i++) {
          const a = (i / 80) * Math.PI * 2 + s.time;
          const r0 = 60 + (1.6 - s.warp) * 400, r1 = r0 + 200 + s.warp * 500;
          ctx.beginPath();
          ctx.moveTo(W / 2 + Math.cos(a) * r0 * 0.55, H / 2 + Math.sin(a) * r0 * 0.38);
          ctx.lineTo(W / 2 + Math.cos(a) * r1 * 0.55, H / 2 + Math.sin(a) * r1 * 0.38);
          ctx.stroke();
        }
        ctx.restore();
      }
      // projectiles — glowing tracers
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const pr of s.projectiles) {
        const p = project(cam, pr.pos);
        if (!p) continue;
        const tx = p.x + ox, ty = p.y + oy;
        ctx.strokeStyle = pr.color; ctx.lineWidth = 3;
        ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 22); ctx.stroke();
        ctx.globalAlpha = 0.9; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 9); ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(tx, ty, 1.8, 0, 7); ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha = 1;
      // enemies far→near
      const list = s.enemies.filter(e => e.alive).map(e => ({ e, p: project(cam, e.pos) })).filter(x => x.p).sort((a, b) => b.p.z - a.p.z);
      for (const { e, p } of list) drawShip(ctx, p, e, false, s.time);
      // particles — additive sparks
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        const p = project(cam, pt.pos);
        if (!p) continue;
        const a = 1 - pt.t / pt.life;
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, pt.size * (0.5 + a), 0, 7); ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha = 1;
      drawShipFrame(ctx, s);
      drawHUD(s, ctx);
      drawOverlay(s, ctx);
    }
  }

  function drawShipFrame(ctx, s) {
    const cx = W / 2, cy = H / 2;
    // wingtip markers
    ctx.strokeStyle = "rgba(127,212,255,0.5)"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 34); ctx.lineTo(cx - 14, cy + 18); ctx.lineTo(cx, cy + 26);
    ctx.lineTo(cx + 14, cy + 18); ctx.lineTo(cx + 26, cy + 34);
    ctx.stroke();
    // roll bar
    ctx.save(); ctx.translate(cx, cy + 38); ctx.rotate(-s.player.roll * 0.5);
    ctx.strokeStyle = "#7fd4ff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke();
    ctx.fillStyle = "#7fd4ff";
    ctx.beginPath(); ctx.arc(0, 0, 2, 0, 7); ctx.fill();
    ctx.restore();
    // reticle
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1;
    ctx.strokeRect(cx - 8, cy - 8, 16, 16);
    ctx.beginPath(); ctx.moveTo(cx - 12, cy); ctx.lineTo(cx - 8, cy); ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 12, cy);
    ctx.moveTo(cx, cy - 12); ctx.lineTo(cx, cy - 8); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy + 12); ctx.stroke();
  }

  function drawHUD(s, ctx) {
    const p = s.player, sec = DATA.sectors[s.sectorIdx];
    const bx = 16;
    // left status cluster
    bar(ctx, bx, H - 128, 190, 12, p.hull / p.hullMax, "#ff5040", `HULL ${Math.ceil(p.hull)}`, `${Math.round(100 * p.hull / p.hullMax)}%`);
    bar(ctx, bx, H - 112, 190, 12, p.armor / p.armorMax, "#ffb040", `ARMOR ${Math.ceil(p.armor)}`);
    bar(ctx, bx, H - 96, 190, 12, p.shield / p.shieldMax, "#40c0ff", `SHLD ${Math.ceil(p.shield)}`);
    bar(ctx, bx, H - 80, 190, 10, p.throttle / 100, p.afterburn || (p.boostT > 0) ? "#66e0ff" : "#40ff90", `THR ${Math.round(p.throttle)}`);
    // devices
    let dy = H - 60;
    ctx.font = "10px monospace";
    for (const d of s.devices) {
      const on = d === "repair" ? p.repairOn : d === "overdrive" ? p.boostT > 0 : d === "decoy" ? p.decoyT > 0 : false;
      ctx.fillStyle = on ? "#ffe9a0" : "#567";
      ctx.fillText(`[${s.devices.indexOf(d) + 1}] ${DATA.devices[d].name}${on ? " ON" : ""}`, bx, dy);
      dy += 14;
    }
    // weapons right panel
    const wx = W - 210;
    ctx.fillStyle = "rgba(6,10,20,0.6)"; ctx.fillRect(wx - 10, 26, 200, p.weapons.length * 16 + 34);
    ctx.strokeStyle = "rgba(127,212,255,0.2)"; ctx.strokeRect(wx - 10.5, 25.5, 201, p.weapons.length * 16 + 35);
    ctx.fillStyle = "#fff"; ctx.font = "bold 11px monospace";
    ctx.fillText("WEAPONS", wx, 40);
    p.weapons.forEach((w, i) => {
      const wd = DATA.weapons[w];
      const ammo = wd.ammo !== undefined ? `  ammo ${p.ammo[w] !== undefined ? p.ammo[w] : "∞"}` : "";
      ctx.fillStyle = i === (p.wpnIdx % p.weapons.length) ? "#ffe9a0" : "#9cf";
      ctx.fillText(`${i === 0 ? "A" : i === 1 ? "B" : "C"} ${wd.name}${ammo}`, wx, 56 + i * 16);
    });
    if (s.target && s.target.alive) {
      const tp = project(cam, s.target.pos);
      ctx.fillStyle = "#ffd040"; ctx.font = "bold 12px monospace";
      ctx.fillText(`TGT ▸ ${s.target.name}`, wx, 56 + p.weapons.length * 16 + 10);
      if (tp) {
        const pulse = 1 + Math.sin(s.time * 6) * 0.08;
        ctx.strokeStyle = "#ffd040"; ctx.lineWidth = 1.5;
        ctx.strokeRect(tp.x - 13 * pulse, tp.y - 9 * pulse, 26 * pulse, 18 * pulse);
        ctx.fillStyle = "#ffd040"; ctx.font = "10px monospace";
        ctx.fillText(`${Math.round(V3.len(V3.sub(p.pos, s.target.pos)))}m`, tp.x - 13, tp.y - 14);
      }
    }
    // top center banner
    ctx.fillStyle = "#fff"; ctx.font = "bold 15px monospace"; ctx.textAlign = "center";
    ctx.fillText(`SCORE ${s.score}`, W / 2, 26);
    ctx.font = "11px monospace"; ctx.fillStyle = "#9cf";
    ctx.fillText(`${sec.name} — wave ${s.waveIdx + 1}/${sec.waves.length} — hostiles ${SIM.aliveEnemies(s).length}`, W / 2, 44);
    ctx.textAlign = "left";
    // speed bottom-right with arc
    ctx.fillStyle = "rgba(6,10,20,0.6)"; ctx.fillRect(W - 110, H - 78, 100, 64);
    ctx.strokeStyle = "rgba(127,212,255,0.2)"; ctx.strokeRect(W - 110.5, H - 78.5, 101, 65);
    ctx.fillStyle = "#fff"; ctx.font = "bold 22px monospace"; ctx.textAlign = "right";
    ctx.fillText(`${Math.round(p.speed * 3.6)}`, W - 20, H - 40);
    ctx.font = "10px monospace"; ctx.fillStyle = "#9cf"; ctx.fillText("km/h", W - 20, H - 24);
    ctx.textAlign = "left";
    if (s.msg) {
      ctx.fillStyle = "#ffe9a0"; ctx.font = "bold 13px monospace"; ctx.textAlign = "center";
      ctx.fillText(s.msg, W / 2, H - 16); ctx.textAlign = "left";
    }
  }

  function drawOverlay(s, ctx) {
    if (!["dead", "victory"].includes(s.screen)) return;
    ctx.fillStyle = "rgba(0,0,0,0.72)"; ctx.fillRect(0, 0, W, H);
    const win = s.screen === "victory";
    const col = win ? "#7fd4ff" : "#ff5040";
    FX && FX.glow && FX.glow(ctx, W / 2, H / 2 - 40, 140, win ? "#7fd4ff" : "#ff5040", 0.3);
    ctx.fillStyle = col; ctx.font = "bold 34px monospace"; ctx.textAlign = "center";
    ctx.fillText(win ? "HYPERLANE SECURED" : "FIGHTER LOST", W / 2, H / 2 - 40);
    ctx.fillStyle = "#fff"; ctx.font = "15px monospace";
    ctx.fillText(s.msg, W / 2, H / 2 + 2);
    ctx.font = "13px monospace"; ctx.fillStyle = "#9cf";
    ctx.fillText(`Score ${s.score} — Kills ${s.kills} — Acc ${s.stats.shots ? Math.round(100 * s.stats.hits / s.stats.shots) : 0}%`, W / 2, H / 2 + 30);
    ctx.fillStyle = "#ffe9a0";
    ctx.fillText(win ? "ENTER — hangar   ESC — hangar" : "ENTER — retry   ESC — hangar", W / 2, H / 2 + 62);
    ctx.textAlign = "left";
  }

  function drawSetup(s, ctx) {
    // deep space backdrop
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#050a1a"); g.addColorStop(0.6, "#0a1428"); g.addColorStop(1, "#030612");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // starfield
    for (let i = 0; i < 160; i++) {
      const sx = (i * 137) % W, sy = (i * 89) % H;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(s.time * 2 + i));
      ctx.globalAlpha = tw * 0.7; ctx.fillStyle = i % 5 === 0 ? "#ffd9a8" : "#cfe4ff";
      ctx.fillRect(sx, sy, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    // nebula
    const ng = ctx.createRadialGradient(W / 2, 60, 0, W / 2, 60, 380);
    ng.addColorStop(0, "rgba(120,70,200,0.12)"); ng.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#b46bff"; ctx.font = "bold 36px monospace";
    ctx.fillText("HYPERLANE WINGMATES", W / 2, 66);
    ctx.fillStyle = "#7fd4ff"; ctx.font = "bold 13px monospace";
    ctx.fillText(DATA.tagline, W / 2, 88);
    ctx.fillStyle = "#9cf"; ctx.font = "12px monospace";
    if (s.screen === "select") {
      // fighter grid
      const perRow = 5, cw = 176, ch = 74, x0 = (W - perRow * cw) / 2, y0 = 130;
      DATA.fighters.forEach((f, i) => {
        const cx = x0 + (i % perRow) * cw, cy = y0 + Math.floor(i / perRow) * ch;
        const sel = f.id === s.fighterId;
        const nat = DATA.nations.find(n => n.id === f.nation);
        // card
        ctx.fillStyle = sel ? "rgba(42,58,90,0.9)" : "rgba(10,18,32,0.85)";
        ctx.fillRect(cx, cy, cw - 8, ch - 8);
        ctx.strokeStyle = sel ? "#ffe9a0" : nat ? nat.color + "88" : "#234";
        ctx.lineWidth = sel ? 2 : 1;
        ctx.strokeRect(cx, cy, cw - 8, ch - 8);
        // nation accent bar
        if (nat) { ctx.fillStyle = nat.color; ctx.fillRect(cx, cy, 4, ch - 8); }
        ctx.fillStyle = nat ? nat.color : "#fff"; ctx.font = "bold 12px monospace";
        ctx.fillText(f.name, cx + (cw - 8) / 2, cy + 20);
        ctx.fillStyle = "#89a"; ctx.font = "10px monospace";
        ctx.fillText(`${f.role} · HP${f.hull} SP${f.shield} · ${f.hardpoints}hp`, cx + (cw - 8) / 2, cy + 40);
        ctx.fillText(`SPD${f.speed} TURN${f.turn}`, cx + (cw - 8) / 2, cy + 56);
      });
      ctx.fillStyle = "#ffe9a0"; ctx.font = "bold 14px monospace";
      ctx.fillText("Click a fighter — ENTER to continue", W / 2, H - 30);
      ctx.fillStyle = "#678"; ctx.font = "11px monospace";
      ctx.fillText("WASD pitch/yaw · SHIFT afterburn · mouse-free dogfight", W / 2, H - 12);
    } else if (s.screen === "loadout") {
      const f = SIM.fighterById(s.fighterId);
      const nat = DATA.nations.find(n => n.id === f.nation);
      ctx.fillStyle = "#fff"; ctx.font = "bold 20px monospace";
      ctx.fillText(`${f.name}`, W / 2, 128);
      ctx.fillStyle = nat ? nat.color : "#9cf"; ctx.font = "12px monospace";
      ctx.fillText(`${f.role.toUpperCase()} · ${f.hardpoints} HARDPOINTS · ${f.desc || ""}`, W / 2, 148);
      const wids = Object.keys(DATA.weapons);
      const x0 = 90, cw = 180, ch = 60;
      wids.forEach((wid, i) => {
        const cx = x0 + (i % 4) * (cw + 14), cy = 168 + Math.floor(i / 4) * (ch + 10);
        const inLoad = s.loadout.includes(wid);
        const w = DATA.weapons[wid];
        ctx.fillStyle = inLoad ? "rgba(42,74,42,0.9)" : "rgba(10,18,32,0.85)";
        ctx.fillRect(cx, cy, cw, ch);
        ctx.strokeStyle = inLoad ? "#40ff90" : "#234";
        ctx.lineWidth = inLoad ? 2 : 1;
        ctx.strokeRect(cx, cy, cw, ch);
        ctx.fillStyle = inLoad ? "#40ff90" : "#9cf"; ctx.font = "bold 12px monospace";
        ctx.fillText(w.name, cx + cw / 2, cy + 22);
        ctx.fillStyle = "#678"; ctx.font = "10px monospace";
        ctx.fillText(`DMG${w.dmg} ROF${w.rof}/s RNG${w.range}`, cx + cw / 2, cy + 40);
        if (w.ammo !== undefined) ctx.fillText(`ammo ${w.ammo}`, cx + cw / 2, cy + 52);
      });
      // devices row
      ctx.fillStyle = "#fff"; ctx.font = "bold 15px monospace";
      ctx.fillText("Devices (click to toggle, max 2)", W / 2, 168 + Math.ceil(wids.length / 4) * (ch + 10) + 18);
      const dids = Object.keys(DATA.devices);
      const dy = 168 + Math.ceil(wids.length / 4) * (ch + 10) + 36;
      dids.forEach((did, i) => {
        const cx = x0 + i * 190;
        const inLoad = s.devices.includes(did);
        const d = DATA.devices[did];
        ctx.fillStyle = inLoad ? "rgba(74,42,74,0.9)" : "rgba(10,18,32,0.85)";
        ctx.fillRect(cx, dy, 180, 44);
        ctx.strokeStyle = inLoad ? "#c07fff" : "#234";
        ctx.lineWidth = inLoad ? 2 : 1;
        ctx.strokeRect(cx, dy, 180, 44);
        ctx.fillStyle = inLoad ? "#e0b0ff" : "#9cf"; ctx.font = "bold 11px monospace";
        ctx.fillText(d.name, cx + 90, dy + 18);
        ctx.fillStyle = "#678"; ctx.font = "9px monospace";
        ctx.fillText(d.desc, cx + 90, dy + 34);
      });
      ctx.fillStyle = "#ffe9a0"; ctx.font = "bold 14px monospace";
      ctx.fillText(`Loadout: ${s.loadout.join(", ") || "(empty)"} + devices [${s.devices.join(", ")}] — ENTER to launch`, W / 2, H - 24);
    }
    ctx.textAlign = "left";
  }

  GF.RENDER = { render, W, H };
  if (typeof module !== "undefined" && module.exports) module.exports = GF.RENDER;
})();
