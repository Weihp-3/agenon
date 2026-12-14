import Link from "next/link";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { CategoryForm } from "@/components/category-form";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { rupiah } from "@/lib/format";
import { destroyCategory } from "@/lib/category-actions";

export default async function CategoryDetailPage(props: PageProps<"/categories/[id]">) {
  await requireRole("admin");
  const { id } = await props.params;

  const category = await db.categories.findUnique({
    where: { id: BigInt(id) },
    include: {
      products: {
        where: { deleted_at: null },
        orderBy: { name: "asc" },
        include: { product_units: { select: { id: true } } },
      },
    },
  });

  if (!category) notFound();

  return (
    <div className="space-y-5">
      <Link href="/categories" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-brand">
        <Icon name="arrowLeft" className="h-4 w-4" />
        Semua kategori
      </Link>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-ink/10 bg-surface-raised p-5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-soft-ink">
          <Icon name={category.icon} className="h-7 w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-bold text-ink">{category.name}</h2>
          <p className="text-sm text-ink-muted">{category.products.length} produk aktif</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/products/create?category=${category.id}`} className="btn btn-brand btn-sm">
            <Icon name="plus" className="h-4 w-4" />
            Tambah produk
          </Link>
          <form action={destroyCategory.bind(null, String(category.id))}>
            <button type="submit" className="btn btn-outline btn-sm text-status-danger-ink">
              <Icon name="trash" className="h-4 w-4" />
              Hapus
            </button>
          </form>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <section className="overflow-hidden rounded-xl border border-ink/10 bg-surface-raised">
          <header className="border-b border-ink/10 px-4 py-3">
            <h3 className="text-sm font-bold text-ink">Produk di kategori ini</h3>
          </header>
          {category.products.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Belum ada produk"
                description="Tambahkan produk pertama ke kategori ini."
                icon="box"
                action={
                  <Link href={`/products/create?category=${category.id}`} className="btn btn-brand btn-sm">
                    <Icon name="plus" className="h-4 w-4" />
                    Tambah produk
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-ink/5">
              {category.products.map((product) => (
                <li key={product.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">{product.name}</p>
                    <p className="tabular text-xs text-ink-muted">
                      Rp {rupiah(product.price)} · stok {product.stock} {product.unit}
                      {product.product_units.length > 0
                        ? ` · ${product.product_units.length} satuan`
                        : ""}
                    </p>
                  </div>
                  <Link
                    href={`/products/${product.id}/edit`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-ink/5 hover:text-ink"
                    aria-label={`Edit ${product.name}`}
                  >
                    <Icon name="pencil" className="h-4 w-4" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-ink/10 bg-surface-raised p-4">
            <h3 className="mb-3 font-bold text-ink">Ubah kategori</h3>
            <CategoryForm
              mode="edit"
              category={{ id: String(category.id), name: category.name, icon: category.icon }}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
