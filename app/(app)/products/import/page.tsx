import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ProductImportClient } from "@/components/product-import-client";

export default async function ProductImportPage() {
  await requireRole("admin");

  const existing = await db.products.findMany({
    where: { deleted_at: null },
    select: { name: true },
  });

  return (
    <ProductImportClient existingNames={existing.map((p) => p.name)} />
  );
}
