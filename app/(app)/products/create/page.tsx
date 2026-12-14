import Link from "next/link";

import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { ProductForm } from "@/components/product-form";

export default async function CreateProductPage(props: PageProps<"/products/create">) {
  await requireRole("admin");
  const { category } = await props.searchParams;
  const defaultCategoryId = typeof category === "string" ? category : undefined;

  const categories = await db.categories.findMany({
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Tambah Produk</h2>
          <p className="mt-1 text-sm text-ink-muted">Buat produk baru untuk warung.</p>
        </div>
        <Link href="/categories" className="btn btn-outline btn-sm shrink-0">
          Kategori
        </Link>
      </div>
      <ProductForm
        mode="create"
        defaultCategoryId={defaultCategoryId}
        categories={categories.map((c) => ({ id: String(c.id), name: c.name }))}
      />
    </div>
  );
}
