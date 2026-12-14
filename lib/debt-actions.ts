"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "./auth";
import { db } from "./db";

/** Mark a kasbon as fully paid. Only an admin can settle a debt. */
export async function payDebtAction(id: string): Promise<void> {
  const admin = await requireRole("admin");
  const debt = await db.debts.findUnique({ where: { id: BigInt(id) } });
  if (!debt || debt.status === "paid") {
    revalidatePath("/kasbon");
    return;
  }

  await db.$transaction(async (tx) => {
    await tx.debts.update({
      where: { id: debt.id },
      data: { status: "paid", paid_amount: debt.amount, paid_at: new Date() },
    });

    await tx.audit_logs.create({
      data: {
        user_id: BigInt(admin.id),
        action: "kasbon_paid",
        model_type: "debts",
        model_id: debt.id,
        description: `Kasbon ${debt.customer_name} sebesar Rp ${debt.amount.toLocaleString("id-ID")} dilunasi oleh ${admin.name}.`,
      },
    });
  });

  revalidatePath("/kasbon");
}
