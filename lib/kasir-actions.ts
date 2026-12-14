"use server";

import { db } from "./db";
import { requireRole } from "./auth";
import { itemRows, lineSummary, resolveSaleLines, type SaleItemInput } from "./sale-lines";
import { totalStockRequired } from "./units";

type KasirPayment = "cash" | "qris" | "transfer";

/**
 * Direct counter sale by an admin. Mirrors the customer checkout in
 * student-actions.ts, but the transaction is recorded under the selling
 * admin, completes immediately (selesai, no pickup code), and decrements
 * stock atomically in the product's base unit.
 */
export async function createKasirTransaction(input: {
  items: SaleItemInput[];
  payment_method: KasirPayment;
  customer_name?: string;
  is_kasbon?: boolean;
  note?: string;
}) {
  const admin = await requireRole("admin");
  const { items, payment_method } = input;

  if (!["cash", "qris", "transfer"].includes(payment_method)) {
    return { success: false, message: "Metode pembayaran tidak valid." };
  }

  const resolved = await resolveSaleLines(items);
  if (!resolved.ok) return { success: false, message: resolved.message };
  const { lines, total } = resolved;

  const customerName = input.customer_name?.trim().slice(0, 255) || "Pembeli langsung";
  const isKasbon = Boolean(input.is_kasbon);

  try {
    const created = await db.$transaction(async (tx) => {
      const created = await tx.transactions.create({
        data: {
          user_id: BigInt(admin.id),
          total_price: total,
          payment_method,
          status: "selesai",
          customer_name: customerName,
          picked_up_at: new Date(),
        },
      });

      await tx.transaction_items.createMany({ data: itemRows(created.id, lines) });

      const required = totalStockRequired(
        lines.map((line) => ({
          productId: line.product_id,
          quantity: line.quantity,
          factor: line.unit_factor,
        })),
      );
      for (const [productId, needed] of required) {
        const affected = await tx.$executeRaw`
          UPDATE products
          SET stock = stock - ${needed}
          WHERE id = ${BigInt(productId)} AND stock >= ${needed}
        `;
        if (affected !== 1) throw new Error("Stok tidak mencukupi.");
      }

      if (isKasbon) {
        await tx.debts.create({
          data: {
            transaction_id: created.id,
            customer_name: customerName,
            amount: total,
            note: input.note?.trim().slice(0, 1000) || null,
          },
        });
      }

      await tx.audit_logs.create({
        data: {
          user_id: BigInt(admin.id),
          action: "kasir_create",
          model_type: "transactions",
          model_id: created.id,
          after_values: {
            id: String(created.id),
            status: created.status,
            total_price: created.total_price,
            payment_method: created.payment_method,
            customer_name: customerName,
            is_kasbon: isKasbon,
          },
          description: `Transaksi kasir oleh ${admin.name}, total Rp ${total.toLocaleString("id-ID")}${isKasbon ? " (kasbon)" : ""}.`,
        },
      });

      return created;
    });

    return {
      success: true,
      message: isKasbon ? "Transaksi kasbon dicatat." : "Transaksi kasir berhasil.",
      transaction_id: String(created.id),
      receipt_url: `/transactions/${created.id}/receipt`,
      total_price: created.total_price,
      summary: lineSummary(lines),
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Gagal memproses transaksi.",
    };
  }
}
