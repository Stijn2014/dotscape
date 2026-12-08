// The matrix clock runs at 0.15 units per second at normal speed.
export function ornamentBrightness(time: number, seed: number): number {
  const phase = time * (11 + seed * 18) + seed * 200;
  const glow = 0.5 + 0.5 * Math.sin(phase);
  return 0.38 + 0.62 * glow * glow * (3 - 2 * glow);
}