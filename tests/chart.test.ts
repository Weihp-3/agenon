import { describe, expect, test } from "bun:test";

import { barRects, formatAxisValue, niceMax } from "@/lib/chart";

describe("niceMax", () => {
  test("never returns zero so bar heights cannot divide by zero", () => {
    expect(niceMax([0, 0, 0])).toBe(1);
  });

  test("rounds the maximum up to a readable step", () => {
    expect(niceMax([1234])).toBe(2000);
    expect(niceMax([700_000])).toBe(1_000_000);
    expect(niceMax([90, 45])).toBe(100);
  });
});

describe("formatAxisValue", () => {
  test("keeps small rupiah values exact", () => {
    expect(formatAxisValue(0)).toBe("Rp 0");
    expect(formatAxisValue(999)).toBe("Rp 999");
  });

  test("shortens thousands and millions", () => {
    expect(formatAxisValue(1000)).toBe("Rp 1k");
    expect(formatAxisValue(35_000)).toBe("Rp 35k");
    expect(formatAxisValue(1_500_000)).toBe("Rp 1.5M");
  });
});

describe("barRects", () => {
  const values = [0, 250_000, 1_000_000, 500_000, 750_000, 125_000, 2_000_000];

  test("produces one rect per value inside the viewport", () => {
    const rects = barRects(values, { width: 700, height: 288 });

    expect(rects).toHaveLength(values.length);
    for (const rect of rects) {
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(700);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.y + rect.height).toBeLessThanOrEqual(288);
    }
  });

  test("scales heights against the nicest maximum", () => {
    const rects = barRects([1_000_000, 500_000], { width: 700, height: 288 });

    expect(rects[0].height).toBe(288);
    expect(rects[1].height).toBe(144);
  });

  test("gives empty days a zero-height bar sitting on the baseline", () => {
    const [rect] = barRects([0], { width: 700, height: 288 });

    expect(rect.height).toBe(0);
    expect(rect.y).toBe(288);
  });

  test("caps the bar thickness on wide viewports", () => {
    const rects = barRects(new Array(2).fill(10), { width: 1200, height: 288 });

    expect(rects[0].width).toBeLessThanOrEqual(36);
  });
});
