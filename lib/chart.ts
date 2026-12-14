/** Pure geometry for the admin revenue bar chart (SVG, no chart library). */

export function niceMax(values: number[]): number {
  const max = Math.max(0, ...values);
  if (max <= 0) return 1;

  const magnitude = 10 ** Math.floor(Math.log10(max));
  const normalized = max / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

export function formatAxisValue(value: number): string {
  const v = Math.max(0, Number(value) || 0);
  if (v >= 1_000_000) return `Rp ${trimZero((v / 1_000_000).toFixed(1))}M`;
  if (v >= 1000) return `Rp ${Math.round(v / 1000)}k`;
  return `Rp ${Math.round(v)}`;
}

function trimZero(text: string): string {
  return text.endsWith(".0") ? text.slice(0, -2) : text;
}

export type BarRect = { x: number; y: number; width: number; height: number };

export function barRects(
  values: number[],
  { width, height, maxThickness = 36 }: { width: number; height: number; maxThickness?: number },
): BarRect[] {
  if (values.length === 0) return [];

  const max = niceMax(values);
  const slot = width / values.length;
  const barWidth = Math.min(maxThickness, slot * 0.6);

  return values.map((value, index) => {
    const barHeight = (Math.max(0, value) / max) * height;
    return {
      x: index * slot + (slot - barWidth) / 2,
      y: height - barHeight,
      width: barWidth,
      height: barHeight,
    };
  });
}
