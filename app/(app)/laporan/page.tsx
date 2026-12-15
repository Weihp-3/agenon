import Link from "next/link";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { Panel } from "@/components/panel";
import { Stat } from "@/components/stat";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { rupiah, formatDate, paymentLabel } from "@/lib/format";
import {
  REPORT_PERIODS,
  parsePeriod,
  periodDayKeys,
  periodStart,
  wibDayKey,
} from "@/lib/report";

export default async function LaporanPage(props: PageProps<"/laporan">) {
  await requireRole("admin");

  const now = new Date();
  const period = parsePeriod((await props.searchParams).period);
  const since = periodStart(period, now);
  const span = Math.max(now.getTime() - since.getTime(), 1);
  const previousSince = new Date(since.getTime() - span);

  const periodWhere = { status: "selesai" as const, created_at: { gte: since } };

  const [rows, itemTotals, topProducts, lowStock, previous] = await Promise.all([
    db.transactions.findMany({
      where: periodWhere,
      select: { total_price: true, created_at: true, payment_method: true },
    }),
    db.transaction_items.aggregate({
      where: { transactions: { status: "selesai", created_at: { gte: since } } },
      _sum: { quantity: true },
    }),
    db.transaction_items.groupBy({
      by: ["product_id"],
      where: { transactions: { status: "selesai", created_at: { gte: since } } },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 8,
    }),
    db.products.count({ where: { deleted_at: null, stock: { lte: 10 } } }),
    db.transactions.aggregate({
      where: { status: "selesai", created_at: { gte: previousSince, lt: since } },
      _sum: { total_price: true },
    }),
  ]);

  const dayKeys = periodDayKeys(period, now);
  const revenueByDay = new Map<string, number>();
  const countByDay = new Map<string, number>();
  const paymentTotals = new Map<string, { count: number; total: number }>();

  let totalRevenue = 0;
  for (const row of rows) {
    totalRevenue += row.total_price;

    const pay = paymentTotals.get(row.payment_method) ?? { count: 0, total: 0 };
    pay.count += 1;
    pay.total += row.total_price;
    paymentTotals.set(row.payment_method, pay);

    if (!row.created_at) continue;
    const key = wibDayKey(row.created_at);
    revenueByDay.set(key, (revenueByDay.get(key) ?? 0) + row.total_price);
    countByDay.set(key, (countByDay.get(key) ?? 0) + 1);
  }

  const labels = dayKeys.map((key) => formatDate(new Date(`${key}T00:00:00+07:00`), "j M"));
  const data = dayKeys.map((key) => revenueByDay.get(key) ?? 0);
  const chartCounts = dayKeys.map((key) => countByDay.get(key) ?? 0);

  const totalOrders = rows.length;
  const averageOrder = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
  const soldQuantity = itemTotals._sum.quantity ?? 0;

  const previousRevenue = previous._sum.total_price ?? 0;
  const delta =
    previousRevenue > 0
      ? Math.round(((totalRevenue - previousRevenue) / previousRevenue) * 100)
      : null;

  const productIds = topProducts.map((item) => item.product_id);
  const products =
    productIds.length > 0
      ? await db.products.findMany({
          where: { id: { in: productIds } },
          select: { id: true, name: true },
        })
      : [];
  const productName = new Map(products.map((product) => [product.id, product.name]));
  const topQuantity = topProducts[0]?._sum.quantity ?? 0;

  const payments = [...paymentTotals.entries()].sort((a, b) => b[1].total - a[1].total);
  const topPayment = payments[0]?.[1].total ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">Laporan penjualan</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Rekap transaksi selesai, tren harian, dan produk terlaris.
          </p>
        </div>
        <nav className="flex flex-wrap gap-2" aria-label="Pilih periode laporan">
          {REPORT_PERIODS.map((option) => (
            <Link
              key={option.value}
              href={option.value === "7d" ? "/laporan" : `/laporan?period=${option.value}`}
              aria-current={period === option.value ? "page" : undefined}
              className={`min-h-[2.75rem] rounded-md px-3.5 py-2 text-sm font-semibold transition-colors ${
                period === option.value
                  ? "bg-brand text-brand-on"
                  : "bg-surface-raised text-ink-muted hover:bg-ink/5"
              }`}
            >
              {option.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Pendapatan"
          value={`Rp ${rupiah(totalRevenue)}`}
          tone="brand"
          icon="wallet"
          note={
            delta === null
              ? "Belum ada periode pembanding"
              : `${delta >= 0 ? "+" : ""}${delta}% vs periode sebelumnya`
          }
        />
        <Stat label="Transaksi selesai" value={totalOrders} icon="receipt" note="Pembayaran terverifikasi" />
        <Stat
          label="Rata-rata / transaksi"
          value={`Rp ${rupiah(averageOrder)}`}
          icon="cash"
          note="Nilai belanja rata-rata"
        />
        <Stat label="Produk terjual" value={soldQuantity} icon="box" note="Total kuantitas" />
      </div>

      {lowStock > 0 ? (
        <Link
          href="/inventory/alerts"
          className="flex items-center justify-between gap-3 rounded-xl border border-status-warn-soft bg-status-warn-soft px-4 py-3 text-sm font-medium text-status-warn-ink"
        >
          <span className="flex items-center gap-2">
            <Icon name="warning" className="h-4 w-4" />
            {lowStock} produk stoknya menipis atau habis.
          </span>
          <span className="flex items-center gap-1 text-xs font-semibold">
            Kelola stok
            <Icon name="arrowRight" className="h-4 w-4" />
          </span>
        </Link>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel
            title="Tren pendapatan"
            description="Transaksi selesai per hari, dalam rupiah"
            actions={
              <span className="tabular text-sm font-bold text-brand">Rp {rupiah(totalRevenue)}</span>
            }
          >
            {totalOrders === 0 ? (
              <EmptyState
                title="Belum ada penjualan"
                description="Tidak ada transaksi selesai pada periode ini."
                icon="chart"
              />
            ) : (
              <div className="h-72">
                <RevenueChart labels={labels} data={data} chartCounts={chartCounts} />
              </div>
            )}
          </Panel>
        </div>

        <Panel title="Metode bayar" description="Kontribusi per cara bayar">
          {payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">Belum ada pembayaran.</p>
          ) : (
            <ul className="space-y-4">
              {payments.map(([method, value]) => (
                <li key={method}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-ink">{paymentLabel(method)}</span>
                    <span className="tabular text-xs text-ink-muted">{value.count} trx</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/5">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${topPayment > 0 ? Math.round((value.total / topPayment) * 100) : 0}%` }}
                    />
                  </div>
                  <p className="tabular mt-1 text-xs font-semibold text-ink">Rp {rupiah(value.total)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Produk terlaris" description="Delapan produk dengan kuantitas terjual terbanyak" padded={false}>
        {topProducts.length === 0 ? (
          <div className="p-4">
            <EmptyState title="Belum ada data penjualan" icon="chart" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="table-head border-b border-ink/10 bg-surface-sunken">
                <tr>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3">Terjual</th>
                  <th className="px-4 py-3 text-right">Pendapatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {topProducts.map((item, index) => {
                  const quantity = item._sum.quantity ?? 0;
                  return (
                    <tr key={item.product_id} className="hover:bg-ink/[0.02]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-xs font-bold text-brand-soft-ink">
                            {index + 1}
                          </span>
                          <span className="font-medium text-ink">
                            {productName.get(item.product_id) ?? `Produk #${item.product_id}`}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="tabular w-10 text-sm font-semibold text-ink">{quantity}</span>
                          <span className="h-1.5 w-24 overflow-hidden rounded-full bg-ink/5">
                            <span
                              className="block h-full rounded-full bg-brand"
                              style={{ width: `${topQuantity > 0 ? Math.round((quantity / topQuantity) * 100) : 0}%` }}
                            />
                          </span>
                        </div>
                      </td>
                      <td className="tabular px-4 py-3 text-right font-semibold text-ink">
                        Rp {rupiah(item._sum.subtotal ?? 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
