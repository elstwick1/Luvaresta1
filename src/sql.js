// Sumber tunggal SQL untuk D1.
// `SCHEMA_STATEMENTS` & `SEED_STATEMENTS` dipakai runtime (auto-bootstrap di Worker)
// dan juga di-generate menjadi schema.sql / seed.sql untuk CLI wrangler.
// Semua statement IDEMPOTEN: aman dijalankan berulang kali tanpa menghapus data.

export const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS brands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    category_focus TEXT NOT NULL,
    accent_color TEXT DEFAULT '#0f5c4d',
    badge_label TEXT DEFAULT 'Signature Line'
  )`,

  `CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT NOT NULL UNIQUE,
    brand_id INTEGER NOT NULL,
    category_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    short_desc TEXT NOT NULL,
    full_desc TEXT NOT NULL,
    product_type TEXT NOT NULL CHECK (product_type IN ('physical', 'digital', 'bundling')),
    price_retail INTEGER NOT NULL,
    price_wholesale INTEGER NOT NULL,
    hpp_estimate INTEGER NOT NULL DEFAULT 0,
    min_wholesale_qty INTEGER NOT NULL DEFAULT 6,
    stock INTEGER NOT NULL DEFAULT 0,
    image_url TEXT DEFAULT '',
    lynk_url TEXT DEFAULT '',
    shopee_url TEXT DEFAULT '',
    linkaja_enabled INTEGER NOT NULL DEFAULT 1,
    is_featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (brand_id) REFERENCES brands(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
  )`,

  `CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT NOT NULL UNIQUE,
    total_amount INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    customer_contact TEXT NOT NULL,
    channel TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'awaiting_payment',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price INTEGER NOT NULL,
    subtotal INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  )`,

  `CREATE TABLE IF NOT EXISTS partner_leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_name TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    city TEXT NOT NULL,
    interest_brand TEXT NOT NULL,
    monthly_volume TEXT DEFAULT '1-5 Juta',
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS onboarding_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('retail', 'partner', 'creator')),
    goal TEXT NOT NULL,
    preferred_brand TEXT DEFAULT 'all',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS integration_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL CHECK (provider IN ('tavily', 'firecrawl', 'tinybird', 'linkaja')),
    action TEXT NOT NULL,
    payload_summary TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id)`,
  `CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)`,
  `CREATE INDEX IF NOT EXISTS idx_products_type ON products(product_type)`,
  `CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code)`
];

export const SEED_STATEMENTS = [
  `INSERT OR IGNORE INTO brands (slug, name, tagline, description, category_focus, accent_color, badge_label) VALUES
    ('rasanusantara', 'RasaNusantara', 'Otentik di Setiap Sajian', 'Lini kuliner & bumbu kemasan premium dengan standar sterilisasi modern untuk rumah tangga dan mitra kuliner.', 'Kuliner & Bumbu', '#b45309', 'Heritage Culinary'),
    ('camilia', 'Camilia', 'Teman Santai Berkelas', 'Lini snack artisanal dan paket digital UMKM yang dirancang untuk perputaran cepat di ritel dan sosmed.', 'Snack & Digital', '#0f5c4d', 'Fast-Moving Lifestyle'),
    ('bersihharian', 'BersihHarian', 'Perlindungan Rumah Modern', 'Lini kebutuhan kebersihan harian dengan formula konsentrat dan margin grosir stabil untuk jaringan mitra.', 'Home & Personal Care', '#1e3a8a', 'Daily Essentials')`,

  `INSERT OR IGNORE INTO categories (slug, name, description) VALUES
    ('kuliner-bumbu', 'Kuliner & Bumbu', 'Bumbu instan, sambal kemasan kaca, dan bahan masakan harian.'),
    ('snack-minuman', 'Snack & Minuman', 'Camilan renyah dan paket usaha siap jual untuk ritel maupun bundling.'),
    ('produk-digital', 'Produk Digital & Panduan', 'Template HPP, SOP produksi, dan kit digital siap distribusi via Lynk.id.')`,

  `INSERT OR IGNORE INTO products (
    sku, brand_id, category_id, name, slug, short_desc, full_desc,
    product_type, price_retail, price_wholesale, hpp_estimate, min_wholesale_qty, stock,
    image_url, lynk_url, shopee_url, linkaja_enabled, is_featured
  ) VALUES
    ('RN-SMB-001', 1, 1, 'Sambal Bawang Nusantara Reserve 180g', 'sambal-bawang-nusantara-180g',
     'Sambal bawang botol kaca higienis, tahan 6 bulan suhu ruang.',
     'Diracik dari cabai dan bawang pilihan dengan proses sterilisasi modern. Cocok untuk penjualan ritel Shopee maupun stok warung mitra LinkAja.',
     'physical', 32000, 23500, 15000, 12, 240, '', 'https://lynk.id/luvaresta-group', 'https://shopee.co.id/', 1, 1),
    ('CM-SNK-002', 2, 2, 'Keripik Pisang Lumer Belgian Choco 120g', 'keripik-pisang-lumer-120g',
     'Camilan manis renyah dengan balutan cokelat premium.',
     'Produk fast-moving untuk segmen anak muda dan keluarga. Tersedia harga grosir khusus mitra per karton isi 24 pcs.',
     'physical', 25000, 18500, 11500, 24, 380, '', 'https://lynk.id/luvaresta-group', 'https://shopee.co.id/', 1, 1),
    ('BH-HOM-003', 3, 1, 'Sabun Cuci Piring Jeruk Nipis Konsentrat 800ml', 'sabun-cuci-piring-800ml',
     'Formula konsentrat angkat lemak membandel dengan ekstrak jeruk nipis.',
     'Produk kebutuhan harian berulang (repeat order tinggi) untuk distribusi ke jaringan toko kelontong dan marketplace.',
     'physical', 21000, 15500, 9800, 12, 500, '', '', 'https://shopee.co.id/', 1, 0),
    ('LV-DIG-004', 2, 3, 'Kit Kalkulator HPP & SOP UMKM Kuliner Pro', 'kit-kalkulator-hpp-sop-umkm',
     'Template spreadsheet HPP, margin marketplace & SOP produksi siap pakai.',
     'Produk digital instan yang didistribusikan melalui Lynk.id. Membantu mitra menghitung harga jual aman di Shopee dan LinkAja.',
     'digital', 59000, 39000, 5000, 5, 9999, '', 'https://lynk.id/luvaresta-group', '', 1, 1),
    ('LV-BND-005', 1, 2, 'Paket Usaha Starter UMKM (12 SKU + Kit Digital)', 'paket-usaha-starter-umkm',
     'Bundling 12 produk fisik terlaris + akses panduan jualan digital.',
     'Paket kombinasi fisik dan digital untuk calon reseller. Produk fisik dikirim dari gudang, panduan digital diakses instan via Lynk.id.',
     'bundling', 269000, 225000, 150000, 3, 65, '', 'https://lynk.id/luvaresta-group', 'https://shopee.co.id/', 1, 1)`
];

export function toSqlFile(statements, header) {
  return `${header}\n\n${statements.map((s) => `${s};`).join("\n\n")}\n`;
}
