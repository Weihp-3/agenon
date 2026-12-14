import Link from "next/link";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { CategoryForm } from "@/components/category-form";
import { EmptyState } from "@/components/empty-state";
import { Flash } from "@/components/flash";
import { Icon } from "@/components/icon";
import { destroyCategory } from "@/lib/category-actions";

export default async function CategoriesPage() {
  await requireRole("admin");

  const categories = await db.categories.findMany({
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">Kategori</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Kelompokkan produk dan pilih ikon yang mewakilinya.
        </p>
      </div>

      <Flash />

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <section className="space-y-3">
          {categories.length === 0 ? (
            <EmptyState
              title="Belum ada kategori"
              description="Buat kategori pertama di panel samping."
              icon="tag"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {categories.map((category) => (
                <article
                  key={category.id}
                  className="flex items-center gap-3 rounded-xl border border-ink/10 bg-surface-raised p-4"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand-soft-ink">
                    <Icon name={category.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/categories/${category.id}`}
                      className="block truncate font-semibold text-ink hover:text-brand"
                    >
                      {category.name}
                    </Link>
                    <p className="text-xs text-ink-muted">{category._count.products} produk</p>
                  </div>
                  <form action={destroyCategory.bind(null, String(category.id))}>
                    <button
                      type="submit"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-status-danger-soft hover:text-status-danger-ink"
                      aria-label={`Hapus kategori ${category.name}`}
                    >
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-ink/10 bg-surface-raised p-4">
            <h3 className="mb-3 font-bold text-ink">Kategori baru</h3>
            <CategoryForm mode="create" />
          </div>
        </aside>
      </div>
    </div>
  );
}
