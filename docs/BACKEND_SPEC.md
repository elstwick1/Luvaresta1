# Spesifikasi Backend Cloudflare Workers (`src/`)

## 1. Arsitektur Modular
- **`src/index.js`:** Entry point HTTP Worker yang menangani routing API `/api/*`, CORS headers, logging non-blocking via `ctx.waitUntil()`, serta fallback aset statis ke `env.ASSETS.fetch(request)`.
- **`src/pricing.js`:** Pure functions untuk menghitung *unit economics* (`calculateUnitEconomics`), total keranjang multi-item sesuai jalur (`calculateCartTotals`), dan validasi input pesanan (`validateOrderInput`).
- **`src/integrations.js`:** Adapter eksternal untuk Tavily, Firecrawl, dan Tinybird dengan mekanisme *sandbox fallback* jika secret belum dikonfigurasi.

## 2. Daftar Endpoint API
- `GET /api/health` — Status layanan & stack.
- `GET /api/brands` — Daftar sub-brand dengan cache Cloudflare KV (`brands:all`, TTL 300 detik).
- `GET /api/categories` — Daftar kategori produk.
- `GET /api/products` — Filter `brand`, `category`, `type`, `q` + kalkulasi margin per SKU.
- `POST /api/products` — Input SKU baru (dari admin atau Genspark AI) ke D1.
- `POST /api/orders` — Membuat order multi-item ke tabel `orders` dan `order_items`.
- `POST /api/onboarding` — Menyimpan profil onboarding ke D1.
- `POST /api/partners` — Menyimpan lead mitra B2B ke D1.
- `POST /api/integrations/research` — Menjalankan riset pasar Tavily.
- `POST /api/integrations/scrape` — Mengekstrak URL katalog via Firecrawl.
- `POST /api/analytics/event` — Mengirim event ke Tinybird.
- `GET /api/media/:key` — Menyajikan aset file/gambar dari Cloudflare R2.
