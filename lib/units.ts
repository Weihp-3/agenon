/**
 * Sellable units per product. Stock stays in the product's base unit
 * (butir, gram, ml...); a unit is a label plus how many base units it
 * contains. Example for eggs: "1/4 kg" = 4 butir, "1/2 kg" = 8 butir.
 */
export type UnitDraft = {
  id?: number;
  label: string;
  factor: number;
  price: number;
  isDefault?: boolean;
};

export const MAX_UNITS = 20;
export const MAX_UNIT_LABEL = 50;

export function stockDelta(quantity: number, factor: number): number {
  return quantity * factor;
}

/** Base stock needed per product, summing every sold line of that product. */
export function totalStockRequired(
  lines: Array<{ productId: number; quantity: number; factor: number }>,
): Map<number, number> {
  const totals = new Map<number, number>();
  for (const line of lines) {
    totals.set(
      line.productId,
      (totals.get(line.productId) ?? 0) + stockDelta(line.quantity, line.factor),
    );
  }
  return totals;
}

export function validateUnits(units: UnitDraft[]): string | null {
  if (units.length > MAX_UNITS) return `Maksimal ${MAX_UNITS} satuan per produk.`;

  const seen = new Set<string>();
  for (const unit of units) {
    const label = unit.label.trim();
    if (!label) return "Label satuan wajib diisi.";
    if (label.length > MAX_UNIT_LABEL) {
      return `Label satuan maksimal ${MAX_UNIT_LABEL} karakter.`;
    }
    if (seen.has(label.toLowerCase())) return `Label satuan dobel: ${label}.`;
    seen.add(label.toLowerCase());

    if (!Number.isInteger(unit.factor) || unit.factor < 1) {
      return `Isi satuan ${label} harus bilangan bulat minimal 1.`;
    }
    if (!Number.isInteger(unit.price) || unit.price < 0) {
      return `Harga satuan ${label} tidak valid.`;
    }
  }
  return null;
}

/** Exactly one default unit; the first one wins when none or several are marked. */
export function normalizeUnits(units: UnitDraft[]): UnitDraft[] {
  const defaultIndex = Math.max(0, units.findIndex((unit) => unit.isDefault));
  return units.map((unit, index) => ({ ...unit, isDefault: index === defaultIndex }));
}

/**
 * Reads the repeated form fields of the product form. Empty label rows are
 * dropped; numbers are kept as-is so validateUnits reports them.
 */
export function unitsFromEntries(
  labels: string[],
  factors: string[],
  prices: string[],
  defaultIndex: number,
  ids: string[] = [],
): UnitDraft[] {
  const count = Math.max(labels.length, factors.length, prices.length, ids.length);
  const units: UnitDraft[] = [];

  for (let i = 0; i < count; i += 1) {
    const label = (labels[i] ?? "").trim();
    if (!label) continue;

    const rawId = Number(ids[i]);
    units.push({
      ...(Number.isInteger(rawId) && rawId > 0 ? { id: rawId } : {}),
      label,
      factor: Number(factors[i] ?? 0),
      price: Number(prices[i] ?? 0),
      isDefault: i === defaultIndex,
    });
  }

  return normalizeUnits(units);
}
