'use strict';
/**
 * Cockpit-view helpers: a perspective camera, shaded solid models, a star dome,
 * speed dust, shots, explosions and target markers. Drawing only. Needs fx.js.
 * Model space: x right, y up, z towards the nose. World space matches the sims:
 * yaw 0 looks along -z.
 */
(function (root) {
  const LIGHT = norm([0.5, 0.75, 0.45]), FOCAL = 520, NEAR = 2, TARGET_COLOR = '#ffd23a';
  const cam = { p: [0, 0, 0], f: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0], x: 480, y: 270 };
  let booms = [];
  function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const vec = p => [p.x, p.y, p.z];
  function axes(yaw, pitch, roll) {
    const cp = Math.cos(pitch), f = [Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp], r = norm([-f[2], 0, f[0]]), u = cross(r, f), c = Math.cos(roll || 0), s = Math.sin(roll || 0);
    return { f, r: r.map((v, i) => v * c + u[i] * s), u: u.map((v, i) => v * c - r[i] * s) };
  }
  /** Places the camera. `x`,`y` is the screen point straight ahead. */
  function look(pos, yaw, pitch, x, y) { const a = axes(yaw, pitch, 0); cam.p = vec(pos); cam.f = a.f; cam.r = a.r; cam.u = a.u; cam.x = x; cam.y = y; }
  function rel(d) { const z = dot(d, cam.f); return z < NEAR * 0.01 ? null : { x: cam.x + dot(d, cam.r) / z * FOCAL, y: cam.y - dot(d, cam.u) / z * FOCAL, z }; }
  /** Screen point and depth of a world position, or null when it is behind the camera. */
  function at(p) { const q = rel([p.x - cam.p[0], p.y - cam.p[1], p.z - cam.p[2]]); return q && q.z > NEAR ? q : null; }
  /** Screen point of something infinitely far away in direction `d`. */
  const far = d => rel(norm(d));
  /** World position given in camera axes: right, up, forward. */
  const ahead = (r, u, f) => ({ x: cam.p[0] + cam.r[0] * r + cam.u[0] * u + cam.f[0] * f, y: cam.p[1] + cam.r[1] * r + cam.u[1] * u + cam.f[1] * f, z: cam.p[2] + cam.r[2] * r + cam.u[2] * u + cam.f[2] * f });

  // ---------- models: lists of { c: colour key, p: points } ----------
  /** Body made of rings: [z, half width, half height, y offset]. `n` sides. */
  function loft(c, rings, n) { n = n || 8; const R = rings.map(([z, w, h, y]) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * FX.TAU; return [Math.cos(a) * w, Math.sin(a) * h + (y || 0), z]; })), out = []; for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) out.push({ c: Array.isArray(c) ? c[k] : c, p: [R[k][i], R[k][(i + 1) % n], R[k + 1][(i + 1) % n], R[k + 1][i]] }); out.push({ c: Array.isArray(c) ? c[0] : c, p: R[0] }, { c: Array.isArray(c) ? c[c.length - 1] : c, p: R[R.length - 1] }); return out; }
  /** Flat slab. `pts` are [x, y, z] corners; `t` is half its thickness along `ax` (default up). */
  function slab(c, pts, t, ax) { const a = ax || [0, 1, 0], m = s => pts.map(p => [p[0] + a[0] * t * s, p[1] + a[1] * t * s, p[2] + a[2] * t * s]), U = m(1), D = m(-1), out = [{ c, p: U }, { c, p: D }]; for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; out.push({ c, p: [U[i], U[j], D[j], D[i]] }); } return out; }
  /** The same faces plus their left-right mirror image. */
  const both = faces => faces.concat(faces.map(q => ({ c: q.c, p: q.p.map(p => [-p[0], p[1], p[2]]) })));
  const shift = (faces, x, y, z) => faces.map(q => ({ c: q.c, p: q.p.map(p => [p[0] + x, p[1] + y, p[2] + z]) }));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  /**
   * Draws a model. `o`: pos, yaw, pitch, roll, scale, colors (key to #rrggbb), flash (0..1 white).
   * `lamps` on the model are [x, y, z, radius, colour] lights. Returns its screen point.
   */
  function model(ctx, m, o) {
    const a = axes(o.yaw || 0, o.pitch || 0, o.roll || 0), k = o.scale || 1, P = vec(o.pos), put = p => { const x = p[0] * k, y = p[1] * k, z = p[2] * k; return [P[0] + a.r[0] * x + a.u[0] * y + a.f[0] * z - cam.p[0], P[1] + a.r[1] * x + a.u[1] * y + a.f[1] * z - cam.p[1], P[2] + a.r[2] * x + a.u[2] * y + a.f[2] * z - cam.p[2]]; };
    const c = at(o.pos); if (!c) return null; const list = [];
    for (const q of m.faces) { const w = q.p.map(put); let z = 0, ok = true; const s = []; for (const d of w) { const r = rel(d); if (!r || r.z < NEAR) { ok = false; break; } z += r.z; s.push(r.x, r.y); } if (!ok) continue; let n = cross([w[1][0] - w[0][0], w[1][1] - w[0][1], w[1][2] - w[0][2]], [w[2][0] - w[0][0], w[2][1] - w[0][1], w[2][2] - w[0][2]]); n = norm(n); if (dot(n, w[0]) > 0) n = n.map(v => -v); list.push({ z: z / w.length, s, l: 0.42 + 0.58 * Math.max(0, dot(n, LIGHT)) + 0.16 * Math.max(0, n[1]), c: q.c }); }
    list.sort((x, y) => y.z - x.z); const px = FOCAL / c.z * k, fl = o.flash || 0; ctx.lineJoin = 'round'; ctx.lineWidth = FX.clamp(px * 0.22, 0.6, 2.4);
    for (const q of list) { const b = rgb(o.colors[q.c]).map((v, i) => Math.min(255, (v * q.l + [8, 10, 26][i] * (1 - q.l)) * (1 - fl) + 255 * fl) | 0); FX.poly(ctx, q.s); ctx.fillStyle = `rgb(${b})`; ctx.fill(); ctx.strokeStyle = o.ink || '#0c0a1c'; ctx.stroke(); }
    for (const [x, y, z, r, col] of m.lamps || []) { const q = rel(put([x, y, z])); if (q && q.z > NEAR) FX.glow(ctx, q.x, q.y, r * k * FOCAL / q.z * (o.lamp || 1), o.lampColor || col, 0.95); }
    return c;
  }

  // ---------- space ----------
  function stars(ctx, n, t, tint) { for (let i = 0; i < n; i++) { const z = FX.rnd(i) * 2 - 1, a = FX.rnd(i + 999) * FX.TAU, q = Math.sqrt(1 - z * z), p = far([Math.cos(a) * q, z, Math.sin(a) * q]); if (!p || p.x < FX.view.x || p.x > FX.view.x + FX.view.w || p.y < FX.view.y || p.y > FX.view.y + FX.view.h) continue; const s = 0.6 + FX.rnd(i + 5) * 1.5; ctx.globalAlpha = 0.45 + 0.55 * Math.sin(t * (1 + FX.rnd(i + 2) * 2) + i); if (ctx.globalAlpha < 0.1) ctx.globalAlpha = 0.1; ctx.fillStyle = i % 4 ? '#fff' : tint; ctx.fillRect(p.x, p.y, s, s); } ctx.globalAlpha = 1; }
  /** Dust that streams past, so speed and turning can be felt. */
  function dust(ctx, speed, color) { const B = 240, len = FX.clamp(speed * 0.06, 0.4, 14); ctx.strokeStyle = color; for (let i = 0; i < 90; i++) { const d = [0, 1, 2].map(k => { const v = FX.rnd(i * 3 + k) * B - cam.p[k]; return ((v % B) + B) % B - B / 2; }), a = rel(d), b = rel(d.map((v, k) => v + cam.f[k] * len)); if (!a || !b || a.z < 6) continue; ctx.globalAlpha = FX.clamp(1 - a.z / 120, 0, 0.75); ctx.lineWidth = FX.clamp(26 / a.z, 0.5, 2.2); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + 0.1, b.y); ctx.stroke(); } ctx.globalAlpha = 1; }
  function boom(pos, size, color) { booms.push({ pos, size, color, t: 0 }); }
  function clear() { booms = []; }
  function explosions(ctx, parts) {
    for (const p of parts) { const q = at(p.pos); if (!q) continue; const f = 1 - p.t / p.life, r = FX.clamp(p.size * 130 / q.z, 1.5, 16); ctx.globalAlpha = Math.max(0, f); FX.glow(ctx, q.x, q.y, r * 2.4, p.color, 0.8); FX.disc(ctx, q.x, q.y, r * f * 0.6); ctx.fillStyle = '#fff2c8'; ctx.fill(); ctx.globalAlpha = 1; }
    booms = booms.filter(b => (b.t += FX.view.dt) < 0.8); for (const b of booms) { const q = at(b.pos); if (!q) continue; const k = b.t / 0.8, r = Math.min(420, b.size * FOCAL / q.z); FX.glow(ctx, q.x, q.y, r * (2 + k * 3), b.color, (1 - k) * 1); ctx.globalAlpha = 1 - k; FX.disc(ctx, q.x, q.y, r * (0.8 + k * 3.4), r * (0.5 + k * 2)); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * (1 - k); ctx.stroke(); if (k < 0.3) { FX.disc(ctx, q.x, q.y, r * (0.7 + k * 2)); ctx.fillStyle = '#fff8e0'; ctx.fill(); } ctx.globalAlpha = 1; }
  }
  /** Shots as glowing streaks. The player's leave from the wing guns and converge on the true path. */
  function shots(ctx, list, width) {
    for (const s of list) { const m = FX.mem(s), own = s.owner === 'player'; if (m.side === undefined) m.side = Math.random() < 0.5 ? -1 : 1; const v = vec(s.vel), n = norm(v), l = s.kind === 'missile' ? 3 : 9, q = at(s.pos); if (!q) continue; const o = own ? Math.max(0, 1 - q.z / 130) : 0, off = e => e && { x: e.x + m.side * o * width * FOCAL / Math.max(e.z, 14), y: e.y + o * width * 0.55 * FOCAL / Math.max(e.z, 14), z: e.z }, h = off(q), t = off(at({ x: s.pos.x - n[0] * l, y: s.pos.y - n[1] * l, z: s.pos.z - n[2] * l })) || h, r = FX.clamp((s.kind === 'missile' ? 520 : 300) / q.z, 1.6, 9); FX.glow(ctx, h.x, h.y, r * 5, s.color, 0.85); ctx.lineCap = 'round'; for (const [c, w] of [[s.color, r * 1.7], ['#fff', r * 0.75]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(t.x, t.y); ctx.stroke(); } if (s.kind === 'missile' && !FX.view.calm) FX.emit({ kind: 'smoke', x: t.x, y: t.y, vx: 0, vy: 0, life: 0.5, size: r * 1.2, grow: 6, color: '#e8e4f4', alpha: 0.35 }); }
  }
  /** Brackets around the target, its range and health, or an arrow at the edge when it is out of view. */
  function marker(ctx, s, radius, font) {
    const v = FX.view, q = at(s.pos), l = v.x + 40, r = v.x + v.w - 40, u = v.y + 76, d = v.y + v.h - 150; if (q && q.x > l && q.x < r && q.y > u - 30 && q.y < d + 40) { const k = FX.clamp(radius * FOCAL / q.z * 1.5, 18, 110); for (const [c, w] of [['#14102a', 6], [TARGET_COLOR, 3]]) { ctx.strokeStyle = c; ctx.lineWidth = w; for (const a of [-1, 1]) for (const b of [-1, 1]) { FX.poly(ctx, [q.x + a * k, q.y + b * k * 0.5, q.x + a * k, q.y + b * k, q.x + a * k * 0.5, q.y + b * k], false); ctx.stroke(); } } const m = Math.round(Math.hypot(s.pos.x - cam.p[0], s.pos.y - cam.p[1], s.pos.z - cam.p[2])); FX.text(ctx, `${m} m`, q.x, q.y + k + 12, { font, size: 13, line: '#14102a', color: TARGET_COLOR }); FX.bar(ctx, q.x - 26, q.y - k - 13, 52, 7, s.hull / s.hullMax, ['#ffb08a', '#e8404a']); return; }
    const e = [s.pos.x - cam.p[0], s.pos.y - cam.p[1], s.pos.z - cam.p[2]], a = Math.atan2(-dot(e, cam.u), dot(e, cam.r)), x = FX.clamp(cam.x + Math.cos(a) * v.w, l, r), y = FX.clamp(cam.y + Math.sin(a) * v.w, u, d); ctx.save(); ctx.translate(x, y); ctx.rotate(a); FX.poly(ctx, [17, 0, -10, -13, -4, 0, -10, 13]); FX.ink(ctx, TARGET_COLOR, 3, '#14102a'); ctx.restore();
  }
  root.FLY = { cam, look, at, far, ahead, loft, slab, both, shift, model, stars, dust, boom, clear, explosions, shots, marker, FOCAL };
})(window);
