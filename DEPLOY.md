# Deploy — Vercel + Prisma Postgres

Panduan integrasi database untuk production di Vercel. Semua langkah awal
(baseline migration, env vars, `vercel.json`) sudah dikerjakan; bagian yang
bertanda **manual** adalah pekerjaan sekali di dashboard.

## Peta database

Ada **tiga database Prisma Postgres yang berbeda**, jangan sampai tertukar:

| Environment | Database | Sumber `DATABASE_URL` |
| --- | --- | --- |
| Lokal (dev) | DB lama di `db.prisma.io` (sudah ada data) | `.env` lokal |
| Vercel Production | DB baru dari integrasi Marketplace | dikelola integrasi Vercel |
| Vercel Preview | DB terpisah (**manual**, lihat bawah) | override env Preview |

Perbedaan lokal vs production disengaja: data dev tidak ikut ke production.
Kalau suatu saat data lokal perlu dibawa ke production, lakukan dump/restore
secara eksplisit — jangan asal arahkan `DATABASE_URL` production ke DB lokal.

## Environment variables di Vercel

Sudah terpasang untuk Production dan Preview (dikelola integrasi Marketplace
Prisma Postgres — **jangan edit manual**):

- `DATABASE_URL` — string **direct** (`db.prisma.io`), untuk migrasi
- `DATABASE_URL_POOLED` — string **pooled** (`pooled.db.prisma.io`), untuk runtime
- `POSTGRES_URL`, `PRISMA_DATABASE_URL` — bawaan integrasi

Sudah disinkronkan dari `.env` lokal ke Production + Preview:
`AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `SMTP_HOST`,
`SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `APP_NAME`,
`BLOB_READ_WRITE_TOKEN`.

Khusus Production: `AUTH_URL=https://www.mama-zaviyar.web.id` dan
`APP_URL=https://www.mama-zaviyar.web.id` (domain kanonik production; apex
`mama-zaviyar.web.id` me-redirect ke www). Jangan pakai
`agenon.vercel.app` — alias itu sudah tidak menunjuk ke deployment mana pun.
Preview sengaja tidak diisi — Auth.js
memakai host request (`trustHost: true`) dan link reset password memakai
origin request.

Daftar lengkap + penjelasan tiap variabel ada di `.env.example`.

Di kode, `lib/db.ts` membaca `DATABASE_URL_POOLED ?? DATABASE_URL` supaya
function serverless memakai koneksi pooled, sedangkan Prisma CLI tetap
memakai `DATABASE_URL` (direct) dari schema untuk migrasi.

## Migrasi

### Baseline (sudah dikerjakan)

`prisma/migrations/20261208070000_init/` adalah baseline dari schema awal.
DB lokal lama ditandai sudah menerapkan baseline ini lewat
`prisma migrate resolve --applied` (tanpa menjalankan SQL, datanya utuh),
dan DB production yang baru akan menerapkannya lewat `migrate deploy`
saat build pertama.

### Alur normal setiap perubahan schema

1. Ubah `prisma/schema.prisma`.
2. `bunx prisma migrate dev --name <deskripsi-perubahan>` — membuat file
   migrasi baru **dan** menerapkannya ke DB lokal.
3. Commit folder `prisma/migrations/` bersama perubahan kodenya.
4. Push. Build Production di Vercel otomatis menjalankan
   `prisma migrate deploy` sebelum `next build` (lihat `vercel.json`),
   jadi tabel production selalu mengikuti migrasi terbaru yang ter-commit.

Build Preview **tidak** menjalankan migrasi otomatis. Sekali setelah
database preview dibuat (langkah manual di bawah), terapkan migrasinya
sekali dari lokal:

```powershell
$env:DATABASE_URL = "postgres://...@db.prisma.io:5432/postgres?sslmode=require"
bun run prisma:migrate
Remove-Item Env:DATABASE_URL
```

Ulangi langkah ini setiap ada migrasi baru dan kamu mau preview terbaru
berjalan di atas skema terbaru.

> Jangan jalankan migrasi manual ke DB production dari lokal kecuali kamu
> paham isinya — build Production sudah melakukannya dari file migrasi
> yang ter-commit.

## Manual sekali — database Preview terpisah

Agar preview tidak menyentuh database production:

1. Buka Prisma Console, buat database baru (mis. `warung-preview`) di
   project Prisma Postgres yang sama.
2. Salin string **direct** dan **pooled** database tersebut.
3. Di Vercel → Settings → Environment Variables → scope **Preview**:
   ganti nilai `DATABASE_URL` (direct) dan `DATABASE_URL_POOLED` (pooled)
   dengan milik database preview tersebut.
4. Terapkan migrasi ke database preview (perintah di atas), lalu deploy
   preview untuk memastikan `/produk` bisa dimuat.

## Seed production

Database production mulai dari kosong. Setelah deploy pertama berhasil,
buat akun awal:

1. Salin string **direct** production dari Prisma Console.
2. Jalankan dari terminal:

```powershell
$env:DATABASE_URL = "postgres://...@db.prisma.io:5432/postgres?sslmode=require"
$env:SEED_PASSWORD = "<password yang diinginkan>"
bun db:seed
Remove-Item Env:DATABASE_URL, Env:SEED_PASSWORD
```

Seed membuat `admin@warung.test` (role admin) dan `user@warung.test`.
Email `@warung.test` itu placeholder — ganti lewat halaman profil setelah
login, atau ubah dulu `prisma/seed.ts` sebelum menjalankan.

## Region function

`vercel.json` menetapkan `"regions": ["sin1"]` (Singapore) supaya function berjalan
dekat pengunjung Indonesia. Sebelumnya request dari edge `sin1` memanggil
function di `iad1` (US East) — halaman yang menyentuh DB seperti `/produk`
mendapat tambahan ~250 ms per request.

Region ini cocok dengan endpoint Prisma Postgres yang dipakai: latency
`SELECT 1` dari jaringan Indonesia ~20–30 ms setelah koneksi pertama. Bila
database dipindah ke region lain, sesuaikan `regions` di `vercel.json` juga.

## Troubleshooting

- **`relation "..." does not exist`** — migrasi belum diterapkan ke database
  yang sedang dipakai. Production: cek build log Vercel, harus ada baris
  migrasi sebelum `next build`. Preview: terapkan manual (di atas).
- **Build gagal di langkah migrasi** — biasanya `DATABASE_URL` scope
  Production kosong/terhapus. Variabel itu dikelola integrasi Marketplace;
  pasang ulang integrasi Prisma Postgres di dashboard Vercel bila hilang.
- **Terlalu banyak koneksi** — pastikan runtime memakai pooled:
  `DATABASE_URL_POOLED` terisi untuk environment tersebut.
- **`Environment variable not found: DATABASE_URL`** — env belum terpasang
  untuk scope tersebut; perubahan env hanya berlaku untuk deployment
  setelahnya, jadi deploy ulang setelah menambah variabel.
