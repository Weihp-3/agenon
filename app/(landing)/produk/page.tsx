import Image from "next/image";
import Link from "next/link";

import { BuyLink } from "@/components/buy-link";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { CATALOG_LIMIT, getCatalogProducts } from "@/lib/catalog";
import { rupiah } from "@/lib/format";

// No request-time APIs here: the catalog is cached and the session CTA is
// resolved in the browser, so Vercel can serve this page from the edge cache.
export const revalidate = 300;

export default async function ProdukPage() {
  const products = await getCatalogProducts();

  return (
    <main className="flex-1 px-4 py-10 md:py-14">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-brand">
          <Icon name="arrowLeft" className="h-4 w-4" />
          Kembali ke beranda
        </Link>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">Produk warung</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
              Pilih barang yang tersedia. Boleh lihat dulu tanpa akun — saat mau beli, kamu akan diminta masuk.
            </p>
          </div>
          <BuyLink
            className="btn btn-brand w-full sm:w-auto"
            guestChildren={
              <>
                <Icon name="cart" className="h-5 w-5" />
                Masuk untuk beli
              </>
            }
          >
            <Icon name="cart" className="h-5 w-5" />
            Ke keranjang
          </BuyLink>
        </div>

        {products.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon="box"
              title="Belum ada produk dijual"
              description="Barang jualan belum tersedia. Coba lagi setelah admin menambahkan stok."
            />
          </div>
        ) : (
          <div className="mt-10">
            {products.length === CATALOG_LIMIT ? (
              <p className="mb-4 text-xs text-ink-muted">
                Menampilkan {CATALOG_LIMIT} produk pertama. Hubungi warung bila barang yang kamu cari tidak ada.
              </p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-ink/10 bg-surface-raised"
                >
                  <div className="relative aspect-[4/3] bg-surface-sunken">
                    <Image
                      src={product.image ?? "/images/default.png"}
                      alt={product.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 100vw, 25vw"
                    />
                    <span className="absolute left-2 top-2 rounded-md bg-surface-raised/90 px-2 py-0.5 text-xs font-semibold text-ink">
                      {product.categories?.name ?? "Lainnya"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <h2 className="text-sm font-bold text-ink">{product.name}</h2>
                    <p className="tabular mt-1 text-base font-extrabold text-brand">Rp {rupiah(product.price)}</p>
                    <p className="tabular mt-1 text-xs text-ink-muted">
                      {product.stock > 5 ? `Stok ${product.stock}` : `Sisa ${product.stock}`}
                      {product.unit ? ` ${product.unit}` : ""}
                    </p>
                    <BuyLink className="btn btn-outline btn-sm mt-auto w-full">
                      <Icon name="plus" className="h-4 w-4" />
                      Beli
                    </BuyLink>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
