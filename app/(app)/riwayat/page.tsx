import type { Prisma } from "@prisma/client";
import Link from "next/link";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { EmptyState } from "@/components/empty-state";
import { Chip } from "@/components/chip";
import { Icon } from "@/components/icon";
import { rupiah, statusLabel, paymentLabel, formatDateTime } from "@/lib/format";
import { buildPageHref, hasNextPage, parsePage, skipForPage } from "@/lib/pagination";

const PAGE_SIZE = 20;

export default async function RiwayatPage(props: PageProps<"/riwayat">) {
  const user = await requireRole("user");
  const page = parsePage((await props.searchParams).page);
  const where: Prisma.transactionsWhereInput = {
    user_id: BigInt(user.id),
    status: { in: ["selesai", "batal"] },
  };

  const [rows, stats] = await Promise.all([
    db.transactions.findMany({
      where,
      orderBy: { created_at: "desc" },
      include: { transaction_items: { include: { products: true } } },
      take: PAGE_SIZE + 1,
      skip: skipForPage(page, PAGE_SIZE),
    }),
    db.transactions.aggregate({
      where: { ...where, status: "selesai" },
      _sum: { total_price: true },
      _count: { id: true },
    }),
  ]);

  const orders = rows.slice(0, PAGE_SIZE);
  const nextPage = hasNextPage(rows.length, page, PAGE_SIZE);
  const totalSelesai = stats._sum.total_price ?? 0;
  const countSelesai = stats._count.id;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">Riwayat belanja</h2>
          <p className="mt-1 text-sm text-ink-muted">Semua transaksi kamu yang sudah selesai atau dibatalkan.</p>
        </div>
        {countSelesai > 0 ? (
          <div className="rounded-lg border border-ink/10 bg-surface-raised px-4 py-2.5">
            <p className="text-xs text-ink-muted">{countSelesai} transaksi selesai</p>
            <p className="tabular text-base font-extrabold text-brand">Rp {rupiah(totalSelesai)}</p>
          </div>
        ) : null}
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat"
          description="Transaksi yang sudah selesai akan tersimpan di sini."
          icon="receipt"
          action={
            <a href="/pembelian" className="btn btn-brand btn-sm">
              <Icon name="cart" className="h-4 w-4" />
              Mulai belanja
            </a>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-ink/10 bg-surface-raised">
          <div className="divide-y divide-ink/10 md:hidden">
            {orders.map((order) => (
              <div key={order.id} className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">#{order.id}</span>
                  <Chip tone={order.status === "selesai" ? "ok" : "danger"}>
                    {statusLabel(order.status)}
                  </Chip>
                </div>
                <p className="text-xs text-ink-muted">{formatDateTime(order.created_at)}</p>
                <div className="flex items-center justify-between gap-2 pt-1 text-sm">
                  <span className="text-ink-muted">
                    {order.transaction_items.length} produk · {paymentLabel(order.payment_method)}
                  </span>
                  <span className="tabular font-bold text-ink">Rp {rupiah(order.total_price)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="table-head border-b border-ink/10 bg-surface-sunken">
                <tr>
                  <th className="px-4 py-3">Pesanan</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Bayar</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-ink/[0.02]">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">#{order.id}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
                      {formatDateTime(order.created_at)}
                    </td>
                    <td className="px-4 py-3 text-ink-muted">
                      {order.transaction_items.length} produk
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
                      {paymentLabel(order.payment_method)}
                    </td>
                    <td className="px-4 py-3">
                      <Chip tone={order.status === "selesai" ? "ok" : "danger"}>
                        {statusLabel(order.status)}
                      </Chip>
                    </td>
                    <td className="tabular whitespace-nowrap px-4 py-3 text-right font-semibold text-ink">
                      {rupiah(order.total_price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(page > 1 || nextPage) && orders.length > 0 ? (
        <nav className="flex items-center justify-between gap-3" aria-label="Halaman riwayat">
          {page > 1 ? (
            <Link href={buildPageHref("/riwayat", page - 1)} className="btn btn-outline btn-sm">
              Sebelumnya
            </Link>
          ) : (
            <span />
          )}
          <span className="tabular text-xs text-ink-muted">Halaman {page}</span>
          {nextPage ? (
            <Link href={buildPageHref("/riwayat", page + 1)} className="btn btn-outline btn-sm">
              Berikutnya
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}