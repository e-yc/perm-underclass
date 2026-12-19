// Only the disposable systems comparison needs the old machine controls.
if (SYSTEMS_LAB) {
  const lab = document.getElementById("systemsLab");
  lab.replaceWith(lab.content);
  document.documentElement.dataset.buy = "shop";
  document.documentElement.dataset.inWorld = "wired";
}

// The current territory fits in one transparent sheet. Each of its twelve
// rows is a Blender pose, with an independent playhead for each department.
const CrewFloor = (() => {
  const teams = Array.from(document.querySelectorAll("#infra .crew"), (button) => {
    const column = ["power", "chips", "water"].indexOf(button.dataset.crew);
    const label = button.querySelector(".crew-label span");
    const ctx = button.querySelector("canvas").getContext("2d");
    const face = button.querySelector(".face");
    return { button, column, ctx, label, face, kind: button.dataset.crew,
      phase: 0, frame: -1, pace: 0, strength: -1 };
  });
  let stage = -1, sheet, running = false, animation = 0, last = 0;

  function draw() {
    for (const t of teams) {
      const pose = Math.floor(t.phase * 12);
      if (pose === t.frame) continue;
      t.frame = pose;
      const { width, height } = t.ctx.canvas;
      t.ctx.clearRect(0, 0, width, height);
      t.ctx.drawImage(sheet, t.column * width, pose * height, width, height, 0, 0, width, height);
    }
  }

  function step(now) {
    animation = 0;
    if (!running || !sheet) return;
    const dt = Math.max(0, Math.min(.12, (now - last) / 1000));
    last = now;
    for (const t of teams) t.phase = (t.phase + dt * t.pace) % 1;
    draw();
    animation = requestAnimationFrame(step);
  }

  function load(next) {
    stage = next;
    const image = new Image();
    image.onload = () => {
      if (stage !== next) return;
      sheet = image;
      // The screen coordinates were projected from each mesh by Blender.
      // The face and canvas share the same parent, including on phones.
      for (const t of teams) {
        const [device, left, top, width, height] = CREW_SCREENS[next][t.column];
        t.face.dataset.device = device;
        Object.assign(t.face.style, {
          left: left + "%", top: top + "%", width: width + "%", height: height + "%",
        });
        t.frame = -1;
      }
      draw();
    };
    image.src = "assets/crews/" + String(next).padStart(2, "0") + ".webp";
  }

  // Map exponential production to a readable number of work cycles per
  // second. An empty station idles and an active one has headroom to surge.
  function workRates() {
    const load = Math.sqrt(poweredChips() / cap());
    const clock = G.clockLeft > 0 ? 1 : 0;
    const compute = Math.log2(M.compute * M.prompt);
    const pumping = 1 - G.water / tankCap();
    return {
      power: .26 + .54 * load + .27 * clock + (M.autoPower && G.auto.power ? .18 : 0),
      chips: .24 + powerEff() * (.23 + .45 * load + .038 * compute + .32 * clock
        + (M.autoGpu && G.auto.gpu ? .14 : 0)),
      water: .29 + .45 * pumping + .1 * Math.log2(1 / M.waterUse) + (M.autoWater && G.auto.water ? .28 : 0),
    };
  }

  function refresh(visible, calm) {
    running = visible && !calm && !document.hidden;
    if (!visible) return;
    if (stage !== G.stage) load(G.stage);
    if (running && sheet && !animation) {
      last = performance.now();
      animation = requestAnimationFrame(step);
    }
    const rates = workRates();
    const effects = { power: [gridSpeed(), "speed"], chips: [clickerYield(), "copies"], water: [waterValue(), "value"] };
    for (const t of teams) {
      const strength = crewLevel(t.kind);
      t.pace = Math.min(2.6, rates[t.kind] + 1.35 * strength);
      if (strength === t.strength) continue;
      t.strength = strength;
      const [factor, what] = effects[t.kind];
      t.button.classList.toggle("surging", strength > 0);
      t.button.style.setProperty("--charge", strength);
      t.label.textContent = strength ? "+" + Math.max(1, Math.round((factor - 1) * 100)) + "% " + what : what;
    }
  }

  function onTap(handle) {
    for (const t of teams) {
      const button = t.button;
      button.title = button.getAttribute("aria-label") + ". Keep tapping to build the bonus. It fades within six seconds.";
      button.onkeydown = e => { if (e.repeat && e.key === "Enter") e.preventDefault(); };
      button.onclick = () => {
        handle(t.kind);
        if (!running) return;
        button.classList.remove("tapped");
        void button.offsetWidth;
        button.classList.add("tapped");
      };
    }
  }
  return { refresh, onTap };
})();
