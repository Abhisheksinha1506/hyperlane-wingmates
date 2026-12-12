/* Hyperlane Wingmates — input shell + main loop + menu clicks. */
(function () {
  const GF = (window.GF = window.GF || {});
  const SIM = GF.SIM, RENDER = GF.RENDER, DATA = GF.DATA;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  canvas.width = RENDER.W; canvas.height = RENDER.H;

  let s = SIM.newGame();
  const keys = {};
  const DT = 1 / 60;
  const KEYMAP = {
    KeyW: "thrustUp", KeyS: "thrustDown",
    ArrowUp: "pitchUp", ArrowDown: "pitchDown",
    ArrowLeft: "yawLeft", ArrowRight: "yawRight",
    Numpad7: "bankLeft", Numpad9: "bankRight",
    ControlLeft: "fire1", Space: "fire2",
    KeyX: "cycleWpn", KeyT: "targetNext",
    ShiftLeft: "afterburn", ShiftRight: "afterburn",
    Enter: "enter", Escape: "esc",
    Digit1: "dev1", Digit2: "dev2", Digit3: "dev3",
  };
  window.addEventListener("keydown", (e) => {
    const k = KEYMAP[e.code];
    if (k) { keys[k] = true; e.preventDefault(); }
    if (e.code === "Enter") handleEnter();
    if (e.code === "Escape") handleEsc();
    if (s.screen === "play" && (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3")) {
      SIM.useDevice(s, ["Digit1", "Digit2", "Digit3"].indexOf(e.code));
    }
  });
  window.addEventListener("keyup", (e) => {
    const k = KEYMAP[e.code];
    if (k) keys[k] = false;
  });

  function handleEnter() {
    if (s.screen === "select") s.screen = "loadout";
    else if (s.screen === "loadout") {
      if (s.loadout.length === 0) { s.msg = "Pick at least one weapon"; return; }
      SIM.launch(s);
    } else if (s.screen === "dead") { s = SIM.newGame(); }
    else if (s.screen === "victory") { s = SIM.newGame(); }
  }
  function handleEsc() {
    if (s.screen === "loadout") s.screen = "select";
    else if (s.screen !== "select") s = SIM.newGame();
  }

  // ---- menu clicks ----
  canvas.addEventListener("click", (ev) => {
    const r = canvas.getBoundingClientRect();
    const x = (ev.clientX - r.left) * (RENDER.W / r.width);
    const y = (ev.clientY - r.top) * (RENDER.H / r.height);
    if (s.screen === "select") {
      const perRow = 5, cw = 176, ch = 74, x0 = (RENDER.W - perRow * cw) / 2, y0 = 130;
      DATA.fighters.forEach((f, i) => {
        const cx = x0 + (i % perRow) * cw, cy = y0 + Math.floor(i / perRow) * ch;
        if (x >= cx && x < cx + cw - 8 && y >= cy && y < cy + ch - 8) s.fighterId = f.id;
      });
    } else if (s.screen === "loadout") {
      const wids = Object.keys(DATA.weapons);
      const x0 = 90, cw = 180, ch = 60;
      wids.forEach((wid, i) => {
        const cx = x0 + (i % 4) * (cw + 14), cy = 160 + Math.floor(i / 4) * (ch + 10);
        if (x >= cx && x < cx + cw && y >= cy && y < cy + ch) {
          const i2 = s.loadout.indexOf(wid);
          if (i2 >= 0) s.loadout.splice(i2, 1);
          else if (s.loadout.length < SIM.fighterById(s.fighterId).hardpoints) s.loadout.push(wid);
        }
      });
      const dids = Object.keys(DATA.devices);
      const dy = 160 + Math.ceil(wids.length / 4) * (ch + 10) + 34;
      dids.forEach((did, i) => {
        const cx = x0 + i * 190;
        if (x >= cx && x < cx + 180 && y >= dy && y < dy + 44) {
          const i2 = s.devices.indexOf(did);
          if (i2 >= 0) s.devices.splice(i2, 1);
          else if (s.devices.length < 2) s.devices.push(did);
        }
      });
    }
  });

  function input() {
    return {
      thrust: (keys.thrustUp ? 1 : 0) - (keys.thrustDown ? 1 : 0),
      pitch: (keys.pitchDown ? 1 : 0) - (keys.pitchUp ? 1 : 0),
      yaw: (keys.yawRight ? 1 : 0) - (keys.yawLeft ? 1 : 0),
      bank: (keys.bankRight ? 1 : 0) - (keys.bankLeft ? 1 : 0),
      fire1: !!keys.fire1, fire2: !!keys.fire2,
      cycleWpn: !!keys.cycleWpn, targetNext: !!keys.targetNext,
      afterburn: !!keys.afterburn,
    };
  }
  let prevCycle = false, prevTarget = false;
  function frame() {
    const inp = input();
    inp.cycleWpn = keys.cycleWpn && !prevCycle;
    inp.targetNext = keys.targetNext && !prevTarget;
    prevCycle = keys.cycleWpn; prevTarget = keys.targetNext;
    SIM.step(s, inp, DT);
    RENDER.render(s, ctx);
    requestAnimationFrame(frame);
  }
  frame();
})();
