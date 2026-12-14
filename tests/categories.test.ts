import { describe, expect, test } from "bun:test";

import { CATEGORY_ICONS, isCategoryIcon } from "@/lib/categories";
import { ICON_KEYS } from "@/components/icon";

describe("category icons", () => {
  test("every offered icon exists in the icon set", () => {
    const missing = CATEGORY_ICONS.filter((name) => !ICON_KEYS.includes(name));
    expect(missing).toEqual([]);
  });

  test("offers food and drink choices for a warung", () => {
    for (const name of ["egg", "milk", "coffee", "wheat", "cup-soda"]) {
      expect(CATEGORY_ICONS).toContain(name as (typeof CATEGORY_ICONS)[number]);
    }
  });

  test("rejects unknown icon names", () => {
    expect(isCategoryIcon("egg")).toBe(true);
    expect(isCategoryIcon("rocket")).toBe(false);
  });
});
