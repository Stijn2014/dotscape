import { describe, expect, it } from "vitest";
import { ornamentBrightness } from "@/lib/christmas-lights";

describe("Christmas ornament flickering", () => {
  it("gently dims and brightens within four seconds without going dark", () => {
    const samples = Array.from({ length: 241 }, (_, frame) =>
      ornamentBrightness((frame / 60) * 0.15, 0.1),
    );
    expect(Math.min(...samples)).toBeGreaterThanOrEqual(0.38);
    expect(Math.min(...samples)).toBeLessThan(0.42);
    expect(Math.max(...samples)).toBeGreaterThan(0.95);
  });

  it("gives different ornaments independent flicker phases", () => {
    const differences = Array.from({ length: 60 }, (_, frame) =>
      Math.abs(ornamentBrightness(frame * 0.0025, 0.03) - ornamentBrightness(frame * 0.0025, 0.14)),
    );
    expect(Math.max(...differences)).toBeGreaterThan(0.3);
  });
});