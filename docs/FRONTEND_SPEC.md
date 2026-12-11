# Spesifikasi Frontend (`public/`)

## 1. Teknologi & Struktur File
- **`public/index.html`:** Struktur semantik HTML5 mencakup Topbar, Hero Brand House, Customer Journey, Internal Marketplace, Intelligence Console, Partner Form, serta 4 Modal interaktif (Onboarding, Cart/Checkout, Product Detail, SKU Importer).
- **`public/styles.css`:** Design system berbasis CSS Custom Properties (`--bg: #faf9f6`, `--primary: #0f5c4d`, `--gold: #c69c53`, `--dark: #0b1311`), responsif penuh untuk desktop dan mobile (`@media (max-width: 960px)`).
- **`public/app.js`:** Vanilla ES Module tanpa dependensi build eksternal agar ringan dan instan di Cloudflare Workers Static Assets.

## 2. Manajemen State & Fallback
- Objek `state` menyimpan `brands`, `categories`, `products`, `cart`, dan `tier` (`retail` / `wholesale`).
- Saat dibuka secara statis tanpa server Workers, frontend otomatis menggunakan `DEMO_BRANDS`, `DEMO_CATEGORIES`, dan `DEMO_PRODUCTS` sebagai *graceful fallback*.
- Saat berjalan di `wrangler dev` atau produksi Cloudflare, seluruh data diambil real-time dari `/api/*`.
