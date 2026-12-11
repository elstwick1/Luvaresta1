# Spesifikasi REST API — Luvaresta Workers

| Endpoint | Method | Deskripsi |
| --- | --- | --- |
| `/api/health` | `GET` | Status layanan & daftar stack aktif |
| `/api/brands` | `GET` | Daftar sub-brand (di-cache di KV selama 300 detik) |
| `/api/categories` | `GET` | Daftar kategori produk |
| `/api/products` | `GET` | Listing produk dengan filter `brand`, `category`, `type`, `q` + kalkulasi margin |
| `/api/products` | `POST` | Menambah SKU baru ke Cloudflare D1 |
| `/api/orders` | `POST` | Membuat pesanan multi-item (`orders` + `order_items`) |
| `/api/onboarding` | `POST` | Menyimpan profil onboarding pengguna (`retail`, `partner`, `creator`) |
| `/api/partners` | `POST` | Menyimpan pengajuan mitra distribusi B2B |
| `/api/integrations/research` | `POST` | Menjalankan riset pasar via Tavily API |
| `/api/integrations/scrape` | `POST` | Mengekstrak URL referensi via Firecrawl API |
| `/api/analytics/event` | `POST` | Mengirim event telemetri ke Tinybird |
