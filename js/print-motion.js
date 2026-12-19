// The modifier workshop's gentle turn keeps the painted face in view.
export const PRINT_TILT = .22, PRINT_YAW = -.35, TURN_ARC = .28;
const TURN_RATE = .92;

// Space consecutive arrivals by the golden angle. Keep the offset with
// the portrait, so a scroll or a change of sheet cell can't reset its turn.
export function turnOffset(index) {
  return (index * Math.PI * (3 - Math.sqrt(5)) % (2 * Math.PI)) / TURN_RATE;
}

export function idleTurn(seconds) {
  return TURN_ARC * Math.sin(TURN_RATE * seconds);
}
