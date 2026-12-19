// The water clock is independent of the game clock. The first upgrade is
// easy to see, and even at planetary scale the bands stay distinguishable.
export function waterSpeed(level) {
  return .62 + 2.05 * level / (level + 5);
}

export function makeWaterFlow() {
  let running = false, level, phase = 0, burst = 1;
  return {
    set(active, next) {
      if (running && next > level) burst = 0;
      running = active;
      level = next;
    },
    step(dt, visible) {
      if (!running || !visible) {
        burst = 1;
        return null;
      }
      // Integrate velocity so buying a level never jumps the existing stream.
      phase = (phase + dt * waterSpeed(level)) % 1;
      burst = Math.min(1, burst + dt / .68);
      return phase;
    },
    get burst() { return burst; },
  };
}

// Hoses wind round obstacles in the source's own coordinates. Label their
// cylinders by distance, ending at zero where the pipe to the racks begins.
export function intakeRoute(parts) {
  const run = parts.filter(p => p.intake);
  if (run[0]?.intake < 0) run.reverse();
  const length = run.reduce((sum, p) => sum + p.s[1], 0);
  const span = Math.min(.95, .38 + length * .044);
  let offset = -span;
  return run.map(part => {
    const start = offset;
    offset += part.s[1] / length * span;
    return { part, start, end: offset };
  });
}
