// The lab runs this clock immediately, the belt starts it after pickup.
// A virtual turntable, y up. Negate the coordinates for the second object.
// The caller sets the three radii separately to fit its view.
// The higher tiers get a longer wind-up and a longer beat after the impact.
// Seconds are measured from release in the lab and from pickup on the floor.
const motions = [
  null,
  { orbit: 1.85, turns: 2,   linger: .75, colors: [0x97b3ce, 0xe2f5ff, 0xffffff, 0xb5cde2] },
  { orbit: 2.15, turns: 2.5, linger: 1,   colors: [0x23db96, 0x98ffaf, 0xedffe0, 0x01ab8f] },
  { orbit: 2.40, turns: 3,   linger: 1.2, colors: [0x3597ff, 0x5feaff, 0xe2ffff, 0x455eff] },
  { orbit: 2.55, turns: 3,   linger: 1.4, colors: [0xa664ff, 0xff91f2, 0xffedff, 0x7051fa] },
  { orbit: 2.75, turns: 3.5, linger: 1.7, colors: [0xffaa24, 0xffed73, 0xffffdb, 0xf56226] },
  { orbit: 2.95, turns: 4,   linger: 2,   colors: [0xff497c, 0xffb58f, 0xfff5cf, 0xb8398c] },
  { orbit: 3.12, turns: 4.5, linger: 2.18, colors: [0x28c9ed, 0x8fffee, 0xffffec, 0x6461e4] },
  { orbit: 3.35, turns: 5,   linger: 2.4,  colors: [0xffbf41, 0xffef9b, 0xffffff, 0xb45be9] },
  { orbit: 3.58, turns: 5.5, linger: 2.58, colors: [0x23d393, 0xeaff8e, 0xffffff, 0x328bb9] },
  { orbit: 3.72, turns: 6,   linger: 2.7,  colors: [0xff653e, 0xffc753, 0xfff9e3, 0xd7286e] },
  { orbit: 3.86, turns: 6.5, linger: 2.84, colors: [0xdb4ffa, 0xffb7ed, 0xfdfbff, 0x5956ed] },
  { orbit: 4,    turns: 7,   linger: 3,    colors: [0x00bacc, 0xffdc57, 0xfffdf6, 0x744bea] },
].map((motion, tier) => motion && { ...motion, tier });

export const fusionMotion = tier => motions[tier] || motions[3];
export const ORBIT_SECONDS = motions[3].orbit;

export function orbit(t, motion = motions[3]) {
  const u = Math.min(1, Math.max(0, t / motion.orbit));
  const angle = 2 * Math.PI * motion.turns * (.22 * u + .78 * u * u);
  const finish = Math.max(0, (u - .88) / .12);
  const radius = 1 - finish * finish * (3 - 2 * finish);
  const y = Math.sin(angle) * radius;
  return { x: -Math.cos(angle) * radius, y, z: -y, scale: Math.sqrt(radius), angle };
}
