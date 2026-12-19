(() => {
  const root = document.getElementById('earth-territories');
  const find = (s) => root.querySelector(s);
  const stages = [...root.querySelectorAll('[data-stage]')];
  const clouds = [...root.querySelectorAll('[data-cloud]')];
  const canvas = find('canvas'),
    poster = find('img'),
    usPoster = poster.getAttribute('src');
  const build = find('#territory-fill'),
    fade = find('#territory-fade'),
    play = find('[data-play]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const rad = Math.PI / 180;
  const defaults = [0, 0, 0, 0, 45];
  const percent = (n, fallback) => (Number.isFinite(n) ? clamp(Math.round(n), 0, 100) : fallback);
  const mix = (a, b, k) => a + (b - a) * k;
  let stage, style, levels, playing, explicit, view, flight, pointer, images, engine, ownState;
  let previous = 0,
    frame = 0,
    dirty = true,
    unavailable = false,
    visible = true,
    time = 21;
  function camera(id) {
    const { lon, lat, distance, angle } = globeStages[id - 9];
    return { yaw: lon * rad, pitch: -lat * rad, distance, angle };
  }
  function remember() {
    const target = flight?.to ?? view;
    const state = {
      modelContent: {
        stage,
        territory: globeStages[stage - 9].name,
        buildPercent: levels[stage - 9],
        surroundingsPercent: fade.valueAsNumber,
        clouds: clouds.find((b) => Number(b.dataset.cloud) === style).textContent,
      },
      privateContent: {
        levels: [...levels],
        playing: explicit ? playing : null,
        yaw: target.yaw,
        pitch: target.pitch,
        time,
      },
    };
    ownState = JSON.stringify(state);
    window.openai?.setWidgetState?.(state)?.catch(() => {});
  }
  function restore(state) {
    const m = state?.modelContent,
      p = state?.privateContent;
    stage = stages.some((b) => Number(b.dataset.stage) === m?.stage) ? m.stage : 9;
    style = Number(clouds.find((b) => b.textContent === m?.clouds)?.dataset.cloud ?? 2);
    levels = defaults.map((v, i) => percent(p?.levels?.[i], v));
    levels[stage - 9] = percent(m?.buildPercent, levels[stage - 9]);
    fade.value = percent(m?.surroundingsPercent, 53);
    explicit = typeof p?.playing === 'boolean';
    playing = explicit ? p.playing : !motion.matches;
    view = camera(stage);
    if (Number.isFinite(p?.yaw)) view.yaw = wrap(p.yaw);
    if (Number.isFinite(p?.pitch)) view.pitch = clamp(p.pitch, -1.47, 1.47);
    if (Number.isFinite(p?.time)) time = p.time;
    flight = null;
    refresh();
  }
  function updateLabels() {
    find('output[for="territory-fill"]').textContent = build.value + '%';
    find('output[for="territory-fade"]').textContent = fade.value + '%';
  }
  function refresh() {
    const active = stages[stage - 9],
      name = globeStages[stage - 9].name;
    for (const b of stages) b.setAttribute('aria-pressed', String(active === b));
    for (const b of clouds) b.setAttribute('aria-pressed', String(Number(b.dataset.cloud) === style));
    find('[data-number]').textContent = stage + ' / 13';
    find('.stage-name').textContent = name;
    play.textContent = playing ? 'Pause' : 'Play';
    build.value = levels[stage - 9];
    updateLabels();
    canvas.setAttribute(
      'aria-label',
      name + ' on a rotating Earth, with server racks and a geographic spotlight',
    );
    if (unavailable || !engine) {
      poster.setAttribute('src', active.dataset.preview || usPoster);
      poster.alt = name + ' with the active region illuminated';
      poster.hidden = false;
      canvas.hidden = true;
    }
    for (const block of root.querySelectorAll('[data-live]')) block.hidden = unavailable;
    find('[data-status]').textContent = unavailable
      ? 'Still preview · WebGL 2 required'
      : 'Drag to rotate';
    previous = 0;
    schedule(true);
  }
  function fallback(error) {
    console.warn('Showing stage previews.', error);
    unavailable = true;
    refresh();
  }
  function schedule(change = false) {
    dirty ||= change;
    if (!frame && images && !unavailable && !document.hidden && visible)
      frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (unavailable || document.hidden || !visible) return;
    try {
      if (!engine)
        engine = createPlanetExperiment(canvas, images, {
          buildRegions: regionalHardware(images),
          glsl: spotlightGLSL + frontGLSL,
        });
      if (!engine.ready() || (!dirty && previous && now - previous < 32)) {
        schedule();
        return;
      }
      const units = clamp(
        Math.round((canvas.parentElement.clientWidth * Math.max(1.2, devicePixelRatio)) / 21),
        24,
        48,
      );
      if (canvas.width !== 21 * units) {
        canvas.width = 21 * units;
        canvas.height = 15 * units;
      }
      const dt = previous ? Math.min(0.1, (now - previous) * 0.001) : 0;
      if (playing && !pointer) time += dt;
      let fill = levels[stage - 9] * 0.01;
      if (flight) {
        const { from, to, start } = flight;
        const t = clamp((now - start) / 800, 0, 1),
          k = t * t * (3 - 2 * t);
        view.yaw = wrap(from.yaw + k * wrap(to.yaw - from.yaw));
        view.pitch = mix(from.pitch, to.pitch, k);
        // Interpolate the projected size as well as the orbit radius.
        // This keeps the horizon stable at the switch to a longer lens.
        view.distance = mix(from.distance, to.distance, k);
        const extent = (c) =>
          Math.sqrt(c.distance * c.distance - 0.85 * 0.85) * Math.tan(c.angle * rad * 0.5);
        view.angle =
          (2 *
            Math.atan(
              mix(extent(from), extent(to), k) / Math.sqrt(view.distance * view.distance - 0.85 * 0.85),
            )) /
          rad;
        if (stage < 13 && flight.previousStage < 13) fill = mix(flight.progress - stage, fill, k);
        if (t === 1) flight = null;
      } else if (playing && !pointer && stage === 13) {
        view.yaw = wrap(view.yaw - 0.015 * dt);
      }
      engine.draw({
        ...view,
        mode: 'combined',
        stage,
        earth: true,
        fill,
        time,
        cloudStyle: style,
        showClouds: style !== 0,
        surroundings: fade.valueAsNumber * 0.01,
        bloom: true,
        moving: !!(pointer || flight),
        resetHistory: dirty || !!flight,
      });
      canvas.hidden = false;
      poster.hidden = true;
      previous = now;
      dirty = false;
      if (flight || (playing && !pointer)) schedule();
    } catch (error) {
      fallback(error);
    }
  }
  for (const b of stages)
    b.addEventListener('click', () => {
      const previousStage = stage;
      const progress = stage + levels[stage - 9] * 0.01;
      stage = Number(b.dataset.stage);
      const to = camera(stage);
      if (motion.matches || unavailable || !playing || !engine) {
        view = to;
        flight = null;
      } else {
        flight = { from: { ...view }, to, start: performance.now(), previousStage, progress };
      }
      refresh();
      remember();
    });
  for (const b of clouds)
    b.addEventListener('click', () => {
      style = Number(b.dataset.cloud);
      refresh();
      remember();
    });
  function settle() {
    if (flight) {
      view = flight.to;
      flight = null;
    }
  }
  for (const b of root.querySelectorAll('[data-turn]'))
    b.addEventListener('click', () => {
      settle();
      view.yaw = wrap(view.yaw - Number(b.dataset.turn) * (stage === 9 ? 0.14 : 0.36));
      schedule(true);
      remember();
    });
  play.addEventListener('click', () => {
    settle();
    playing = !playing;
    explicit = true;
    refresh();
    remember();
  });
  for (const slider of [build, fade]) {
    slider.addEventListener('input', () => {
      settle();
      levels[stage - 9] = build.valueAsNumber;
      updateLabels();
      schedule(true);
    });
    slider.addEventListener('change', remember);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (pointer || e.button !== 0) return;
    settle();
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (pointer?.id !== e.pointerId) return;
    const k = (stage === 9 ? 1.04 : stage === 10 ? 1.83 : 2.45) / canvas.clientHeight;
    view.yaw = wrap(view.yaw - (e.clientX - pointer.x) * k);
    view.pitch = clamp(view.pitch - (e.clientY - pointer.y) * k, -1.47, 1.47);
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    schedule(true);
  });
  canvas.addEventListener('lostpointercapture', (e) => {
    if (pointer?.id !== e.pointerId) return;
    pointer = null;
    previous = 0;
    schedule(true);
    remember();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    fallback('Lost WebGL context');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    unavailable = false;
    engine = null;
    refresh();
  });
  new ResizeObserver(() => schedule(true)).observe(canvas.parentElement);
  if (window === window.top)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      previous = 0;
      schedule(true);
    }).observe(root);
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    schedule(true);
  });
  motion.addEventListener('change', () => {
    if (motion.matches) settle();
    if (!explicit) playing = !motion.matches;
    refresh();
  });
  window.addEventListener('openai:set_globals', (e) => {
    const g = e.detail?.globals;
    if (g && 'widgetState' in g && JSON.stringify(g.widgetState) !== ownState) restore(g.widgetState);
  });
  restore(window.openai?.widgetState);
  decodeEarthMaps(regionMaps)
    .then((maps) => {
      images = maps;
      schedule(true);
    })
    .catch(fallback);
})();
