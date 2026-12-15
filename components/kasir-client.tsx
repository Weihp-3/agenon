"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { EmptyState } from "@/components/empty-state";
import { rupiah } from "@/lib/format";
import { createKasirTransaction } from "@/lib/kasir-actions";

type Unit = { id: number; label: string; factor: number; price: number; isDefault: boolean };

type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
  unit: string;
  category: string;
  image: string;
  units: Unit[];
};

const PAYMENTS = [
  { value: "cash", label: "Tunai", icon: "cash" },
  { value: "qris", label: "QRIS", icon: "card" },
  { value: "transfer", label: "Transfer", icon: "download" },
] as const;

type DoneSale = { id: string; total: number; receiptUrl: string };

function baseUnit(product: Product): Unit {
  return {
    id: 0,
    label: `1 ${product.unit}`,
    factor: 1,
    price: product.price,
    isDefault: true,
  };
}

function unitsOf(product: Product): Unit[] {
  return product.units.length > 0 ? product.units : [baseUnit(product)];
}

export function KasirClient({ products }: { products: Product[] }) {
  const router = useRouter();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [payment, setPayment] = useState<(typeof PAYMENTS)[number]["value"]>("cash");
  const [isKasbon, setIsKasbon] = useState(false);
  const [kasbonNote, setKasbonNote] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<DoneSale | null>(null);

  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(products.map((p) => p.category)))],
    [products],
  );
  const [category, setCategory] = useState("Semua");
  const [search, setSearch] = useState("");

  const visible = products.filter(
    (p) =>
      (category === "Semua" || p.category === category) &&
      p.name.toLowerCase().includes(search.toLowerCase()),
  );

  const cartItems = Object.entries(cart)
    .map(([key, qty]) => {
      const [productId, unitId] = key.split(":").map(Number);
      const product = products.find((p) => p.id === productId);
      if (!product) return null;
      const unit = unitsOf(product).find((u) => u.id === unitId) ?? unitsOf(product)[0];
      return { key, product, unit, qty };
    })
    .filter((x): x is { key: string; product: Product; unit: Unit; qty: number } => Boolean(x));

  const total = cartItems.reduce((sum, item) => sum + item.unit.price * item.qty, 0);
  const totalQty = cartItems.reduce((sum, item) => sum + item.qty, 0);

  function add(product: Product, unit: Unit) {
    setCart((c) => {
      const used = Object.entries(c).reduce((sum, [key, qty]) => {
        const [productId, unitId] = key.split(":").map(Number);
        if (productId !== product.id) return sum;
        const existing = unitsOf(product).find((u) => u.id === unitId);
        return sum + (existing?.factor ?? 1) * qty;
      }, 0);
      if (used + unit.factor > product.stock) return c;
      const key = `${product.id}:${unit.id}`;
      return { ...c, [key]: (c[key] || 0) + 1 };
    });
  }

  function subtract(key: string) {
    setCart((c) => {
      const qty = c[key] || 0;
      if (qty <= 1) {
        const next = { ...c };
        delete next[key];
        return next;
      }
      return { ...c, [key]: qty - 1 };
    });
  }

  async function processSale() {
    if (cartItems.length === 0) return;
    setSubmitting(true);
    setError(null);

    const result = await createKasirTransaction({
      items: cartItems.map((item) => ({
        id: item.product.id,
        qty: item.qty,
        unit_id: item.unit.id === 0 ? null : item.unit.id,
      })),
      payment_method: payment,
      customer_name: customerName || undefined,
      is_kasbon: isKasbon,
      note: isKasbon ? kasbonNote : undefined,
    });

    if (result.success) {
      setDone({
        id: result.transaction_id ?? "",
        total: result.total_price ?? total,
        receiptUrl: result.receipt_url ?? "#",
      });
      setCart({});
      setCustomerName("");
      setIsKasbon(false);
      setKasbonNote("");
      router.refresh();
    } else {
      setError(result.message ?? "Gagal memproses transaksi.");
    }
    setSubmitting(false);
  }

  function newSale() {
    setDone(null);
    setError(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">Kasir</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Jual langsung di warung. Transaksi langsung selesai dan stok berkurang.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Icon
            name="search"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSearch("");
            }}
            autoFocus
            placeholder="Cari produk..."
            className="field pl-9"
            aria-label="Cari produk"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`min-h-[2.75rem] shrink-0 rounded-md px-3.5 py-2 text-sm font-semibold transition-colors ${
              category === cat
                ? "bg-brand text-brand-on"
                : "bg-surface-raised text-ink-muted hover:bg-ink/5"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {done ? (
        <div className="rounded-xl border border-ink/10 bg-surface-raised p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-ok-soft text-status-ok-ink">
            <Icon name="check" className="h-6 w-6" />
          </span>
          <h3 className="mt-3 text-lg font-bold text-ink">Transaksi #{done.id} berhasil</h3>
          <p className="tabular mt-1 text-base font-semibold text-brand">
            Total Rp {rupiah(done.total)}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href={done.receiptUrl} className="btn btn-brand">
              <Icon name="receipt" className="h-4 w-4" />
              Lihat struk
            </Link>
            <button type="button" onClick={newSale} className="btn btn-outline">
              <Icon name="plus" className="h-4 w-4" />
              Transaksi baru
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <section>
          {visible.length === 0 ? (
            <EmptyState
              title="Produk tidak ditemukan"
              description="Coba kata kunci atau kategori lain."
              icon="search"
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-ink/10 bg-surface-raised"
                >
                  <div className="relative aspect-[4/3] bg-surface-sunken">
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 50vw, 20vw"
                    />
                    <span className="absolute left-2 top-2 rounded-md bg-surface-raised/90 px-2 py-0.5 text-xs font-semibold text-ink">
                      {product.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <h3 className="text-sm font-bold text-ink">{product.name}</h3>
                    <p className="tabular mt-1 text-base font-extrabold text-brand">
                      Rp {rupiah(product.price)}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      Stok {product.stock} {product.unit}
                    </p>

                    <div className="mt-auto space-y-1.5 pt-3">
                      {unitsOf(product).map((unit) => {
                        const qty = cart[`${product.id}:${unit.id}`] || 0;
                        if (product.units.length === 0) {
                          return (
                            <button
                              key={unit.id}
                              type="button"
                              onClick={() => add(product, unit)}
                              disabled={product.stock <= 0}
                              className="btn btn-outline btn-sm w-full"
                            >
                              <Icon name="plus" className="h-4 w-4" />
                              Tambah
                            </button>
                          );
                        }
                        return (
                          <button
                            key={unit.id}
                            type="button"
                            onClick={() => add(product, unit)}
                            disabled={product.stock <= 0}
                            className="flex w-full items-center justify-between gap-2 rounded-md border border-ink/15 px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-brand hover:text-brand"
                          >
                            <span>{unit.label}</span>
                            <span className="tabular text-ink">
                              Rp {rupiah(unit.price)}
                              {qty > 0 ? ` · ${qty}` : ""}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-ink/10 bg-surface-raised p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-ink">Keranjang kasir</h3>
              <span className="tabular rounded bg-ink/5 px-2 py-0.5 text-xs font-semibold text-ink-muted">
                {totalQty} item
              </span>
            </div>

            {cartItems.length === 0 ? (
              <div className="py-8 text-center">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-ink/5 text-ink-subtle">
                  <Icon name="pos" className="h-5 w-5" />
                </span>
                <p className="mt-2 text-sm text-ink-muted">Belum ada produk dipilih.</p>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-ink/5">
                {cartItems.map((item) => (
                  <li key={item.key} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {item.product.name}
                        {item.product.units.length > 0 ? ` · ${item.unit.label}` : ""}
                      </p>
                      <p className="tabular text-xs text-ink-muted">
                        {item.qty} × {rupiah(item.unit.price)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => subtract(item.key)}
                        className="flex h-9 w-9 items-center justify-center rounded text-ink-muted hover:bg-ink/5"
                        aria-label={`Kurangi ${item.product.name}`}
                      >
                        <Icon name="minus" className="h-4 w-4" />
                      </button>
                      <span className="tabular w-6 text-center text-sm font-bold text-ink">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => add(item.product, item.unit)}
                        className="flex h-9 w-9 items-center justify-center rounded text-ink-muted hover:bg-ink/5"
                        aria-label={`Tambah ${item.product.name}`}
                      >
                        <Icon name="plus" className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 border-t border-ink/10 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-ink-muted">Total</span>
                <span className="tabular text-lg font-extrabold text-brand">Rp {rupiah(total)}</span>
              </div>
            </div>

            {cartItems.length > 0 ? (
              <div className="mt-4 space-y-3">
                <div>
                  <label htmlFor="buyer" className="field-label text-xs">
                    Nama pembeli (opsional)
                  </label>
                  <input
                    id="buyer"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="field py-2 text-sm"
                    placeholder="Nama pembeli"
                  />
                </div>
                <div>
                  <p className="field-label text-xs">Metode pembayaran</p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {PAYMENTS.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setPayment(p.value)}
                        className={`flex min-h-[2.75rem] items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-xs font-semibold transition-colors ${
                          payment === p.value
                            ? "border-brand bg-brand-soft text-brand-soft-ink"
                            : "border-ink/10 text-ink-muted hover:bg-ink/5"
                        }`}
                      >
                        <Icon name={p.icon} className="h-4 w-4" />
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-ink-muted">
                  <input
                    type="checkbox"
                    checked={isKasbon}
                    onChange={(e) => setIsKasbon(e.target.checked)}
                    className="rounded border-ink/20"
                  />
                  Kasbon (catat utang, dibayar nanti)
                </label>
                {isKasbon ? (
                  <input
                    value={kasbonNote}
                    onChange={(e) => setKasbonNote(e.target.value)}
                    className="field py-2 text-sm"
                    placeholder="Catatan kasbon (opsional)"
                  />
                ) : null}

                {error ? (
                  <p className="rounded-md bg-status-danger-soft px-3 py-2 text-xs font-medium text-status-danger-ink">
                    {error}
                  </p>
                ) : null}

                <button
                  type="button"
                  onClick={processSale}
                  disabled={submitting}
                  className="btn btn-brand w-full"
                >
                  {submitting ? "Memproses..." : "Proses Transaksi"}
                </button>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
