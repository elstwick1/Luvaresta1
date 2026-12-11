# Arsitektur Teknis — Cloudflare Full-Stack + AI & Analytics

## 1. Lapisan Infrastruktur (Cloudflare Edge)
- **Cloudflare Workers + Static Assets (`src/index.js`, `public/`):** Menyajikan UI statis dan API backend dalam satu deployment tanpa server terpisah.
- **Cloudflare D1 (`schema.sql`):** Database relasional SQLite untuk `brands`, `categories`, `products`, `orders`, `order_items`, `partner_leads`, `onboarding_profiles`, dan `integration_logs`.
- **Cloudflare R2 (`MEDIA`):** Penyimpanan gambar produk dan aset file digital tanpa biaya *egress*.
- **Cloudflare KV (`CACHE`):** Caching daftar brand/kategori untuk latensi sub-50ms.

## 2. Lapisan Eksekusi & Integrasi Eksternal (`src/integrations.js`)
- **Genspark AI:** Digunakan tim operasional untuk menyusun *brand voice*, deskripsi SKU, dan materi promosi sebelum diinput ke `/api/products`.
- **Tavily API:** Riset pasar dan tren kata kunci produk secara terprogram.
- **Firecrawl API:** Ekstraksi konten/referensi halaman produk eksternal ke format terstruktur.
- **Tinybird Events API:** Ingesti event klik distribusi, onboarding, dan order secara *real-time*.
