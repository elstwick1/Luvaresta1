# Spesifikasi Database Cloudflare D1, R2 & KV

## 1. Skema Tabel Relasional D1 (`schema.sql`)
1. **`brands`**: Menyimpan sub-brand (`id`, `slug`, `name`, `tagline`, `description`, `category_focus`, `accent_color`, `badge_label`).
2. **`categories`**: Menyimpan kategori katalog (`id`, `slug`, `name`, `description`).
3. **`products`**: Menyimpan master SKU (`id`, `sku`, `brand_id`, `category_id`, `name`, `slug`, `short_desc`, `full_desc`, `product_type`, `price_retail`, `price_wholesale`, `hpp_estimate`, `min_wholesale_qty`, `stock`, `image_url`, `lynk_url`, `shopee_url`, `linkaja_enabled`, `is_featured`, `created_at`).
4. **`orders`**: Header transaksi (`id`, `order_code`, `total_amount`, `customer_name`, `customer_contact`, `channel`, `payment_method`, `status`, `created_at`).
5. **`order_items`**: Detail item per order (`id`, `order_id`, `product_id`, `quantity`, `unit_price`, `subtotal`).
6. **`partner_leads`**: Prospek distributor/mitra B2B (`business_name`, `owner_name`, `whatsapp`, `city`, `interest_brand`, `monthly_volume`, `status`).
7. **`onboarding_profiles`**: Data peran dan tujuan pengunjung dari *Guided Onboarding*.
8. **`integration_logs`**: Catatan audit pemanggilan Tavily, Firecrawl, Tinybird, dan LinkAja.

## 2. Storage Pendukung
- **Cloudflare R2 (`MEDIA`):** Menyimpan gambar produk beresolusi tinggi dan file produk digital (PDF/ZIP).
- **Cloudflare KV (`CACHE`):** Menyimpan cache daftar brand agar beban kueri D1 tetap rendah.
