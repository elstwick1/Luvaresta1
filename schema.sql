-- Luvaresta Enterprise Cloudflare D1 Schema v2.1 (idempotent, aman dijalankan berulang)
-- Auto-generated dari src/sql.js — jangan edit manual.

CREATE TABLE IF NOT EXISTS brands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    category_focus TEXT NOT NULL,
    accent_color TEXT DEFAULT '#0f5c4d',
    badge_label TEXT DEFAULT 'Signature Line'
  );

CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL
  );

CREATE TABLE IF NOT EXISTS products (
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
  );

CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT NOT NULL UNIQUE,
    total_amount INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    customer_contact TEXT NOT NULL,
    channel TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'awaiting_payment',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price INTEGER NOT NULL,
    subtotal INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

CREATE TABLE IF NOT EXISTS partner_leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_name TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    city TEXT NOT NULL,
    interest_brand TEXT NOT NULL,
    monthly_volume TEXT DEFAULT '1-5 Juta',
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE IF NOT EXISTS onboarding_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('retail', 'partner', 'creator')),
    goal TEXT NOT NULL,
    preferred_brand TEXT DEFAULT 'all',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE IF NOT EXISTS integration_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL CHECK (provider IN ('tavily', 'firecrawl', 'tinybird', 'linkaja')),
    action TEXT NOT NULL,
    payload_summary TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);

CREATE INDEX IF NOT EXISTS idx_products_type ON products(product_type);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
