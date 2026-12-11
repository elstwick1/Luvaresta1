# Luvaresta Platform v2.1 — Cloudflare Full-Stack

Platform **House of Brands, Guided Onboarding, Customer Journey, Internal Marketplace & Multi-Channel Distribution**
di atas **Cloudflare Pages/Workers + D1 + R2 + KV**, dengan integrasi **Tavily, Firecrawl, Tinybird, Genspark AI**
serta jalur distribusi **Lynk.id, Shopee, dan LinkAja/QRIS**.

## Status Deploy
- **Platform**: Cloudflare Pages (`dist/` → `_worker.js` + static assets)
- **Path deploy**: BYOK (`wrangler pages deploy`) ke akun Cloudflare milik pengguna
- **Tech stack**: Cloudflare Workers (ESM, tanpa framework berat) + D1 + R2 + KV + vanilla ES-module frontend
- **Versi**: 2.1.0

## Struktur Project
```
src/index.js          Router HTTP Worker (/api/*) + fallback aset statis
src/pricing.js        Fungsi murni: unit economics, total keranjang, validasi order
src/integrations.js   Adapter Tavily / Firecrawl / Tinybird (dengan fallback & timeout)
src/sql.js            Sumber tunggal schema + seed (idempoten)
scripts/gen-sql.mjs   Generate schema.sql & seed.sql dari src/sql.js
scripts/build.mjs     Bundle Worker → dist/_worker.js dan salin public/ → dist/
public/               index.html, app.js, styles.css (tanpa build step)
test/pricing.test.js  Unit test node:test
```

## Perintah
| Perintah | Fungsi |
| --- | --- |
| `npm test` | Unit test pricing & validasi |
| `npm run build` | Generate SQL + bundle ke `dist/` |
| `npm run dev` | Build lalu jalankan Pages dev di :3000 (dengan D1/R2/KV lokal) |
| `npm run deploy` | Build lalu `wrangler pages deploy dist --branch main` |
| `npm run gen:sql` | Regenerasi `schema.sql` / `seed.sql` |

## Endpoint API
| Endpoint | Method | Keterangan |
| --- | --- | --- |
| `/api/health` | GET | Status, versi, dan status binding (d1/r2/kv/assets) |
| `/api/brands` | GET | Daftar sub-brand (cache KV 300 detik, opsional) |
| `/api/categories` | GET | Daftar kategori |
| `/api/products` | GET | Filter `brand`, `category`, `type`, `q` + kalkulasi margin |
| `/api/products` | POST | Tambah SKU (409 jika SKU/slug duplikat, 400 jika brand/kategori tidak ada) |
| `/api/orders` | POST | Order multi-item; 422 `MIN_ORDER_NOT_MET`, 409 `INSUFFICIENT_STOCK` |
| `/api/onboarding` | POST | Simpan profil peran (`retail`/`partner`/`creator`) |
| `/api/partners` | POST | Simpan lead mitra B2B |
| `/api/integrations/research` | POST | Riset pasar Tavily |
| `/api/integrations/scrape` | POST | Ekstraksi URL Firecrawl |
| `/api/analytics/event` | POST | Kirim event Tinybird |
| `/api/media/:key` | GET | Sajikan objek dari R2 (`MEDIA`) |

## Data & Storage
- **Cloudflare D1 (`DB`)** — `brands`, `categories`, `products`, `orders`, `order_items`, `partner_leads`, `onboarding_profiles`, `integration_logs`
- **Cloudflare R2 (`MEDIA`)** — gambar produk & file digital
- **Cloudflare KV (`CACHE`)** — cache daftar brand (opsional; otomatis dilewati bila binding tidak ada)

**Auto-bootstrap:** Worker membuat tabel + seed sendiri saat request API pertama jika DB masih kosong
(mekanisme `CREATE TABLE IF NOT EXISTS` + `INSERT OR IGNORE`), jadi deployment baru tidak lagi 500
`no such table`. `schema.sql` / `seed.sql` kini idempoten — aman dijalankan berulang tanpa menghapus data.

## Perbaikan di v2.1
- **DB self-healing**: schema & seed otomatis, tidak perlu `db:init` manual sebelum jalan.
- **`schema.sql` tidak lagi `DROP TABLE`**: migrasi/inisialisasi ulang tidak menghapus data produksi.
- **XSS ditutup**: semua output API di-escape sebelum masuk `innerHTML`; URL kanal divalidasi `http(s)`.
- **Minimum order grosir ditegakkan** (sebelumnya harga grosir diberikan untuk 1 pcs) → 422.
- **Validasi stok** sebelum order dibuat → 409, dan stok dikurangi untuk produk non-digital.
- **SKU duplikat** mengembalikan 409 + saran slug, bukan 500 `UNIQUE constraint failed`.
- **Binding opsional**: KV/R2 tidak wajib; `/api/health` melaporkan binding yang aktif.
- **Integrasi tahan gagal**: timeout 12s + pesan `live_error` alih-alih melempar 500.
- **Frontend**: indikator status stack (Live/Demo), toast, validasi min-order di keranjang.

## Secret opsional
```bash
npx wrangler pages secret put TAVILY_API_KEY --project-name <project>
npx wrangler pages secret put FIRECRAWL_API_KEY --project-name <project>
npx wrangler pages secret put TINYBIRD_TOKEN --project-name <project>
npx wrangler pages secret put TINYBIRD_HOST --project-name <project>
npx wrangler pages secret put LINKAJA_MERCHANT_ID --project-name <project>
```
Tanpa secret, integrasi berjalan dalam `sandbox_fallback` (data simulasi) dan aplikasi tetap berfungsi.

## Panduan Singkat Pengguna
1. Buka halaman utama → pilih **Onboarding** untuk menentukan peran (retail / mitra / kreator).
2. Jelajahi **Internal Marketplace**; ubah mode harga **Ritel (B2C)** ↔ **Mitra Grosir (B2B)**.
3. Tambahkan produk ke **Tas**, isi nama & kontak, lalu **Buat Pesanan** (QRIS/LinkAja atau VA).
4. Gunakan tombol **Detail & Distribusi** untuk lanjut ke Lynk.id / Shopee.
5. Admin dapat menambah SKU via **+ Tambah SKU**, dan mengirim pengajuan mitra lewat form kemitraan.

## Dokumentasi
- [PRD](./docs/PRD.md) · [Arsitektur](./docs/ARCHITECTURE.md) · [API](./docs/API_SPEC.md)
- [Database](./docs/DATABASE_SCHEMA.md) · [Backend](./docs/BACKEND_SPEC.md) · [Frontend](./docs/FRONTEND_SPEC.md)
- [Integrasi](./docs/INTEGRATIONS_SPEC.md) · [UX & Journey](./docs/UX_CUSTOMER_JOURNEY_ONBOARDING.md)

---
Terakhir diperbarui: 2026-12-11
