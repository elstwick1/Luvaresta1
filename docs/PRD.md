# Product Requirements Document (PRD) — Luvaresta Group v2.0

## 1. Visi & Arsitektur Produk
**Luvaresta Group** adalah platform *House of Brands* dan *Internal Marketplace* (mengadopsi arsitektur multi-brand seperti Unilever) yang dibangun di atas **Cloudflare Full-Stack** dan dieksekusi operasionalnya menggunakan **Genspark AI**. Platform ini menjadi pusat kendali brand, katalog SKU (fisik, digital, bundling), serta jembatan distribusi ke **Lynk.id**, **Shopee**, dan pembayaran **QRIS LinkAja**.

## 2. Target Pengguna (Personas)
1. **Pembeli Ritel (B2C):** Konsumen akhir yang mengenal brand lewat web utama lalu membeli satuan via checkout web, Shopee, atau Lynk.id.
2. **Mitra / Reseller / Warung (B2B):** Pemilik toko atau agen UMKM yang membutuhkan harga grosir, minimum order jelas, dan transparansi margin.
3. **Kreator / Affiliate:** Mitra promosi yang mendistribusikan produk digital dan paket bundling melalui tautan cepat Lynk.id.
4. **Admin / Tim Eksekusi (Genspark AI Operator):** Pengelola katalog, riset tren, dan kampanye pemasaran.

## 3. Ruang Lingkup Fitur (Scope)
- **Brand House Showcase:** Profil brand induk + 3 sub-brand (*RasaNusantara*, *Camilia*, *BersihHarian*).
- **Guided Onboarding:** Pemilihan peran pengguna di awal sesi untuk menyesuaikan mode harga (Ritel vs. Grosir).
- **Internal Marketplace:** Filter multi-kriteria (brand, kategori, tipe produk, pencarian kata kunci), kartu produk, modal detail, dan tas belanja multi-item.
- **Channel Routing:** Tautan distribusi otomatis ke Lynk.id & Shopee serta checkout QRIS LinkAja.
- **Intelligence Console:** Integrasi Tavily (riset pasar), Firecrawl (ekstraksi katalog referensi), dan Tinybird (event analytics).

## 4. Kriteria Keberhasilan
- Pengunjung dapat berpindah mulus dari *Brand Discovery* ke *Checkout/Distribusi* dalam <= 3 klik.
- Data katalog, order, onboarding, dan log integrasi tersimpan konsisten di Cloudflare D1.
- Seluruh aset copywriting dan SKU dapat diproduksi cepat lewat Master System Prompt di Genspark AI.
