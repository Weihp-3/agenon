import Link from "next/link";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { rupiah, formatDateTime } from "@/lib/format";
import { payDebtAction } from "@/lib/debt-actions";

export default async function KasbonPage() {
  await requireRole("admin");

  const [open, paid, openTotal] = await Promise.all([
    db.debts.findMany({
      where: { status: "open" },
      orderBy: { created_at: "desc" },
    }),
    db.debts.findMany({
      where: { status: "paid" },
      orderBy: { paid_at: "desc" },
      take: 20,
    }),
    db.debts.aggregate({
      where: { status: "open" },
      _sum: { amount: true },
      _count: { id: true },
    }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">Kasbon</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Utang pelanggan yang dicatat dari kasir dan belum dibayar.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-brand bg-brand p-4 text-brand-on">
          <p className="text-xs font-semibold text-brand-on/80">Total kasbon belum lunas</p>
          <p className="tabular mt-2 text-2xl font-extrabold">Rp {rupiah(openTotal._sum.amount ?? 0)}</p>
        </div>
        <div className="rounded-xl border border-ink/10 bg-surface-raised p-4">
          <p className="text-xs font-semibold text-ink-muted">Jumlah kasbon terbuka</p>
          <p className="tabular mt-2 text-2xl font-extrabold text-ink">{openTotal._count.id}</p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-ink/10 bg-surface-raised">
        <header className="border-b border-ink/10 px-4 py-3">
          <h3 className="text-sm font-bold text-ink">Belum lunas</h3>
        </header>
        {open.length === 0 ? (
          <div className="p-4">
            <EmptyState title="Tidak ada kasbon terbuka" icon="wallet" />
          </div>
        ) : (
          <ul className="divide-y divide-ink/5">
            {open.map((debt) => (
              <li key={debt.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{debt.customer_name}</p>
                  <p className="text-xs text-ink-muted">
                    {formatDateTime(debt.created_at)} ·{" "}
                    <Link href={`/transactions/${debt.transaction_id}/receipt`} className="hover:text-brand">
                      Struk #{debt.transaction_id}
                    </Link>
                    {debt.note ? ` · ${debt.note}` : ""}
                  </p>
                </div>
                <span className="tabular text-sm font-bold text-ink">Rp {rupiah(debt.amount)}</span>
                <form action={payDebtAction.bind(null, String(debt.id))}>
                  <button type="submit" className="btn btn-brand btn-sm">
                    <Icon name="check" className="h-4 w-4" />
                    Lunasi
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-ink/10 bg-surface-raised">
        <header className="border-b border-ink/10 px-4 py-3">
          <h3 className="text-sm font-bold text-ink">Sudah lunas (20 terakhir)</h3>
        </header>
        {paid.length === 0 ? (
          <p className="p-4 text-sm text-ink-muted">Belum ada kasbon yang lunas.</p>
        ) : (
          <ul className="divide-y divide-ink/5">
            {paid.map((debt) => (
              <li key={debt.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{debt.customer_name}</p>
                  <p className="text-xs text-ink-muted">Lunas {formatDateTime(debt.paid_at)}</p>
                </div>
                <span className="tabular text-sm font-semibold text-ink-muted">Rp {rupiah(debt.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
