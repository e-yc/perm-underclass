(() => {
  const root = document.getElementById('planet-study');
  const find = (selector) => root.querySelector(selector);
  const canvas = find('canvas'),
    poster = find('img');
  const initialPoster = poster.getAttribute('src');
  const variants = [...root.querySelectorAll('[data-mode]')];
  const progress = find('#planet-build'),
    output = find('output');
  const play = find('[data-play]'),
    clouds = find('[data-clouds]'),
    earth = find('[data-earth]'),
    bloom = find('[data-bloom]');
  const status = find('[data-status]');
  const descriptions = {
    original: 'Original game capture of the completed server planet and moon',
    asymmetric: 'Uneven towers, pump stations, derricks and suspended cables on a glowing crust',
    shader: 'Procedural planet with oceans, forest, ice caps and atmospheric scattering',
    combined: 'An industrial frontier of server towers advancing across a blue planet',
  };
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const bounded = (n, min, max, otherwise) => (Number.isFinite(n) ? clamp(n, min, max) : otherwise);
  const flag = (v, otherwise) => (typeof v === 'boolean' ? v : otherwise);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let playbackChosen = false;
  let mode, levels, yaw, pitch, playing;
  let time = 21,
    previous = 0,
    pointer,
    images,
    engine,
    unavailable = false;
  let frame = 0,
    visible = true,
    invalidate = true;

  function restore(snapshot) {
    const choice = snapshot?.modelContent,
      camera = snapshot?.privateContent;
    mode = variants.some((b) => b.dataset.mode === choice?.view) ? choice.view : 'shader';
    levels = {
      asymmetric: Math.round(bounded(choice?.asymmetric, 0, 100, 100)),
      combined: Math.round(bounded(choice?.combined, 0, 100, 45)),
    };
    clouds.checked = flag(choice?.clouds, true);
    earth.checked = flag(choice?.earth, true);
    bloom.checked = flag(choice?.bloom, true);
    playbackChosen = typeof camera?.playing === 'boolean';
    playing = flag(camera?.playing, !reducedMotion.matches);
    yaw = bounded(camera?.yaw, -Math.PI, Math.PI, -1.31);
    pitch = bounded(camera?.pitch, -1.21, 1.21, -0.29);
    refresh();
  }
  function remember() {
    window.openai
      ?.setWidgetState?.({
        modelContent: {
          view: mode,
          ...levels,
          earth: earth.checked,
          clouds: clouds.checked,
          bloom: bloom.checked,
        },
        privateContent: { playing: playbackChosen ? playing : null, yaw, pitch },
      })
      ?.catch(() => {});
  }

  function refresh() {
    const reference = mode === 'original';
    const current = variants.find((b) => b.dataset.mode === mode);
    for (const b of variants) b.setAttribute('aria-pressed', String(b === current));
    for (const block of root.querySelectorAll('[data-live]')) block.hidden = reference || unavailable;
    find('[data-weather]').hidden = mode === 'asymmetric';
    find('[data-map]').hidden = mode === 'asymmetric';
    find('[data-build]').hidden = mode === 'shader';
    play.textContent = playing ? 'Pause' : 'Play';
    progress.value = levels[mode] ?? 0;
    output.textContent = progress.value + '%';
    const earthLabel =
      mode === 'combined'
        ? 'Earth with rising server towers'
        : 'Earth with oceans, terrain relief and moving clouds';
    const supportsEarth = mode === 'combined' || mode === 'shader';
    canvas.setAttribute('aria-label', supportsEarth && earth.checked ? earthLabel : descriptions[mode]);
    poster.alt = supportsEarth ? earthLabel : descriptions[mode];
    if (reference || unavailable || !engine) {
      poster.setAttribute('src', current.dataset.still || initialPoster);
      poster.hidden = false;
      canvas.hidden = true;
    }
    status.textContent = reference
      ? 'Game capture · 100% built'
      : unavailable
        ? 'Still preview · Live rendering requires WebGL 2 and floating-point buffers'
        : 'Drag to rotate';
    previous = 0;
    schedule(true);
  }
  function schedule(reset = false) {
    invalidate ||= reset;
    if (!frame && visible && !document.hidden && !unavailable && mode !== 'original') {
      frame = requestAnimationFrame(render);
    }
  }
  function fallback(error) {
    console.warn('Showing planet stills.', error);
    unavailable = true;
    refresh();
  }
  function render(now) {
    frame = 0;
    if (!visible || document.hidden || unavailable || mode === 'original') return;
    try {
      if (!images) return;
      engine ??= createPlanetExperiment(canvas, images);
      // Do not queue work faster than the GPU can consume the four passes.
      if (!engine.ready() || (!invalidate && previous && now - previous < 32)) {
        schedule();
        return;
      }
      const dt = previous ? Math.min(0.1, (now - previous) * 0.001) : 0;
      if (playing && !pointer) {
        time += dt;
        yaw = wrap(yaw - dt * (earth.checked && mode !== 'asymmetric' ? 0.015 : 0.036));
      }
      const units = clamp(
        Math.round((poster.parentElement.clientWidth * Math.max(1.2, devicePixelRatio)) / 21),
        24,
        48,
      );
      if (canvas.width !== units * 21) {
        canvas.width = units * 21;
        canvas.height = units * 15;
      }
      engine.draw({
        mode,
        yaw,
        pitch,
        time,
        fill: (levels[mode] ?? 0) * 0.01,
        showClouds: clouds.checked,
        earth: earth.checked,
        bloom: bloom.checked,
        moving: !!pointer,
        resetHistory: invalidate,
      });
      poster.hidden = true;
      canvas.hidden = false;
      invalidate = false;
      previous = now;
      if (playing && !pointer) schedule();
    } catch (error) {
      fallback(error);
    }
  }

  for (const b of variants)
    b.addEventListener('click', () => {
      mode = b.dataset.mode;
      refresh();
      remember();
    });
  play.addEventListener('click', () => {
    playbackChosen = true;
    playing = !playing;
    refresh();
    remember();
  });
  for (const b of root.querySelectorAll('[data-turn]'))
    b.addEventListener('click', () => {
      yaw = wrap(yaw - (Number(b.dataset.turn) * Math.PI) / 8);
      schedule(true);
      remember();
    });
  for (const field of [clouds, bloom, earth])
    field.addEventListener('change', () => {
      refresh();
      remember();
    });
  progress.addEventListener('input', () => {
    levels[mode] = progress.valueAsNumber;
    output.textContent = progress.value + '%';
    schedule(true);
  });
  progress.addEventListener('change', remember);
  canvas.addEventListener('pointerdown', (e) => {
    if (pointer || e.button !== 0) return;
    pointer = { x: e.clientX, y: e.clientY, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer?.id) return;
    const scale = 3 / canvas.clientHeight;
    yaw = wrap(yaw - (e.clientX - pointer.x) * scale);
    pitch = clamp(pitch - (e.clientY - pointer.y) * scale, -1.21, 1.21);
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
    engine = null;
    unavailable = false;
    refresh();
  });
  new ResizeObserver(() => schedule(true)).observe(canvas.parentElement);
  // Embedded pages can report a stale intersection with their parent while
  // the host resizes the frame. The browser already throttles their RAF.
  if (window === window.top)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      previous = 0;
      schedule(true);
    }).observe(root);
  reducedMotion.addEventListener('change', () => {
    if (playbackChosen) return;
    playing = !reducedMotion.matches;
    refresh();
  });
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    schedule(true);
  });
  window.addEventListener('openai:set_globals', (event) => {
    const globals = event.detail?.globals;
    if (globals && 'widgetState' in globals) restore(globals.widgetState);
  });
  restore(window.openai?.widgetState);
  decodeEarthMaps()
    .then((maps) => {
      images = maps;
      schedule(true);
    })
    .catch(fallback);
})();
