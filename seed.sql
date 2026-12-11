-- Seed data Luvaresta v2.1 (idempotent: INSERT OR IGNORE)
-- Auto-generated dari src/sql.js — jangan edit manual.

INSERT OR IGNORE INTO brands (slug, name, tagline, description, category_focus, accent_color, badge_label) VALUES
    ('rasanusantara', 'RasaNusantara', 'Otentik di Setiap Sajian', 'Lini kuliner & bumbu kemasan premium dengan standar sterilisasi modern untuk rumah tangga dan mitra kuliner.', 'Kuliner & Bumbu', '#b45309', 'Heritage Culinary'),
    ('camilia', 'Camilia', 'Teman Santai Berkelas', 'Lini snack artisanal dan paket digital UMKM yang dirancang untuk perputaran cepat di ritel dan sosmed.', 'Snack & Digital', '#0f5c4d', 'Fast-Moving Lifestyle'),
    ('bersihharian', 'BersihHarian', 'Perlindungan Rumah Modern', 'Lini kebutuhan kebersihan harian dengan formula konsentrat dan margin grosir stabil untuk jaringan mitra.', 'Home & Personal Care', '#1e3a8a', 'Daily Essentials');

INSERT OR IGNORE INTO categories (slug, name, description) VALUES
    ('kuliner-bumbu', 'Kuliner & Bumbu', 'Bumbu instan, sambal kemasan kaca, dan bahan masakan harian.'),
    ('snack-minuman', 'Snack & Minuman', 'Camilan renyah dan paket usaha siap jual untuk ritel maupun bundling.'),
    ('produk-digital', 'Produk Digital & Panduan', 'Template HPP, SOP produksi, dan kit digital siap distribusi via Lynk.id.');

INSERT OR IGNORE INTO products (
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
     'bundling', 269000, 225000, 150000, 3, 65, '', 'https://lynk.id/luvaresta-group', 'https://shopee.co.id/', 1, 1);
