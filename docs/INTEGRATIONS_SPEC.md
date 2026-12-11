# Spesifikasi Integrasi Stack Eksternal

## 1. Tavily API (Market Research)
- **Fungsi:** Riset tren pasar, kata kunci produk, dan harga kompetitor di Indonesia.
- **Konfigurasi:** Set `TAVILY_API_KEY` di `.dev.vars` (lokal) atau `npx wrangler secret put TAVILY_API_KEY` (produksi).

## 2. Firecrawl API (Catalog & Reference Scraper)
- **Fungsi:** Mengekstrak konten halaman produk/referensi eksternal menjadi Markdown terstruktur untuk diolah ulang di Genspark AI.
- **Konfigurasi:** Set `FIRECRAWL_API_KEY` di `.dev.vars` atau Wrangler secrets.

## 3. Tinybird (Real-Time Analytics)
- **Fungsi:** Merekam event `onboarding_completed`, `sku_created`, `order_created`, `partner_lead_submitted`, dan `distribution_click` ke datasource `luvaresta_events`.
- **Konfigurasi:** Set `TINYBIRD_TOKEN` dan `TINYBIRD_HOST` (default `https://api.tinybird.co`).

## 4. Kanal Distribusi & Pembayaran
- **Lynk.id:** URL produk digital & bundling disimpan di kolom `lynk_url`.
- **Shopee:** URL produk fisik ritel disimpan di kolom `shopee_url`.
- **LinkAja / QRIS:** Metode pembayaran default pada `/api/orders` (`payment_method: "linkaja_qris"`).
