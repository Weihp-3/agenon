"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Icon } from "@/components/icon";
import { CATEGORY_ICONS } from "@/lib/categories";
import { storeCategory, updateCategory } from "@/lib/category-actions";

export function CategoryForm({
  mode,
  category,
}: {
  mode: "create" | "edit";
  category?: { id: string; name: string; icon: string };
}) {
  const router = useRouter();
  const [icon, setIcon] = useState(category?.icon ?? "box");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = e.currentTarget;
    const formData = new FormData(form);
    const result =
      mode === "create"
        ? await storeCategory(formData)
        : await updateCategory(category!.id, formData);

    if (result.success) {
      setSent(true);
      form.reset();
      setIcon("box");
      router.refresh();
    } else {
      setError(result.error ?? "Gagal menyimpan kategori.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <p className="rounded-md bg-status-danger-soft px-3 py-2 text-sm font-medium text-status-danger-ink">
          {error}
        </p>
      ) : null}

      <div>
        <label htmlFor={mode === "create" ? "category-name" : "category-name-edit"} className="field-label">
          Nama kategori
        </label>
        <input
          id={mode === "create" ? "category-name" : "category-name-edit"}
          name="name"
          type="text"
          required
          maxLength={255}
          defaultValue={category?.name}
          className="field"
          placeholder="Contoh: Telur & Susu"
        />
      </div>

      <div>
        <p className="field-label">Ikon</p>
        <input type="hidden" name="icon" value={icon} />
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_ICONS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setIcon(name)}
              aria-label={`Ikon ${name}`}
              aria-pressed={icon === name}
              className={`flex h-10 w-10 items-center justify-center rounded-md border transition-colors ${
                icon === name
                  ? "border-brand bg-brand-soft text-brand-soft-ink"
                  : "border-ink/10 text-ink-muted hover:bg-ink/5 hover:text-ink"
              }`}
            >
              <Icon name={name} className="h-5 w-5" />
            </button>
          ))}
        </div>
      </div>

      <button type="submit" disabled={loading} className="btn btn-brand">
        <Icon name={mode === "create" ? "plus" : "check"} className="h-4 w-4" />
        {loading ? "Menyimpan..." : mode === "create" ? "Tambah kategori" : "Simpan perubahan"}
      </button>
      {sent ? <p className="text-sm font-medium text-status-ok-ink">Tersimpan.</p> : null}
    </form>
  );
}
