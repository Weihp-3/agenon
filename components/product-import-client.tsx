"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { Chip } from "@/components/chip";
import { rupiah } from "@/lib/format";
import { importProductsAction, type ImportRowFailure } from "@/lib/product-actions";

type ParsedRow = {
  index: number;
  name: string;
  price: number;
  stock: number;
  category: string | null;
  error: string | null;
};

type ImportResult = {
  created: number;
  updated: number;
  failed: ImportRowFailure[];
  excludedClient: number;
  message: string;
};

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 1000;

const HEADER_ALIASES: Record<string, string> = {
  nama: "name",
  name: "name",
  produk: "name",
  "nama produk": "name",
  harga: "price",
  price: "price",
  stok: "stock",
  stock: "stock",
  kategori: "category",
  category: "category",
};

/** Parse an id-ID-ish spreadsheet number: 15000, 15.000, "Rp 15.000", 15,5. */
function parseIdNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (value == null) return NaN;

  let s = String(value).trim().replace(/rp/gi, "").replace(/\s+/g, "");
  s = s.replace(/[^0-9,.\-]/g, "");
  if (!s || s === "-") return NaN;

  if (s.includes(",") && s.includes(".")) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (s.includes(",")) {
    s = /^-\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  } else if (s.includes(".") && /^-\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, "");
  }

  return Number(s);
}

function rowError(name: string, price: number, stock: number): string | null {
  if (!name) return "Nama produk kosong.";
  if (name.length > 255) return "Nama lebih dari 255 karakter.";
  if (!Number.isInteger(price) || price < 0) return "Harga harus bilangan bulat ≥ 0.";
  if (!Number.isInteger(stock) || stock < 0) return "Stok harus bilangan bulat ≥ 0.";
  return null;
}

function rowsFromTable(table: unknown[][]): ParsedRow[] {
  if (table.length === 0) throw new Error("File kosong.");

  const headers = (table[0] ?? []).map((h) =>
    String(h ?? "").trim().toLowerCase(),
  );
  const col: Record<string, number> = {};
  headers.forEach((h, i) => {
    const field = HEADER_ALIASES[h];
    if (field && col[field] === undefined) col[field] = i;
  });

  if (col.name === undefined || col.price === undefined || col.stock === undefined) {
    throw new Error(
      "Kolom wajib tidak ditemukan. File harus punya kolom: nama, harga, stok (kategori opsional).",
    );
  }

  const rows: ParsedRow[] = [];
  for (let r = 1; r < table.length; r++) {
    const cells = table[r] ?? [];
    const name = String(cells[col.name] ?? "").trim();
    const price = parseIdNumber(cells[col.price]);
    const stock = parseIdNumber(cells[col.stock]);
    const categoryRaw =
      col.category !== undefined ? String(cells[col.category] ?? "").trim() : "";
    if (!name && Number.isNaN(price) && Number.isNaN(stock) && !categoryRaw) continue;

    rows.push({
      index: r,
      name,
      price,
      stock,
      category: categoryRaw ? categoryRaw.slice(0, 255) : null,
      error: rowError(name, price, stock),
    });
  }
  return rows;
}

export function ProductImportClient({ existingNames }: { existingNames: string[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const existingSet = useMemo(() => new Set(existingNames), [existingNames]);

  const counts = useMemo(() => {
    let baru = 0;
    let update = 0;
    let error = 0;
    for (const row of rows) {
      if (row.error) error += 1;
      else if (existingSet.has(row.name)) update += 1;
      else baru += 1;
    }
    return { baru, update, error };
  }, [rows, existingSet]);

  function downloadTemplate() {
    const csv =
      "﻿nama,harga,stok,kategori\n" +

      "Contoh Produk Makanan,15000,10,Makanan\n" +
      "Contoh Minuman Botol,5000,24,Minuman\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-import-produk.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setParseError(null);
    setResult(null);
    setRows([]);
    setFileName(file.name);

    if (file.size > MAX_BYTES) {
      setParseError("Ukuran file maksimal 2MB.");
      return;
    }

    const ext = file.name.split(".").pop()?.toLowerCase();
    try {
      let table: unknown[][];

      if (ext === "csv") {
        const Papa = (await import("papaparse")).default;
        const text = await file.text();
        table = Papa.parse<unknown[]>(text, { skipEmptyLines: true }).data;
      } else if (ext === "xlsx" || ext === "xls") {
        const XLSX = await import("xlsx");
        const workbook = XLSX.read(await file.arrayBuffer());
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        if (!sheet) throw new Error("Sheet tidak ditemukan di file Excel.");
        table = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          defval: "",
        });
      } else {
        throw new Error("Format file harus .csv atau .xlsx.");
      }

      const parsed = rowsFromTable(table);
      if (parsed.length === 0) {
        throw new Error("Tidak ada baris data di file.");
      }
      if (parsed.length > MAX_ROWS) {
        throw new Error(`Maksimal ${MAX_ROWS} baris per import. File berisi ${parsed.length} baris.`);
      }
      setRows(parsed);
    } catch (e) {
      setParseError(e instanceof Error ? e.message : "Gagal membaca file.");
    }
  }

  async function confirmImport() {
    const valid = rows
      .filter((r) => !r.error)
      .map((r) => ({
        name: r.name,
        price: r.price,
        stock: r.stock,
        category: r.category,
      }));
    if (valid.length === 0) return;

    const excludedClient = rows.length - valid.length;
    setImporting(true);
    setParseError(null);

    const res = await importProductsAction(valid);
    setImporting(false);

    if (res.success) {
      setResult({
        created: res.created,
        updated: res.updated,
        failed: res.failed,
        excludedClient,
        message: res.message,
      });
      setRows([]);
      setFileName("");
      router.refresh();
    } else {
      setParseError(res.message);
    }
  }

  function reset() {
    setRows([]);
    setFileName("");
    setResult(null);
    setParseError(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">Import produk</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Upload CSV atau Excel. Produk dengan nama yang sama akan diperbarui harga dan stoknya.
          </p>
        </div>
        <button type="button" onClick={downloadTemplate} className="btn btn-outline shrink-0">
          <Icon name="download" className="h-4 w-4" />
          Unduh template CSV
        </button>
      </div>

      {parseError ? (
        <p className="rounded-md bg-status-danger-soft px-3 py-2 text-sm font-medium text-status-danger-ink">
          {parseError}
        </p>
      ) : null}

      {result ? (
        <div className="space-y-3 rounded-xl border border-ink/10 bg-surface-raised p-5">
          <p className="font-semibold text-ink">{result.message}</p>
          <p className="text-sm text-ink-muted">
            {result.excludedClient > 0
              ? `${result.excludedClient} baris tidak valid sudah dilewati sebelum import. `
              : ""}
            {result.failed.length > 0
              ? `${result.failed.length} baris gagal di server: ${result.failed
                  .map((f) => `baris ${f.index + 1} (${f.error})`)
                  .join("; ")}.`
              : "Semua baris valid berhasil masuk."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/products" className="btn btn-brand btn-sm">
              <Icon name="box" className="h-4 w-4" />
              Lihat produk
            </Link>
            <button type="button" onClick={reset} className="btn btn-outline btn-sm">
              Import lagi
            </button>
          </div>
        </div>
      ) : null}

      {!result ? (
        <div className="space-y-4 rounded-xl border border-ink/10 bg-surface-raised p-5">
          <div>
            <label htmlFor="import-file" className="field-label text-xs">
              File CSV / Excel
            </label>
            <input
              id="import-file"
              type="file"
              accept=".csv,.xlsx,.xls"
              className="field"
              onChange={(e) => void onFile(e.target.files?.[0])}
            />
            <p className="mt-2 text-xs text-ink-muted">
              Kolom wajib: nama, harga, stok. Kolom opsional: kategori. Maksimal 2MB dan 1000 baris.
              {fileName ? ` File terpilih: ${fileName}.` : ""}
            </p>
          </div>

          {rows.length > 0 ? (
            <>
              <p className="text-sm text-ink-muted">
                <span className="font-semibold text-ink">{rows.length} baris</span> terbaca:{" "}
                {counts.baru} produk baru, {counts.update} update, {counts.error} error.
              </p>

              <div className="overflow-x-auto rounded-lg border border-ink/10">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="bg-surface-sunken text-left text-xs text-ink-muted">
                      <th className="px-3 py-2 font-semibold">Baris</th>
                      <th className="px-3 py-2 font-semibold">Nama</th>
                      <th className="px-3 py-2 font-semibold">Harga</th>
                      <th className="px-3 py-2 font-semibold">Stok</th>
                      <th className="px-3 py-2 font-semibold">Kategori</th>
                      <th className="px-3 py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.index} className="border-t border-ink/5">
                        <td className="tabular px-3 py-2 text-ink-muted">{row.index + 1}</td>
                        <td className="px-3 py-2 font-medium text-ink">
                          {row.name || <span className="text-status-danger-ink">(kosong)</span>}
                        </td>
                        <td className="tabular px-3 py-2 text-ink">
                          {Number.isNaN(row.price) ? "-" : `Rp ${rupiah(row.price)}`}
                        </td>
                        <td className="tabular px-3 py-2 text-ink">
                          {Number.isNaN(row.stock) ? "-" : row.stock}
                        </td>
                        <td className="px-3 py-2 text-ink-muted">{row.category ?? "-"}</td>
                        <td className="px-3 py-2">
                          {row.error ? (
                            <span className="flex flex-col items-start gap-1">
                              <Chip tone="danger">Error</Chip>
                              <span className="text-xs text-status-danger-ink">{row.error}</span>
                            </span>
                          ) : existingSet.has(row.name) ? (
                            <Chip tone="brand">Update</Chip>
                          ) : (
                            <Chip tone="ok">Baru</Chip>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void confirmImport()}
                  disabled={importing || counts.baru + counts.update === 0}
                  className="btn btn-brand"
                >
                  <Icon name="check" className="h-4 w-4" />
                  {importing ? "Mengimport..." : "Import sekarang"}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  disabled={importing}
                  className="btn btn-outline"
                >
                  Batal
                </button>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
