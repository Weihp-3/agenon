"use server";

import { db } from "./db";
import { requireRole } from "./auth";

type CartLine = { id: number; qty: number };
type KasirPayment = "cash" | "qris" | "transfer";

/**
 * Direct counter sale by an admin. Mirrors the customer checkout in
 * student-actions.ts, but the transaction is recorded under the selling
 * admin, completes immediately (selesai, no pickup code), and decrements
 * stock atomically.
 */
export async function createKasirTransaction(input: {
  items: CartLine[];
  payment_method: KasirPayment;
  customer_name?: string;
}) {
  const admin = await requireRole("admin");
  const { items, payment_method } = input;

  if (!items || items.length === 0) {
    return { success: false, message: "Keranjang kosong." };
  }
  if (!["cash", "qris", "transfer"].includes(payment_method)) {
    return { success: false, message: "Metode pembayaran tidak valid." };
  }

  const merged = new Map<number, number>();
  for (const item of items) {
    if (!Number.isInteger(item.qty) || item.qty < 1) {
      return { success: false, message: "Jumlah tidak valid." };
    }
    const totalQty = (merged.get(item.id) ?? 0) + item.qty;
    if (totalQty > 999) {
      return { success: false, message: "Jumlah tidak valid." };
    }
    merged.set(item.id, totalQty);
  }

  const productIds = [...merged.keys()];
  const products = await db.products.findMany({
    where: { id: { in: productIds }, deleted_at: null },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: Array<{
    product_id: number;
    quantity: number;
    price: number;
    subtotal: number;
    name: string;
  }> = [];

  for (const [productId, qty] of merged) {
    const product = byId.get(BigInt(productId));
    if (!product) return { success: false, message: "Produk tidak ditemukan." };
    if (product.stock < qty) {
      return { success: false, message: `Stok ${product.name} tidak mencukupi.` };
    }
    lines.push({
      product_id: Number(product.id),
      quantity: qty,
      price: product.price,
      subtotal: product.price * qty,
      name: product.name,
    });
  }

  const total = lines.reduce((sum, l) => sum + l.subtotal, 0);
  const customerName = input.customer_name?.trim().slice(0, 255) || "Pembeli langsung";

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

      await tx.transaction_items.createMany({
        data: lines.map((l) => ({
          transaction_id: created.id,
          product_id: BigInt(l.product_id),
          quantity: l.quantity,
          price: l.price,
          subtotal: l.subtotal,
        })),
      });

      for (const line of lines) {
        const affected = await tx.$executeRaw`
          UPDATE products
          SET stock = stock - ${line.quantity}
          WHERE id = ${BigInt(line.product_id)} AND stock >= ${line.quantity}
        `;
        if (affected !== 1) {
          throw new Error(`Stok ${line.name} tidak mencukupi.`);
        }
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
          },
          description: `Transaksi kasir oleh ${admin.name}, total Rp ${total.toLocaleString("id-ID")}`,
        },
      });

      return created;
    });

    return {
      success: true,
      message: "Transaksi kasir berhasil.",
      transaction_id: String(created.id),
      receipt_url: `/transactions/${created.id}/receipt`,
      total_price: created.total_price,
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Gagal memproses transaksi.",
    };
  }
}
