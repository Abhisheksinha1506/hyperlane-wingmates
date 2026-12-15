/* Hyperlane Wingmates — input shell + main loop + menu clicks. */
(function () {
  const GF = (window.GF = window.GF || {});
  const SIM = GF.SIM, RENDER = GF.RENDER, DATA = GF.DATA;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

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
    const hit = RENDER.itemAt(s, ev.clientX, ev.clientY);
    if (!hit) return;
    const toggle = (list, max) => {
      const at = list.indexOf(hit.id);
      if (at >= 0) list.splice(at, 1);
      else if (list.length < max) list.push(hit.id);
    };
    if (hit.kind === "fighter") s.fighterId = hit.id;
    else if (hit.kind === "weapon") toggle(s.loadout, SIM.fighterById(s.fighterId).hardpoints);
    else toggle(s.devices, 2);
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
