# PRD: POS Multi-Outlet (Mobile App)
**M — Level Menengah | Platform: 📱 Mobile (React Native + Expo)**

## 1. Ringkasan Produk

Aplikasi POS (Point of Sale) berbasis mobile untuk bisnis retail yang punya beberapa cabang/outlet. Kasir memproses transaksi langsung dari HP/tablet, stok tersinkron near-real-time antar cabang, dan pemilik bisnis (admin) bisa melihat laporan penjualan konsolidasi dari semua outlet dalam satu dashboard — dengan akses yang dibatasi sesuai peran masing-masing (RBAC).

## 2. Latar Belakang & Masalah

Bisnis retail kecil-menengah yang punya lebih dari 1 outlet biasanya mengalami:
- Pencatatan stok terpisah per outlet → tidak ada visibilitas gabungan buat owner.
- Tidak ada pembatasan akses → kasir bisa saja mengubah harga atau melihat laporan keuangan yang seharusnya rahasia.
- Laporan penjualan manual/rekap manual antar cabang, lambat dan rawan salah.

## 3. Tujuan

**Tujuan produk:**
- Kasir bisa menyelesaikan transaksi dengan cepat dari HP.
- Admin bisa melihat laporan penjualan gabungan semua outlet secara real-time.
- Akses fitur dibatasi sesuai role, sehingga data sensitif (laporan keuangan, manajemen user) tidak bisa diakses kasir.

**Tujuan teknis (portfolio value):**
- Menguasai implementasi RBAC yang benar (middleware, permission matrix, bukan sekadar `if role === 'admin'` di frontend saja).
- Menguasai caching strategy dengan Redis untuk mengurangi beban baca database saat pencarian produk.

**Non-goals (di luar scope minggu ini):**
- Integrasi payment gateway asli (pakai dummy/cash saja).
- Mode offline-first.
- Multi-currency, multi-bahasa, program loyalti.
- Distributed locking untuk race condition stok tingkat lanjut (ini konsep minggu 3 — cukup pakai DB transaction sederhana di sini).

## 4. Target Pengguna (Roles)

| Role | Deskripsi | Akses Utama |
|---|---|---|
| **Admin** | Pemilik bisnis | Semua outlet, semua laporan, kelola user & role |
| **Manager** | Kepala 1 outlet | Kelola produk & stok outlet-nya, lihat laporan outlet-nya |
| **Kasir** | Staf kasir per outlet | Hanya transaksi & lihat produk/stok outlet-nya (read-only) |

## 5. Scope

**In scope (wajib selesai minggu ini):**
- Login & autentikasi (JWT)
- RBAC 3 role di atas
- CRUD produk & kategori (dibatasi role)
- Alur transaksi/checkout dari cart sampai struk
- Stok berkurang otomatis saat transaksi (DB transaction, no oversell)
- Caching Redis untuk daftar produk & stok
- Laporan harian per outlet + laporan konsolidasi (admin)

**Out of scope (dicatat sebagai "Next Iteration" di README, jangan dikerjakan minggu ini supaya tidak molor):**
- Payment gateway real
- Barcode scanner hardware
- Distributed lock antar-outlet (nyusul minggu 3)
- Diskon kompleks / approval manager

## 6. User Stories

- Sebagai **kasir**, saya ingin mencari produk lewat nama/SKU supaya transaksi cepat.
- Sebagai **kasir**, saya ingin menyelesaikan transaksi dan mendapat struk (view + share/export) supaya ada bukti ke pembeli.
- Sebagai **manager**, saya ingin melihat stok outlet saya secara real-time supaya tahu kapan harus restock.
- Sebagai **manager**, saya ingin mengelola daftar produk & harga di outlet saya.
- Sebagai **admin**, saya ingin melihat laporan penjualan gabungan semua outlet supaya bisa ambil keputusan bisnis.
- Sebagai **admin**, saya ingin mengatur role user supaya staf tidak bisa akses data di luar wewenangnya.
- Sebagai **kasir/manager**, saya **tidak** ingin (dan tidak boleh) bisa membuka menu manajemen user — di luar wewenang saya.

## 7. Functional Requirements

### 7.1 Autentikasi & RBAC
- Login via email + password → JWT token (expiry 24 jam, refresh token opsional kalau sempat).
- Password di-hash dengan bcrypt.
- Middleware backend cek role di **setiap** endpoint terproteksi (bukan cuma disembunyikan di UI).
- Navigasi mobile berbeda per role (kasir → langsung ke layar POS; manager → dashboard outlet; admin → dashboard semua outlet + menu user management).

### 7.2 Manajemen Produk & Kategori
- CRUD kategori & produk (nama, SKU, harga, kategori).
- Kasir: read-only. Manager: CRUD untuk outlet-nya. Admin: CRUD semua.

### 7.3 Transaksi / Checkout
- Cari & tambah produk ke keranjang.
- Ubah kuantitas, hapus item.
- Pilih metode pembayaran (cash / dummy card — tanpa payment gateway asli).
- Selesaikan transaksi → stok berkurang dalam 1 DB transaction (kalau stok tidak cukup, transaksi gagal & rollback, tidak boleh stok minus).
- Tampilkan struk (bisa di-share sebagai gambar/PDF).

### 7.4 Sinkronisasi Stok Antar Outlet
- Katalog produk bisa dibagi (SKU sama), tapi **stok dihitung per outlet** (tabel `stocks` terpisah per `outlet_id`).
- Saat transaksi terjadi di outlet A, dashboard admin (yang melihat semua outlet) ter-update tanpa perlu refresh manual — cukup polling ringan (misal tiap 5-10 detik) yang membaca dari cache Redis, bukan hit database langsung tiap kali. (WebSocket real-time full akan dipelajari di project minggu 5 & 9 — di sini cukup polling+cache dulu, jangan over-engineer.)

### 7.5 Caching Strategy (Redis)
- Cache daftar produk & stok per outlet, TTL ± 60 detik.
- Saat ada transaksi baru / update stok manual → **invalidate** cache outlet terkait (bukan tunggu TTL habis), supaya data tidak basi.
- Cache juga dipakai untuk laporan konsolidasi admin (recompute tiap ada transaksi baru, atau cache dengan TTL pendek).

### 7.6 Laporan
- Laporan harian per outlet: total transaksi, total revenue, produk terlaris.
- Laporan konsolidasi (admin): breakdown per outlet + total gabungan.
- Chart sederhana (bar chart revenue per outlet, misal pakai `react-native-chart-kit`).

## 8. Non-Functional Requirements

| Aspek | Requirement |
|---|---|
| Performance | Pencarian produk merespons < 300ms (lewat cache Redis, bukan query DB langsung tiap ketik) |
| Security | Password hashed (bcrypt), JWT dengan expiry, role check di backend (bukan cuma frontend) |
| Reliability | Stok tidak boleh minus — pakai DB transaction saat deduct stock |
| Usability | UI kasir dioptimasi 1 tangan, tombol besar, minim langkah untuk transaksi cepat |

## 9. Arsitektur Teknis

```mermaid
flowchart LR
    A[React Native App - Expo] -->|REST API + JWT| B[FastAPI Backend]
    B --> C[(PostgreSQL)]
    B --> D[(Redis Cache)]
    B -->|invalidate on write| D
    D -->|cache hit| B
```

- **Frontend**: React Native (Expo) — layar: Login, POS/Checkout, Daftar Produk, Stok, Laporan, Manajemen User (khusus admin).
- **Backend**: FastAPI — REST API, dependency injection untuk auth & role-check.
- **Database**: PostgreSQL.
- **Cache**: Redis — cache-aside pattern (baca dari cache dulu, kalau miss baru query DB & simpan ke cache).

## 10. Data Model (ERD Sederhana)

```
users            outlets           categories
- id             - id              - id
- name           - name            - name
- email          - address
- password_hash
- role (enum: admin/manager/kasir)
- outlet_id (nullable, admin = null)

products                stocks                    transactions
- id                     - id                      - id
- sku                    - product_id (FK)         - outlet_id (FK)
- name                   - outlet_id (FK)          - cashier_id (FK -> users)
- category_id (FK)       - quantity                - total
- price                  - updated_at              - payment_method
                                                     - created_at

transaction_items
- id
- transaction_id (FK)
- product_id (FK)
- qty
- price_at_transaction
```

## 11. Contoh API Endpoints

| Method | Endpoint | Role yang Boleh Akses |
|---|---|---|
| POST | `/auth/login` | Semua (public) |
| GET | `/products?outlet_id=` | Admin, Manager, Kasir |
| POST | `/products` | Admin, Manager |
| PUT | `/products/:id` | Admin, Manager |
| GET | `/outlets/:id/stock` | Admin, Manager, Kasir |
| POST | `/transactions` | Kasir, Manager |
| GET | `/reports/daily?outlet_id=` | Admin, Manager |
| GET | `/reports/consolidated` | **Admin only** |
| GET | `/users` | **Admin only** |
| POST | `/users` (buat akun kasir/manager baru) | **Admin only** |

## 12. RBAC Permission Matrix

| Resource / Aksi | Admin | Manager | Kasir |
|---|---|---|---|
| Lihat produk & stok (outlet sendiri) | ✅ | ✅ | ✅ |
| Lihat produk & stok (semua outlet) | ✅ | ❌ | ❌ |
| Tambah/edit produk | ✅ | ✅ (outlet sendiri) | ❌ |
| Buat transaksi | ✅ | ✅ | ✅ |
| Lihat laporan outlet sendiri | ✅ | ✅ | ❌ |
| Lihat laporan konsolidasi semua outlet | ✅ | ❌ | ❌ |
| Kelola user (buat/hapus akun) | ✅ | ❌ | ❌ |

## 13. Rencana Kerja 7 Hari

| Hari | Fokus | Commit |
|---|---|---|
| Senin | Setup: `expo init`, `FastAPI` init, `docker-compose` (PostgreSQL + Redis), desain skema DB, migrasi awal | `init: setup project + skema DB` |
| Selasa | Auth (JWT) + RBAC middleware backend + layar Login mobile | `feat: auth & RBAC middleware` |
| Rabu | CRUD produk/kategori + model stok per outlet + seed data 2-3 outlet dummy | `feat: product & stock management` |
| Kamis | Alur transaksi/checkout (cart → bayar → deduct stock via DB transaction) + layar struk | `feat: transaction & checkout flow` |
| Jumat | Caching Redis (cache-aside + invalidation) untuk produk/stok + unit test RBAC & stock deduction | `feat: redis caching + test` |
| Sabtu | Laporan harian & konsolidasi + chart + fix bug dari testing | `feat: reports dashboard` + `fix: bug fixes` |
| Minggu | Polish UI, `README.md`, screenshot/demo GIF, deploy backend (Render) + build APK (`eas build`) | `docs: README + demo + deploy` |

## 14. Success Metrics (Definition of Done)

- [ ] Bisa login sebagai 3 role berbeda dengan tampilan/akses yang benar sesuai matrix di atas.
- [ ] Transaksi end-to-end berhasil: cart → bayar → struk → stok berkurang di database.
- [ ] Stok tidak pernah minus meski dicoba transaksi dengan stok kurang.
- [ ] Endpoint yang dibatasi role, kalau diakses role yang salah, mengembalikan `403 Forbidden` (dites manual via Postman/curl, bukan cuma disembunyikan di UI).
- [ ] Cache Redis terbukti bekerja (bisa ditunjukkan lewat logging: cache hit vs cache miss).
- [ ] README lengkap: cara run, arsitektur singkat, demo GIF/video, daftar "Next Iteration".
- [ ] Minimal 5-7 commit tersebar di sepanjang minggu (bukan numpuk di 1 hari).

## 15. Risiko & Asumsi

- **Asumsi**: transaksi dummy (cash/simulasi), tanpa payment gateway asli.
- **Risiko**: 1 minggu solo cukup mepet kalau baru pertama kali pakai Expo/FastAPI. Mitigasi: jangan reinvent boilerplate auth dari nol, boleh pakai starter template resmi Expo/FastAPI, fokus effort ke bagian unik (RBAC + caching), bukan ke setup dasar.
- **Risiko**: scope creep (tergoda nambah fitur pembayaran asli/barcode). Mitigasi: apapun yang di luar section 5 "In scope", masukkan ke README bagian "Next Iteration", jangan dikerjakan sekarang.

## 16. Lampiran — Istilah Singkat

- **RBAC (Role-Based Access Control)**: sistem pembatasan akses berdasarkan peran user, diterapkan di level backend (middleware), bukan cuma disembunyikan di UI.
- **Cache-aside pattern**: strategi caching di mana aplikasi cek cache dulu; kalau tidak ada (cache miss), baru query database dan simpan hasilnya ke cache untuk request berikutnya.
- **Cache invalidation**: proses menghapus/memperbarui data di cache saat data aslinya berubah, supaya user tidak melihat data basi.
