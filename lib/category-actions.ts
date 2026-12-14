"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";

import { CATALOG_TAG } from "./catalog";
import { isCategoryIcon } from "./categories";
import { requireRole } from "./auth";
import { db } from "./db";

function refreshCategories() {
  revalidateTag(CATALOG_TAG, { expire: 0 });
  revalidatePath("/categories");
  revalidatePath("/products");
  revalidatePath("/produk");
}

function readFields(formData: FormData): { name: string; icon: string } | { error: string } {
  const name = String(formData.get("name") ?? "").trim();
  const rawIcon = String(formData.get("icon") ?? "box");
  if (!name) return { error: "Nama kategori wajib diisi." };
  if (name.length > 255) return { error: "Nama kategori maksimal 255 karakter." };
  return { name, icon: isCategoryIcon(rawIcon) ? rawIcon : "box" };
}

export async function storeCategory(formData: FormData) {
  await requireRole("admin");
  const fields = readFields(formData);
  if ("error" in fields) {
    return { success: false, error: fields.error };
  }

  const existing = await db.categories.findUnique({ where: { name: fields.name } });
  if (existing) {
    return { success: false, error: "Kategori dengan nama itu sudah ada." };
  }

  await db.categories.create({ data: { name: fields.name, icon: fields.icon } });
  refreshCategories();
  return { success: true, message: "Kategori berhasil ditambahkan." };
}

export async function updateCategory(id: string, formData: FormData) {
  await requireRole("admin");
  const fields = readFields(formData);
  if ("error" in fields) {
    return { success: false, error: fields.error };
  }

  const existing = await db.categories.findFirst({
    where: { name: fields.name, id: { not: BigInt(id) } },
  });
  if (existing) {
    return { success: false, error: "Kategori dengan nama itu sudah ada." };
  }

  await db.categories.update({
    where: { id: BigInt(id) },
    data: { name: fields.name, icon: fields.icon },
  });
  refreshCategories();
  return { success: true, message: "Kategori berhasil diperbarui." };
}

export async function destroyCategory(id: string): Promise<void> {
  await requireRole("admin");

  const productCount = await db.products.count({ where: { category_id: BigInt(id) } });
  if (productCount > 0) {
    redirect(
      `/categories?flash=error&msg=${encodeURIComponent(
        "Kategori masih dipakai produk. Pindahkan produknya dulu.",
      )}`,
    );
  }

  await db.categories.delete({ where: { id: BigInt(id) } });
  refreshCategories();
  redirect("/categories?flash=success&msg=Kategori+berhasil+dihapus.");
}
