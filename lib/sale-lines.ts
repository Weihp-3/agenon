import type { Prisma } from "@prisma/client";

import { db } from "./db";
import { totalStockRequired } from "./units";

export type SaleItemInput = { id: number; qty: number; unit_id?: number | null };

export type ResolvedLine = {
  product_id: number;
  unit_id: number | null;
  unit_label: string | null;
  unit_factor: number;
  quantity: number;
  price: number;
  subtotal: number;
  name: string;
};

type Client = Prisma.TransactionClient | typeof db;

export type ResolveResult =
  | { ok: true; lines: ResolvedLine[]; total: number }
  | { ok: false; message: string };

function lineKey(id: number, unitId: number | null): string {
  return `${id}:${unitId ?? 0}`;
}

/**
 * Turns client cart lines into trusted sale lines: prices, unit factors and
 * stock limits always come from the database, never from the browser.
 */
export async function resolveSaleLines(
  items: SaleItemInput[],
  client: Client = db,
): Promise<ResolveResult> {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, message: "Keranjang kosong." };
  }

  const merged = new Map<string, { id: number; unitId: number | null; qty: number }>();
  for (const item of items) {
    if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 999) {
      return { ok: false, message: "Jumlah tidak valid." };
    }
    const unitId = item.unit_id ?? null;
    const key = lineKey(item.id, unitId);
    const current = merged.get(key);
    const qty = (current?.qty ?? 0) + item.qty;
    if (qty > 999) return { ok: false, message: "Jumlah tidak valid." };
    merged.set(key, { id: item.id, unitId, qty });
  }

  const productIds = [...new Set([...merged.values()].map((line) => line.id))];
  const products = await client.products.findMany({
    where: { id: { in: productIds.map(BigInt) }, deleted_at: null },
    include: { product_units: true },
  });
  const byId = new Map(products.map((product) => [Number(product.id), product]));

  const lines: ResolvedLine[] = [];
  for (const line of merged.values()) {
    const product = byId.get(line.id);
    if (!product) return { ok: false, message: "Produk tidak ditemukan." };

    const unit = line.unitId === null
      ? null
      : product.product_units.find((entry) => Number(entry.id) === line.unitId);
    if (line.unitId !== null && !unit) {
      return { ok: false, message: `Satuan untuk ${product.name} tidak ditemukan.` };
    }

    const factor = unit?.factor ?? 1;
    const price = unit?.price ?? product.price;

    lines.push({
      product_id: Number(product.id),
      unit_id: unit ? Number(unit.id) : null,
      unit_label: unit?.label ?? null,
      unit_factor: factor,
      quantity: line.qty,
      price,
      subtotal: price * line.qty,
      name: product.name,
    });
  }

  const required = totalStockRequired(
    lines.map((line) => ({
      productId: line.product_id,
      quantity: line.quantity,
      factor: line.unit_factor,
    })),
  );
  for (const [productId, needed] of required) {
    const product = byId.get(productId);
    if (!product) return { ok: false, message: "Produk tidak ditemukan." };
    if (product.stock < needed) {
      return { ok: false, message: `Stok ${product.name} tidak mencukupi.` };
    }
  }

  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
  return { ok: true, lines, total };
}

/** Item rows for transaction_items, including the unit snapshot. */
export function itemRows(transactionId: bigint, lines: ResolvedLine[]) {
  return lines.map((line) => ({
    transaction_id: transactionId,
    product_id: BigInt(line.product_id),
    unit_id: line.unit_id === null ? null : BigInt(line.unit_id),
    unit_label: line.unit_label,
    unit_factor: line.unit_factor,
    quantity: line.quantity,
    price: line.price,
    subtotal: line.subtotal,
  }));
}

export function lineSummary(lines: ResolvedLine[]): string {
  return lines
    .map((line) => `${line.name}${line.unit_label ? ` (${line.unit_label})` : ""} x${line.quantity}`)
    .join(", ");
}
