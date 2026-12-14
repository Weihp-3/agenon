import { describe, expect, test } from "bun:test";

import { CATALOG_LIMIT, catalogQueryArgs } from "@/lib/catalog";

describe("catalogQueryArgs", () => {
  test("only selects available products and caps the row count", () => {
    const args = catalogQueryArgs();

    expect(args.where).toEqual({ deleted_at: null, stock: { gt: 0 } });
    expect(args.take).toBe(CATALOG_LIMIT);
    expect(CATALOG_LIMIT).toBe(500);
  });

  test("sorts by category then name and keeps the response narrow", () => {
    const args = catalogQueryArgs();

    expect(args.orderBy).toEqual([{ category_id: "asc" }, { name: "asc" }]);
    expect(Object.keys(args.select!).sort()).toEqual([
      "categories",
      "id",
      "image",
      "name",
      "price",
      "stock",
      "unit",
    ]);
  });
});
