"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { storeProduct, updateProduct } from "@/lib/product-actions";

type ActionResult = { success: boolean; message?: string; error?: string };

type UnitRow = { id?: number; label: string; factor: string; price: string };

export function ProductForm({
  mode,
  categories,
  defaultCategoryId,
  product,
}: {
  mode: "create" | "edit";
  categories: Array<{ id: string; name: string }>;
  defaultCategoryId?: string;
  product?: {
    id: string;
    name: string;
    price: number;
    stock: number;
    unit: string;
    category_id: string;
    image: string | null;
    units: Array<{ id: number; label: string; factor: number; price: number; isDefault: boolean }>;
  };
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(product?.image ?? null);
  const [units, setUnits] = useState<UnitRow[]>(
    (product?.units ?? []).map((u) => ({
      id: u.id,
      label: u.label,
      factor: String(u.factor),
      price: String(u.price),
    })),
  );
  const [defaultIndex, setDefaultIndex] = useState(
    Math.max(0, product?.units.findIndex((u) => u.isDefault) ?? 0),
  );

  function updateUnit(index: number, patch: Partial<UnitRow>) {
    setUnits((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function removeUnit(index: number) {
    setUnits((rows) => rows.filter((_, i) => i !== index));
    setDefaultIndex((current) => (current === index ? 0 : current > index ? current - 1 : current));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const fd = new FormData(e.currentTarget);
    const result: ActionResult =
      mode === "create"
        ? await storeProduct(fd)
        : await updateProduct(product!.id, fd);

    if (result.success) {
      router.push("/products?flash=success&msg=" + encodeURIComponent(result.message ?? "Berhasil."));
      router.refresh();
    } else {
      setError(result.error ?? "Gagal menyimpan produk.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-ink/10 bg-surface-raised p-5">
      {error ? (
        <p className="rounded-md bg-status-danger-soft px-3 py-2 text-sm font-medium text-status-danger-ink">
          {error}
        </p>
      ) : null}

      <div>
        <label htmlFor="name" className="field-label">Nama produk</label>
        <input
          id="name"
          name="name"
          type="text"
          required
          defaultValue={product?.name}
          className="field"
          placeholder="Contoh: Telur ayam"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="price" className="field-label">Harga jual (Rp)</label>
          <input
            id="price"
            name="price"
            type="number"
            min="0"
            step="1"
            required
            defaultValue={product?.price}
            className="field tabular"
            placeholder="Contoh: 30000"
          />
          <p className="field-help">Dipakai bila produk tidak punya satuan jual.</p>
        </div>
        <div>
          <label htmlFor="stock" className="field-label">Stok</label>
          <input
            id="stock"
            name="stock"
            type="number"
            min="0"
            step="1"
            required
            defaultValue={product?.stock}
            className="field tabular"
            placeholder="Contoh: 120"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="unit" className="field-label">Satuan dasar stok</label>
          <input
            id="unit"
            name="unit"
            type="text"
            maxLength={20}
            defaultValue={product?.unit ?? "pcs"}
            className="field"
            placeholder="butir / gram / ml / pcs"
          />
          <p className="field-help">Stok di atas dihitung dalam satuan ini.</p>
        </div>
        <div>
          <label htmlFor="category_id" className="field-label">Kategori</label>
          <div className="flex gap-2">
            <select
              id="category_id"
              name="category_id"
              defaultValue={product?.category_id ?? defaultCategoryId ?? ""}
              className="field"
            >
              <option value="">Tanpa kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <Link
              href="/categories"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-ink/15 text-ink-muted hover:bg-ink/5 hover:text-ink"
              aria-label="Kelola kategori"
            >
              <Icon name="tag" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      <fieldset className="rounded-lg border border-ink/10 p-4">
        <legend className="px-1 text-sm font-semibold text-ink">Satuan jual (opsional)</legend>
        <p className="field-help mb-3">
          Contoh telur: stok 120 butir, satuan <strong>1/4 kg</strong> isi 4, <strong>1/2 kg</strong> isi 8,
          <strong> 1 kg</strong> isi 16. Harga tiap satuan bebas.
        </p>

        {units.length === 0 ? (
          <p className="text-sm text-ink-muted">Belum ada satuan. Produk dijual per satuan dasar.</p>
        ) : (
          <div className="space-y-2">
            <div className="hidden gap-2 text-xs font-semibold text-ink-subtle sm:grid sm:grid-cols-[1fr_5rem_7rem_3rem_3rem]">
              <span>Label</span>
              <span>Isi</span>
              <span>Harga (Rp)</span>
              <span>Default</span>
              <span />
            </div>
            {units.map((unit, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[1fr_5rem_7rem_3rem_3rem] sm:items-center">
                <input type="hidden" name="unit_id" value={unit.id ?? ""} />
                <input
                  name="unit_label"
                  value={unit.label}
                  onChange={(e) => updateUnit(index, { label: e.target.value })}
                  className="field py-2 text-sm"
                  placeholder="1/2 kg"
                  aria-label={`Label satuan ${index + 1}`}
                />
                <input
                  name="unit_factor"
                  type="number"
                  min="1"
                  step="1"
                  value={unit.factor}
                  onChange={(e) => updateUnit(index, { factor: e.target.value })}
                  className="field tabular py-2 text-sm"
                  aria-label={`Isi satuan ${index + 1} dalam satuan dasar`}
                />
                <input
                  name="unit_price"
                  type="number"
                  min="0"
                  step="1"
                  value={unit.price}
                  onChange={(e) => updateUnit(index, { price: e.target.value })}
                  className="field tabular py-2 text-sm"
                  aria-label={`Harga satuan ${index + 1}`}
                />
                <label className="flex items-center justify-center gap-1 text-xs text-ink-muted">
                  <input
                    type="radio"
                    name="unit_default"
                    value={index}
                    checked={defaultIndex === index}
                    onChange={() => setDefaultIndex(index)}
                  />
                  Default
                </label>
                <button
                  type="button"
                  onClick={() => removeUnit(index)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-status-danger-soft hover:text-status-danger-ink"
                  aria-label={`Hapus satuan ${index + 1}`}
                >
                  <Icon name="trash" className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setUnits((rows) => [...rows, { label: "", factor: "1", price: "" }])}
          className="btn btn-outline btn-sm mt-3"
        >
          <Icon name="plus" className="h-4 w-4" />
          Tambah satuan
        </button>
      </fieldset>

      <div>
        <label htmlFor="image" className="field-label">Gambar produk</label>
        <input
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            setPreview(file ? URL.createObjectURL(file) : (product?.image ?? null));
          }}
          className="field"
        />
        <p className="field-help">JPG, PNG, atau WEBP. Maksimal 2MB.</p>
        {preview ? (
          <div className="relative mt-3 h-32 w-32 overflow-hidden rounded-lg border border-ink/10 bg-surface-sunken">
            <Image src={preview} alt="Pratinjau gambar" fill className="object-cover" sizes="128px" unoptimized />
          </div>
        ) : null}
      </div>

      <button type="submit" disabled={loading} className="btn btn-brand">
        <Icon name="check" className="h-4 w-4" />
        {loading ? "Menyimpan..." : mode === "create" ? "Simpan produk" : "Simpan perubahan"}
      </button>
    </form>
  );
}
