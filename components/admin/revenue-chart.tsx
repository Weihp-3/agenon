import { barRects, formatAxisValue, niceMax } from "@/lib/chart";
import { rupiah } from "@/lib/format";

type RevenueChartProps = {
  labels: string[];
  data: number[];
  chartCounts?: number[];
};

/**
 * Static bar chart drawn with plain HTML/CSS. No chart library, no canvas and
 * no resize observer: the browser lays it out once and it stays cheap.
 */
export function RevenueChart({ labels, data, chartCounts }: RevenueChartProps) {
  const max = niceMax(data);
  const ticks = [max, max / 2, 0];
  // Percent coordinate space so the chart stays responsive without distortion.
  const rects = barRects(data, { width: 100, height: 100, maxThickness: 6 });
  // With 30 days the labels would collide, so only about seven are printed.
  const labelStep = Math.max(1, Math.ceil(labels.length / 7));

  return (
    <figure className="flex h-full flex-col" aria-label="Grafik pendapatan harian">
      <div className="flex min-h-0 flex-1 gap-2">
        <div className="relative w-12 shrink-0 text-right text-[11px] text-ink-muted" aria-hidden>
          {ticks.map((tick, i) => {
            const pct = (i / (ticks.length - 1)) * 100;
            const shift = pct === 0 ? "none" : pct === 100 ? "translateY(-100%)" : "translateY(-50%)";
            return (
              <span
                key={i}
                className="tabular absolute right-0 leading-none"
                style={{ top: `${pct}%`, transform: shift }}
              >
                {formatAxisValue(tick)}
              </span>
            );
          })}
        </div>

        <div className="relative min-w-0 flex-1">
          {ticks.map((_, i) => (
            <div
              key={i}
              className="absolute inset-x-0 border-t border-ink/10"
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
            />
          ))}
          {rects.map((rect, i) => (
            <div
              key={i}
              className="absolute bottom-0 rounded-t bg-brand"
              style={{ left: `${rect.x}%`, width: `${rect.width}%`, height: `${rect.height}%` }}
              title={`${labels[i]}: Rp ${rupiah(data[i])}${
                chartCounts?.[i] ? ` · ${chartCounts[i]} transaksi` : ""
              }`}
            />
          ))}
        </div>
      </div>

      <div className="ml-14 mt-2 flex text-[11px] text-ink-muted" aria-hidden>
        {labels.map((label, i) => (
          <span key={i} className="flex-1 text-center">
            {i % labelStep === 0 || i === labels.length - 1 ? label : ""}
          </span>
        ))}
      </div>

      <ul className="sr-only">
        {labels.map((label, i) => (
          <li key={i}>
            {label}: Rp {rupiah(data[i])}
            {chartCounts?.[i] ? `, ${chartCounts[i]} transaksi` : ""}
          </li>
        ))}
      </ul>
    </figure>
  );
}

export default RevenueChart;
