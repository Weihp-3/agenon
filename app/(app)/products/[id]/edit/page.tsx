import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ProductForm } from "@/components/product-form";

export default async function EditProductPage(props: PageProps<"/products/[id]/edit">) {
  await requireRole("admin");
  const { id } = await props.params;

  const [product, categories] = await Promise.all([
    db.products.findUnique({
      where: { id: BigInt(id) },
      select: {
        id: true,
        name: true,
        price: true,
        stock: true,
        unit: true,
        category_id: true,
        image: true,
        product_units: {
          orderBy: { factor: "asc" },
          select: { id: true, label: true, factor: true, price: true, is_default: true },
        },
      },
    }),
    db.categories.findMany({
      orderBy: [{ sort_order: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  if (!product) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">Edit produk</h2>
        <p className="mt-1 text-sm text-ink-muted">Ubah data {product.name}.</p>
      </div>
      <ProductForm
        mode="edit"
        categories={categories.map((c) => ({ id: String(c.id), name: c.name }))}
        product={{
          id: String(product.id),
          name: product.name,
          price: product.price,
          stock: product.stock,
          unit: product.unit,
          category_id: product.category_id ? String(product.category_id) : "",
          image: product.image,
          units: product.product_units.map((u) => ({
            id: Number(u.id),
            label: u.label,
            factor: u.factor,
            price: u.price,
            isDefault: u.is_default,
          })),
        }}
      />
    </div>
  );
}
