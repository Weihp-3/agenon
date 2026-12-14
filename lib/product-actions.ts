"use server";

import { randomUUID } from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { del, put } from "@vercel/blob";
import { CATALOG_TAG } from "./catalog";
import { db } from "./db";
import { requireRole } from "./auth";
import { unitsFromEntries, validateUnits } from "./units";

function parseCategoryId(value: FormDataEntryValue | null): bigint | null {
  const raw = String(value ?? "").trim();
  return /^\d+$/.test(raw) ? BigInt(raw) : null;
}

function readBaseUnit(formData: FormData): string {
  return String(formData.get("unit") ?? "").trim().slice(0, 20) || "pcs";
}

function readUnits(formData: FormData) {
  return unitsFromEntries(
    formData.getAll("unit_label") as string[],
    formData.getAll("unit_factor") as string[],
    formData.getAll("unit_price") as string[],
    Number(formData.get("unit_default") ?? 0),
    formData.getAll("unit_id") as string[],
  );
}

function defaultUnitPrice(units: ReturnType<typeof readUnits>, fallback: number): number {
  return units.find((unit) => unit.isDefault)?.price ?? fallback;
}

function refreshCatalog() {
  revalidateTag(CATALOG_TAG, { expire: 0 });
  revalidatePath("/produk");
}

function getExt(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot >= 0 ? filename.slice(dot) : "";
}

async function storeImage(image: File): Promise<string> {
  const blob = await put(`${randomUUID()}${getExt(image.name)}`, image, {
    access: "public",
    contentType: image.type,
  });
  return blob.url;
}

async function removeImage(url: string | null | undefined) {
  if (!url || !url.startsWith("https://") || !url.includes("blob.vercel-storage.com")) return;
  try {
    await del(url);
  } catch (error) {
    console.error("Gagal menghapus gambar lama", error);
  }
}

export async function storeProduct(formData: FormData) {
  await requireRole("admin");
  const name = String(formData.get("name") ?? "").trim();
  const price = formData.get("price");
  const stock = formData.get("stock");
  const categoryId = parseCategoryId(formData.get("category_id"));
  const unit = readBaseUnit(formData);
  const units = readUnits(formData);
  const image = formData.get("image") as File | null;

  if (!name) {
    return { success: false, error: "Nama produk wajib diisi." };
  }

  const unitError = validateUnits(units);
  if (unitError) {
    return { success: false, error: unitError };
  }

  const priceNum = Number(price);
  if (!Number.isFinite(priceNum) || priceNum < 0) {
    return { success: false, error: "Harga wajib berupa angka." };
  }

  const stockNum = Number(stock);
  if (!Number.isFinite(stockNum) || stockNum < 0) {
    return { success: false, error: "Stok wajib berupa angka." };
  }

  let imageUrl: string | null = null;

  if (image && image.size > 0) {
    const allowedMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedMimes.includes(image.type)) {
      return { success: false, error: "Format gambar wajib JPG, PNG, atau WEBP." };
    }
    if (image.size > 2048 * 1024) {
      return { success: false, error: "Ukuran gambar maksimal 2MB." };
    }
    imageUrl = await storeImage(image);
  }

  await db.products.create({
    data: {
      name,
      price: defaultUnitPrice(units, priceNum),
      stock: stockNum,
      unit,
      category_id: categoryId,
      ...(imageUrl ? { image: imageUrl } : {}),
      product_units: {
        create: units.map((entry) => ({
          label: entry.label,
          factor: entry.factor,
          price: entry.price,
          is_default: Boolean(entry.isDefault),
        })),
      },
    },
  });
  refreshCatalog();

  return {
    success: true,
    message: "Produk berhasil ditambahkan",
  };
}

export async function updateProduct(id: string, formData: FormData) {
  await requireRole("admin");
  const name = String(formData.get("name") ?? "").trim();
  const price = formData.get("price");
  const stock = formData.get("stock");
  const categoryId = parseCategoryId(formData.get("category_id"));
  const unit = readBaseUnit(formData);
  const units = readUnits(formData);
  const image = formData.get("image") as File | null;

  if (!name) {
    return { success: false, error: "Nama produk wajib diisi." };
  }

  const unitError = validateUnits(units);
  if (unitError) {
    return { success: false, error: unitError };
  }

  const priceNum = Number(price);
  if (!Number.isFinite(priceNum) || priceNum < 0) {
    return { success: false, error: "Harga wajib berupa angka." };
  }

  const stockNum = Number(stock);
  if (!Number.isFinite(stockNum) || stockNum < 0) {
    return { success: false, error: "Stok wajib berupa angka." };
  }

  const product = await db.products.findUnique({ where: { id: Number(id) } });
  if (!product) {
    return { success: false, error: "Produk tidak ditemukan." };
  }

  let imageUrl = product.image;

  if (image && image.size > 0) {
    const allowedMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedMimes.includes(image.type)) {
      return { success: false, error: "Format gambar wajib JPG, PNG, atau WEBP." };
    }
    if (image.size > 2048 * 1024) {
      return { success: false, error: "Ukuran gambar maksimal 2MB." };
    }
    imageUrl = await storeImage(image);
    await removeImage(product.image);
  }

  await db.$transaction(async (tx) => {
    await tx.products.update({
      where: { id: Number(id) },
      data: {
        name,
        price: defaultUnitPrice(units, priceNum),
        stock: stockNum,
        unit,
        category_id: categoryId,
        image: imageUrl,
      },
    });

    const kept: bigint[] = [];
    for (const entry of units) {
      if (entry.id) {
        const row = await tx.product_units.update({
          where: { id: BigInt(entry.id) },
          data: {
            label: entry.label,
            factor: entry.factor,
            price: entry.price,
            is_default: Boolean(entry.isDefault),
          },
        });
        kept.push(row.id);
      } else {
        const row = await tx.product_units.create({
          data: {
            product_id: BigInt(id),
            label: entry.label,
            factor: entry.factor,
            price: entry.price,
            is_default: Boolean(entry.isDefault),
          },
        });
        kept.push(row.id);
      }
    }

    await tx.product_units.deleteMany({
      where: { product_id: BigInt(id), id: { notIn: kept } },
    });
  });
  refreshCatalog();

  return {
    success: true,
    message: "Produk berhasil diupdate",
  };
}

export async function destroyProduct(id: string): Promise<void> {
  await requireRole("admin");
  const product = await db.products.findUnique({ where: { id: BigInt(id) } });
  if (!product) {
    redirect("/products?flash=error&msg=Produk+tidak+ditemukan.");
  }

  await db.products.delete({ where: { id: BigInt(id) } });
  await removeImage(product.image);
  refreshCatalog();

  redirect("/products?flash=success&msg=Produk+berhasil+dihapus.");
}

export type ImportProductRow = {
  name: string;
  price: number;
  stock: number;
  category?: string | null;
};

export type ImportRowFailure = { index: number; name: string; error: string };

/**
 * Bulk import products from a spreadsheet. Rows are matched by exact name:
 * an existing product gets its price/stock (and category, when given)
 * updated, a new name is created. Invalid rows are reported, not imported.
 */
export async function importProductsAction(rows: ImportProductRow[]) {
  const admin = await requireRole("admin");

  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      success: false,
      message: "Tidak ada baris untuk diimport.",
      created: 0,
      updated: 0,
      failed: [] as ImportRowFailure[],
    };
  }
  if (rows.length > 1000) {
    return {
      success: false,
      message: "Maksimal 1000 baris per import.",
      created: 0,
      updated: 0,
      failed: [] as ImportRowFailure[],
    };
  }

  const failed: ImportRowFailure[] = [];
  const valid: Array<{ index: number } & ImportProductRow> = [];

  rows.forEach((row, i) => {
    const name = typeof row?.name === "string" ? row.name.trim() : "";
    if (!name) {
      failed.push({ index: i, name: "", error: "Nama produk kosong." });
      return;
    }
    if (name.length > 255) {
      failed.push({ index: i, name, error: "Nama produk lebih dari 255 karakter." });
      return;
    }
    if (!Number.isInteger(row.price) || row.price < 0) {
      failed.push({ index: i, name, error: "Harga harus bilangan bulat ≥ 0." });
      return;
    }
    if (!Number.isInteger(row.stock) || row.stock < 0) {
      failed.push({ index: i, name, error: "Stok harus bilangan bulat ≥ 0." });
      return;
    }
    const category =
      typeof row.category === "string" && row.category.trim()
        ? row.category.trim().slice(0, 255)
        : null;
    valid.push({ index: i, name, price: row.price, stock: row.stock, category });
  });

  if (valid.length === 0) {
    return {
      success: false,
      message: "Tidak ada baris valid untuk diimport.",
      created: 0,
      updated: 0,
      failed,
    };
  }

  let created = 0;
  let updated = 0;

  await db.$transaction(async (tx) => {
    for (const row of valid) {
      const existing = await tx.products.findFirst({
        where: { name: row.name, deleted_at: null },
        orderBy: { id: "asc" },
        select: { id: true },
      });

      let categoryId: bigint | null = null;
      if (row.category) {
        const category = await tx.categories.upsert({
          where: { name: row.category },
          update: {},
          create: { name: row.category },
        });
        categoryId = category.id;
      }

      if (existing) {
        await tx.products.update({
          where: { id: existing.id },
          data: {
            price: row.price,
            stock: row.stock,
            ...(categoryId ? { category_id: categoryId } : {}),
          },
        });
        updated += 1;
      } else {
        await tx.products.create({
          data: {
            name: row.name,
            price: row.price,
            stock: row.stock,
            category_id: categoryId,
          },
        });
        created += 1;
      }
    }

    await tx.audit_logs.create({
      data: {
        user_id: BigInt(admin.id),
        action: "product_import",
        model_type: "products",
        model_id: BigInt(0),
        after_values: { created, updated, failed: failed.length },
        description: `Import produk oleh ${admin.name}: ${created} baru, ${updated} diperbarui, ${failed.length} gagal.`,
      },
    });
  });

  refreshCatalog();

  return {
    success: true,
    message: `Import selesai: ${created} produk baru, ${updated} diperbarui, ${failed.length} gagal.`,
    created,
    updated,
    failed,
  };
}
