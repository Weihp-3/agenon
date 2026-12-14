import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { CATALOG_LIMIT } from "@/lib/catalog";
import { KasirClient } from "@/components/kasir-client";

export default async function KasirPage() {
  await requireRole("admin");

  const products = await db.products.findMany({
    where: { deleted_at: null, stock: { gt: 0 } },
    orderBy: { name: "asc" },
    take: CATALOG_LIMIT,
    select: {
      id: true,
      name: true,
      price: true,
      stock: true,
      unit: true,
      image: true,
      categories: { select: { name: true } },
      product_units: {
        orderBy: { factor: "asc" },
        select: { id: true, label: true, factor: true, price: true, is_default: true },
      },
    },
  });

  const serialized = products.map((p) => ({
    id: Number(p.id),
    name: p.name,
    price: p.price,
    stock: p.stock,
    unit: p.unit,
    category: p.categories?.name ?? "Lainnya",
    image: p.image ?? "/images/default.png",
    units: p.product_units.map((u) => ({
      id: Number(u.id),
      label: u.label,
      factor: u.factor,
      price: u.price,
      isDefault: u.is_default,
    })),
  }));

  return (
    <>
      {products.length === CATALOG_LIMIT ? (
        <p className="mb-4 text-xs text-ink-muted">
          Menampilkan {CATALOG_LIMIT} produk pertama. Stok di luar batas ini tidak bisa dipilih di kasir.
        </p>
      ) : null}
      <KasirClient products={serialized} />
    </>
  );
}
