import { unstable_cache } from "next/cache";
import type { Prisma } from "@prisma/client";

import { db } from "./db";

/** Invalidated by product mutations in lib/product-actions.ts. */
export const CATALOG_TAG = "catalog-products";
export const CATALOG_LIMIT = 500;
const REVALIDATE_SECONDS = 300;

// Literal select fields (not a wide productsFindManyArgs) so Prisma narrows
// the result type to exactly what the catalog pages render.
type CatalogQueryArgs = {
  where: Prisma.productsWhereInput;
  orderBy: Prisma.productsOrderByWithRelationInput[];
  select: {
    id: true;
    name: true;
    price: true;
    stock: true;
    unit: true;
    categories: { select: { name: true; icon: true } };
    image: true;
  };
  take: number;
};

export function catalogQueryArgs(): CatalogQueryArgs {
  return {
    where: { deleted_at: null, stock: { gt: 0 } },
    orderBy: [{ category_id: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      price: true,
      stock: true,
      unit: true,
      categories: { select: { name: true, icon: true } },
      image: true,
    },
    take: CATALOG_LIMIT,
  };
}

/**
 * Cached for five minutes and tagged so admin product edits can invalidate it.
 * Never read request data here — pass it as an argument instead.
 */
export const getCatalogProducts = unstable_cache(
  async () => db.products.findMany(catalogQueryArgs()),
  ["public-catalog"],
  { tags: [CATALOG_TAG], revalidate: REVALIDATE_SECONDS },
);
