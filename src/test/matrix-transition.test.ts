import { describe, expect, it } from "vitest";
import { blendDot, transitionProgress, TRANSITION_SECONDS, type DotAppearance } from "@/lib/matrix-transition";

describe("matrix selection transitions", () => {
  const previous: DotAppearance = [255, 40, 20, 0.9];
  const next: DotAppearance = [10, 180, 100, 0.2];

  it("keeps the visible colors and shape brightness unchanged when a selection changes", () => {
    expect(blendDot(previous, next, transitionProgress(0))).toEqual(previous);
    expect(blendDot(previous, next, transitionProgress(TRANSITION_SECONDS / 2))).toEqual([132.5, 110, 60, 0.55]);
    expect(blendDot(previous, next, transitionProgress(TRANSITION_SECONDS))).toEqual(next);
  });

  it("starts a rapid second selection from the currently displayed blend without a jump", () => {
    const current = blendDot(previous, next, transitionProgress(0.4));
    const third: DotAppearance = [30, 50, 240, 1];
    expect(blendDot(current, third, transitionProgress(0))).toEqual(current);
    expect(blendDot(current, third, transitionProgress(1.4))).toEqual(third);
  });

  it("eases gently at both ends and clamps elapsed time", () => {
    expect(transitionProgress(-1)).toBe(0);
    expect(transitionProgress(10)).toBe(1);
    expect(transitionProgress(0.14)).toBeLessThan(0.02);
    expect(transitionProgress(1.26)).toBeGreaterThan(0.98);
  });
});