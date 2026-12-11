# Dokumen UX, Customer Journey & Guided Onboarding

## 1. Prinsip UX Design
- **Editorial Luxury & High Trust:** Menggabungkan tipografi serif (*Cormorant Garamond*) untuk otoritas brand dan sans-serif (*Plus Jakarta Sans*) untuk keterbacaan katalog serta angka harga.
- **Role-Aware Experience:** Tampilan harga dan CTA otomatis menyesuaikan peran pengunjung tanpa memaksa registrasi akun di awal.
- **Zero Dead-End:** Setiap halaman produk selalu menyediakan minimal 2 jalur aksi: *Tambah ke Tas Checkout* atau *Lanjut ke Kanal Resmi (Lynk.id / Shopee)*.

## 2. Peta Customer Journey (4 Tahap)
| Tahap | Tujuan Pengguna | Elemen UI Utama | Output / Event |
| --- | --- | --- | --- |
| **01. Onboarding** | Menentukan peran & kebutuhan | Modal *Guided Onboarding* (3 kartu peran) | `POST /api/onboarding` + set mode harga (`retail`/`wholesale`) |
| **02. Discover** | Mengenal kredibilitas brand | Hero *House of Brands* & kartu sub-brand | Pemilihan sub-brand fokus |
| **03. Explore & Evaluate** | Mencari produk & membandingkan margin | Marketplace filter, *Tier Switch*, kartu SKU | Perbandingan harga ritel vs. mitra & HPP |
| **04. Convert & Distribute** | Membeli atau mendistribusikan produk | Tas Belanja, Checkout QRIS/LinkAja, tombol Lynk.id/Shopee | `POST /api/orders` + event Tinybird |

## 3. Alur Guided Onboarding
1. Pengguna menekan tombol **Onboarding** di navbar atau **Mulai Guided Onboarding** di hero.
2. Pengguna memilih salah satu dari 3 peran:
   - `retail`: Mengaktifkan mode harga B2C & jalur Shopee/Lynk.id.
   - `partner`: Mengaktifkan mode harga grosir B2B, menampilkan minimum order & persentase diskon mitra.
   - `creator`: Mengarahkan fokus ke produk digital/bundling & tautan distribusi Lynk.id.
3. Sistem menyimpan profil sesi ke `onboarding_profiles` (D1), mengirim event ke Tinybird, menutup modal, dan melakukan *smooth scroll* ke Marketplace Internal.
