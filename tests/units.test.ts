import { describe, expect, test } from "bun:test";

import { MAX_UNITS, normalizeUnits, stockDelta, totalStockRequired, unitsFromEntries, validateUnits } from "@/lib/units";

describe("stockDelta", () => {
  test("multiplies sold units by the conversion factor", () => {
    expect(stockDelta(1, 4)).toBe(4); // 1/4 kg telur = 4 butir
    expect(stockDelta(2, 8)).toBe(16); // 2 × 1/2 kg = 16 butir
  });
});

describe("totalStockRequired", () => {
  test("sums base stock across lines of the same product", () => {
    const totals = totalStockRequired([
      { productId: 1, quantity: 2, factor: 4 },
      { productId: 1, quantity: 1, factor: 8 },
      { productId: 2, quantity: 1, factor: 1 },
    ]);

    expect(totals).toEqual(
      new Map([
        [1, 16],
        [2, 1],
      ]),
    );
  });
});

describe("validateUnits", () => {
  test("accepts a product without units", () => {
    expect(validateUnits([])).toBeNull();
  });

  test("accepts a healthy unit list", () => {
    expect(
      validateUnits([
        { label: "1 butir", factor: 1, price: 2500, isDefault: true },
        { label: "1/4 kg", factor: 4, price: 9000 },
      ]),
    ).toBeNull();
  });

  test("rejects duplicate labels", () => {
    expect(
      validateUnits([
        { label: "1/4 kg", factor: 4, price: 9000 },
        { label: "1/4 kg", factor: 4, price: 9500 },
      ]),
    ).toContain("dobel");
  });

  test("rejects empty labels, non-positive factors and negative prices", () => {
    expect(validateUnits([{ label: " ", factor: 1, price: 1 }])).not.toBeNull();
    expect(validateUnits([{ label: "1 kg", factor: 0, price: 1 }])).not.toBeNull();
    expect(validateUnits([{ label: "1 kg", factor: 1, price: -1 }])).not.toBeNull();
  });

  test("rejects more units than the cap", () => {
    const units = Array.from({ length: MAX_UNITS + 1 }, (_, i) => ({
      label: `unit ${i}`,
      factor: i + 1,
      price: 1000,
    }));
    expect(validateUnits(units)).not.toBeNull();
  });
});

describe("normalizeUnits", () => {
  test("marks the first unit as default when none is", () => {
    const units = normalizeUnits([
      { label: "1/4 kg", factor: 4, price: 9000 },
      { label: "1 kg", factor: 16, price: 34000 },
    ]);
    expect(units.map((u) => u.isDefault)).toEqual([true, false]);
  });

  test("keeps exactly one default when several are marked", () => {
    const units = normalizeUnits([
      { label: "1/4 kg", factor: 4, price: 9000, isDefault: true },
      { label: "1 kg", factor: 16, price: 34000, isDefault: true },
    ]);
    expect(units.filter((u) => u.isDefault)).toHaveLength(1);
    expect(units[0].isDefault).toBe(true);
  });
});

describe("unitsFromEntries", () => {
  test("skips empty rows and keeps the chosen default", () => {
    const units = unitsFromEntries(
      ["1/4 kg", "", "1 kg"],
      ["4", "", "16"],
      ["9000", "", "34000"],
      2,
    );

    expect(units).toHaveLength(2);
    expect(units.map((u) => u.label)).toEqual(["1/4 kg", "1 kg"]);
    expect(units.find((u) => u.isDefault)?.label).toBe("1 kg");
  });

  test("keeps invalid numbers so validateUnits can reject them", () => {
    const units = unitsFromEntries(["1 kg"], ["abc"], ["-5"], 0);

    expect(units[0].factor).toBeNaN();
    expect(validateUnits(units)).not.toBeNull();
  });

  test("carries existing row ids through for updates", () => {
    const units = unitsFromEntries(["1 kg"], ["16"], ["34000"], 0, ["7"]);

    expect(units[0].id).toBe(7);
  });
});
