export type DotAppearance = [number, number, number, number];

export const TRANSITION_SECONDS = 1.4;

// Use real elapsed time, independent of the ambient animation speed.
export function transitionProgress(elapsed: number): number {
  const t = Math.max(0, Math.min(1, elapsed / TRANSITION_SECONDS));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function blendDot(
  from: DotAppearance,
  to: DotAppearance,
  progress: number,
): DotAppearance {
  if (progress <= 0) return from;
  if (progress >= 1) return to;
  const mix = (a: number, b: number) => a + (b - a) * progress;
  return [mix(from[0], to[0]), mix(from[1], to[1]), mix(from[2], to[2]), mix(from[3], to[3])];
}