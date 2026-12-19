import { HANDOFF } from "./buyer-queue.js";

export const TILL = { x: 75, turn: -.36 };
export const ENTER = HANDOFF.leave;
export const COUNTER = { x: 20, y: 30, z: 7, size: 23, height: 99, width: 98 };

const clamp = t => Math.min(1, Math.max(0, t));
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t));

// The next buyer walks straight in from offscreen as the last one leaves.
// Distance drives the stride so footsteps keep pace with the handoff.
export function walkUp(age, unit) {
  if (age <= ENTER) return null;
  const t = ease((age - ENTER) / (HANDOFF.done - ENTER));
  const remaining = (COUNTER.width + 24 + 21/unit - TILL.x) * (1-t);
  const moving = ease(remaining / 14);
  return {
    x: TILL.x + remaining, z: -10*(1-t), scale: .85 + .15*t,
    turn: TILL.turn - .93*moving, moving, walk: -remaining * Math.PI / 19,
  };
}
