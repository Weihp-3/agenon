"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { Icon } from "@/components/icon";

const steps = [
  { title: "Pilih produk", desc: "Buka katalog, lihat harga dan stok yang tersedia." },
  { title: "Bayar sesukamu", desc: "Tunai, QRIS, transfer, atau pakai saldo." },
  { title: "Ambil di warung", desc: "Tunjukkan kode 6 huruf, pesanan siap." },
];

const features = [
  { icon: "clock", title: "Buka setiap hari", desc: "07.00–21.00 WIB, termasuk akhir pekan." },
  { icon: "cash", title: "Bayar fleksibel", desc: "Tunai, QRIS, transfer, dan saldo." },
  { icon: "bell", title: "Notifikasi pesanan", desc: "Kabar saat pesanan siap diambil." },
  { icon: "shield", title: "Kode ambil unik", desc: "Tiap pesanan punya kode 6 huruf." },
];

export default function LandingPage() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <main className="flex-1">
      {/* Top navigation panel */}
      <header className="sticky top-0 z-40 bg-surface-raised">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand text-brand-on">
              <Icon name="store" className="h-5 w-5" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[13px] font-bold text-ink sm:text-sm">Warung Mama Zaviyar</span>
              <span className="hidden truncate text-[13px] text-ink-muted min-[420px]:block">Pesan dan ambil di warung</span>
            </span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
            <Link href="/produk" className="rounded-md px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink">
              Produk
            </Link>
            <Link href="/#cara-belanja" className="rounded-md px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink">
              Cara belanja
            </Link>
            <Link href="/#tentang" className="rounded-md px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink">
              Tentang
            </Link>
            <Link href="/#faq" className="rounded-md px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink">
              FAQ
            </Link>
            <Link href="/login" className="btn btn-brand btn-sm ml-1">
              Masuk
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2 md:hidden">
            <Link href="/login" className="btn btn-brand btn-sm">
              Masuk
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen((open) => !open)}
              aria-expanded={mobileNavOpen}
              aria-controls="landing-mobile-nav"
              aria-label={mobileNavOpen ? "Tutup menu" : "Buka menu"}
              className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-md border border-ink/15 px-3 text-sm font-medium text-ink hover:bg-ink/5"
            >
              <Icon name={mobileNavOpen ? "close" : "menu"} className="h-5 w-5" />
              <span>Menu</span>
            </button>
          </div>
        </div>

        {mobileNavOpen ? (
          <nav
            id="landing-mobile-nav"
            aria-label="Navigasi mobile"
            className="bg-surface-sunken px-4 py-2 md:hidden"
          >
            <ul className="flex flex-col gap-1">
              <li>
                <Link
                  href="/produk"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex min-h-[2.75rem] items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-ink/5"
                >
                  Produk
                </Link>
              </li>
              <li>
                <Link
                  href="/#cara-belanja"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex min-h-[2.75rem] items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-ink/5"
                >
                  Cara belanja
                </Link>
              </li>
              <li>
                <Link
                  href="/#tentang"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex min-h-[2.75rem] items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-ink/5"
                >
                  Tentang
                </Link>
              </li>
              <li>
                <Link
                  href="/#faq"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex min-h-[2.75rem] items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-ink/5"
                >
                  FAQ
                </Link>
              </li>
            </ul>
          </nav>
        ) : null}
      </header>

      {/* Hero */}
      <section className="bg-surface px-4 py-12 md:py-20 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14"
        >
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-ink md:text-5xl lg:text-7xl">
              Warung Mama Zaviyar.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-muted">
              Warung kelontong di Tangerang. Pesan lewat HP, bayar tunai, QRIS, transfer, atau saldo, lalu ambil di warung dengan kode.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/produk" className="btn btn-brand px-6 py-3 text-base">
                <Icon name="cart" className="h-5 w-5" />
                Lihat produk
              </Link>
              <Link href="/login" className="btn btn-outline px-6 py-3 text-base">
                <Icon name="user" className="h-5 w-5" />
                Masuk akun
              </Link>
            </div>

            <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-4">
              <div>
                <dt className="text-sm text-ink-muted">Lokasi</dt>
                <dd className="mt-1 text-base font-semibold text-ink">Tangerang, Banten</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-muted">Jam buka</dt>
                <dd className="tabular mt-1 text-base font-semibold text-ink">07.00–21.00 WIB</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-muted">Pembayaran</dt>
                <dd className="mt-1 text-base font-semibold text-ink">Tunai, QRIS, transfer, saldo</dd>
              </div>
            </dl>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-sunken"
          >
            <Image
              src="/images/minimarket-3.jpg"
              alt="Interior minimarket yang bersih dan rapi"
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </motion.div>
        </motion.div>
      </section>

      {/* Cara pakai */}
      <section id="cara-belanja" className="scroll-mt-20 bg-surface-sunken px-4 py-16 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-6xl"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
            Cara belanja di sini
          </h2>
          <p className="mt-3 max-w-xl text-lg text-ink-muted">
            Tiga langkah, tanpa antri panjang.
          </p>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <motion.article
                key={step.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ delay: 0.1 * i, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="border-t-2 border-brand pt-5"
              >
                <h3 className="text-lg font-bold text-ink">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-ink-muted">{step.desc}</p>
              </motion.article>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Tentang warung */}
      <section id="tentang" className="scroll-mt-20 bg-surface px-4 py-16 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-sunken">
            <Image
              src="/images/minimarket-2.jpg"
              alt="Tampak depan minimarket yang bersih"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>

          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
              Dibangun untuk warung
            </h2>
            <p className="mt-4 max-w-md text-lg text-ink-muted">
              Alat harian warung: kelola produk, stok, laporan, dan verifikasi bayar dalam satu tempat.
            </p>

            <ul className="mt-8">
              {features.map((f, i) => (
                <motion.li
                  key={f.icon}
                  initial={{ opacity: 0, x: 16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ delay: 0.08 * i, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-start gap-4 py-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-soft-ink">
                    <Icon name={f.icon} className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-ink">{f.title}</h3>
                    <p className="mt-0.5 text-base text-ink-muted">{f.desc}</p>
                  </div>
                </motion.li>
              ))}
            </ul>
          </div>
        </motion.div>
      </section>

      {/* Galeri warung */}
      <section className="bg-surface-sunken px-4 py-16 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-6xl"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
            Dari rak warung kami
          </h2>
          <p className="mt-3 max-w-xl text-lg text-ink-muted">
            Sebagian barang yang bisa kamu pesan dari katalog.
          </p>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            <motion.figure
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface">
                <Image
                  src="/images/shop-interior.jpeg"
                  alt="Rak etalase warung berisi produk kebutuhan harian dan stiker QRIS"
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              <figcaption className="mt-3 text-base text-ink-muted">
                Rak kebutuhan harian, ada stiker QRIS di etalase.
              </figcaption>
            </motion.figure>
            <motion.figure
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ delay: 0.1, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface">
                <Image
                  src="/images/food-restaurant.jpeg"
                  alt="Rak warung berisi aneka camilan dan makanan ringan kemasan"
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              <figcaption className="mt-3 text-base text-ink-muted">
                Aneka camilan dan makanan ringan kemasan.
              </figcaption>
            </motion.figure>
            <motion.figure
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ delay: 0.2, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface">
                <Image
                  src="/images/drink-cafe.jpeg"
                  alt="Gantungan minuman sachet dan dispenser minuman di warung"
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              <figcaption className="mt-3 text-base text-ink-muted">
                Minuman sachet dan kebutuhan seduhan sehari-hari.
              </figcaption>
            </motion.figure>
          </div>
        </motion.div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 bg-surface px-4 py-16 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
            Pertanyaan yang sering ditanya
          </h2>
          <p className="mt-3 text-lg text-ink-muted">Singkat dan to-the-point, seperti di warung.</p>

          <div className="mt-8">
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                Bagaimana cara memesan?
                <Icon name="chevronDown" className="h-5 w-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                Buka katalog, pilih produk, atur jumlah, lalu tekan Pesan Sekarang. Kamu akan mendapat kode ambil 6 huruf.
              </p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                Metode pembayaran apa saja?
                <Icon name="chevronDown" className="h-5 w-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                Tunai, QRIS, transfer, dan saldo. Gak punya cash atau saldo? Tenang, bisa bayar di tempat saat ambil pesanan.
              </p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                Harus punya akun untuk memesan?
                <Icon name="chevronDown" className="h-5 w-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                Lihat produk boleh tanpa akun. Saat mau memesan, kamu akan diarahkan ke halaman masuk. Daftar bisa pakai email atau akun Google.
              </p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                Kapan pesanan siap diambil?
                <Icon name="chevronDown" className="h-5 w-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                Setelah pembayaran dicek admin, kamu dapat notifikasi. Tunjukkan kode ambil di warung untuk mengambil belanjaan.
              </p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                Jam buka dan alamatnya?
                <Icon name="chevronDown" className="h-5 w-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                07.00–21.00 WIB setiap hari. Jl. Iskandar Muda Gg. Utama 1, RT.004/RW.004, Neglasari, Kec. Neglasari, Kota Tangerang, Banten 15129.
              </p>
            </details>
          </div>
        </motion.div>
      </section>

      {/* CTA */}
      <section className="bg-brand px-4 py-16 text-brand-on md:py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            Siap belanja hari ini?
          </h2>
          <p className="mt-3 text-lg text-brand-on/90">
            Buka katalog, pilih produk, dan ambil di warung.
          </p>
          <Link
            href="/produk"
            className="mt-8 inline-flex items-center justify-center rounded-md bg-brand-on px-8 py-3 text-base font-bold text-brand transition-transform active:scale-[0.98]"
          >
            <Icon name="cart" className="mr-2 h-5 w-5" />
            Lihat katalog produk
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="bg-surface-sunken px-4 py-10 md:py-14">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <Link href="/" className="mb-4 flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand text-brand-on">
                  <Icon name="store" className="h-5 w-5" />
                </span>
                <span className="font-bold text-ink">Warung Mama Zaviyar</span>
              </Link>
              <p className="max-w-xs text-base text-ink-muted">
                Warung kelontong di Tangerang. Pesan lewat HP, bayar fleksibel, ambil dengan kode.
              </p>
              <dl className="mt-6 grid gap-2 text-base text-ink-muted">
                <div className="flex gap-2"><dt className="w-20 font-semibold">Alamat</dt><dd>Jl. Iskandar Muda Gg. Utama 1, RT.004/RW.004, Neglasari, Kec. Neglasari, Kota Tangerang, Banten 15129</dd></div>
                <div className="flex gap-2"><dt className="w-20 font-semibold">Buka</dt><dd>07.00–21:00 WIB (Setiap hari)</dd></div>
                <div className="flex gap-2"><dt className="w-20 font-semibold">Bayar</dt><dd>Tunai, QRIS, transfer, saldo</dd></div>
              </dl>
            </div>
            <nav>
              <h4 className="mb-3 font-semibold text-ink">Pelanggan</h4>
              <ul className="space-y-2 text-base text-ink-muted">
                <li><Link href="/produk" className="hover:text-brand">Belanja produk</Link></li>
                <li><Link href="/pesanan" className="hover:text-brand">Pesanan saya</Link></li>
                <li><Link href="/riwayat" className="hover:text-brand">Riwayat belanja</Link></li>
              </ul>
            </nav>
            <nav>
              <h4 className="mb-3 font-semibold text-ink">Ikuti kami</h4>
              <ul className="flex gap-2">
                <li>
                  <a
                    href="https://instagram.com/weihpp"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="flex h-11 w-11 items-center justify-center rounded-md border border-ink/10 text-ink-muted transition-colors hover:border-brand hover:text-brand"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  </a>
                </li>
                <li>
                  <a
                    href="https://facebook.com/share/1GvGdnTu2K/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="flex h-11 w-11 items-center justify-center rounded-md border border-ink/10 text-ink-muted transition-colors hover:border-brand hover:text-brand"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                      <path d="M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.25-1.5 1.55-1.5H17V3.6c-.3-.04-1.3-.13-2.45-.13-2.43 0-4.1 1.48-4.1 4.2V9.9H7.8V13h2.65v8h3.05Z" />
                    </svg>
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/Weihp-3"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    className="flex h-11 w-11 items-center justify-center rounded-md border border-ink/10 text-ink-muted transition-colors hover:border-brand hover:text-brand"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                      <path d="M12 .3a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.03c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.29-1.23 3.29-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.63-5.48 5.93.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.83.57A12 12 0 0 0 12 .3Z" />
                    </svg>
                  </a>
                </li>
              </ul>
            </nav>
          </div>
          <div className="mt-8">
            <p className="text-center text-sm text-ink-subtle md:text-left">
              © {new Date().getFullYear()} Warung Mama Zaviyar. Hak cipta dilindungi.
            </p>
            <p className="mt-2 text-center text-sm text-ink-subtle md:text-left">
              Foto: Convenience store interior (CC BY-SA 3.0), Fresh Mart Puncak (CC BY-SA 4.0), Wikimedia Commons.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
