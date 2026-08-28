# 🛒 POS Multi-Outlet (Point of Sale)

Aplikasi Point of Sale (POS) modern full-stack multi-cabang/outlet dengan dukungan **Role-Based Access Control (RBAC)**, **Redis Cache-Aside Pattern**, dan **Atomic Stock Transaction** (PostgreSQL).

---

## 🚀 Fitur Utama

- 🔐 **Autentikasi & RBAC Ketat**: 3 Peran (`Admin`, `Manager`, `Kasir`) dengan verifikasi token JWT & permission middleware di setiap endpoint backend.
- 🏬 **Multi-Outlet Support**: Manajemen katalog produk bersama dengan penghitungan & pelacakan stok terisolasi per cabang/outlet.
- ⚡ **Redis Caching**: Implementasi strategi *Cache-Aside* dengan invalidasi otomatis saat transaksi/update stok untuk respon pencarian berkecepatan tinggi (<300ms).
- 🧾 **Layar Kasir Cepat (POS)**: Antarmuka intuitif dengan pencarian instan, filter kategori, keranjang belanja dinamis, pilihan metode pembayaran, dan cetak struk.
- 🛡️ **Anti-Oversell (Atomic Transactions)**: Deduct stok menggunakan DB-level locking (`SELECT FOR UPDATE`) dan transaksi atomik — mencegah stok minus akibat race condition.
- 📊 **Laporan & Dashboard Visual**:
  - **Kasir/Manager**: Laporan harian & produk terlaris per outlet.
  - **Admin**: Dashboard konsolidasi semua cabang dengan visualisasi Bar Chart revenue.
- 👥 **Manajemen Pengguna & Cabang**: Khusus Admin untuk membuat akun staf dan mengelola outlet.

---

## 🛠️ Tech Stack

| Layer | Teknologi |
|---|---|
| **Frontend** | React (Vite), React Router v6, Axios, Recharts, React Icons, Vanilla CSS Design System |
| **Backend** | FastAPI (Python 3.10+), SQLAlchemy 2.0 (Async), Pydantic v2, Passlib (Bcrypt), Python-JOSE (JWT) |
| **Database** | PostgreSQL 15 (Docker) |
| **Caching** | Redis 7 (Docker) |

---

## 🏗️ Arsitektur Sistem

```
┌─────────────────────────┐
│   React Frontend (Vite) │
│       (Port 5173)       │
└────────────┬────────────┘
             │ REST API + JWT
             ▼
┌─────────────────────────┐
│     FastAPI Backend     │
│       (Port 8000)       │
└──────┬────────────┬─────┘
       │            │
       │ Cache Miss │ Cache Hit / Invalidation
       ▼            ▼
┌──────────────┐ ┌─────────────┐
│  PostgreSQL  │ │ Redis Cache │
│ (Port 5432)  │ │ (Port 6379) │
└──────────────┘ └─────────────┘
```

---

## 📋 Permission Matrix (RBAC)

| Resource / Aksi | Admin | Manager | Kasir |
|---|:---:|:---:|:---:|
| Lihat produk & stok (outlet sendiri) | ✅ | ✅ | ✅ |
| Lihat produk & stok (semua outlet) | ✅ | ❌ | ❌ |
| Tambah / edit / hapus produk & kategori | ✅ | ✅ | ❌ |
| Transaksi / Checkout POS | ✅ | ✅ | ✅ |
| Update stok outlet sendiri | ✅ | ✅ | ❌ |
| Laporan harian outlet sendiri | ✅ | ✅ | ❌ |
| Laporan konsolidasi semua outlet | ✅ | ❌ | ❌ |
| Manajemen User (CRUD User) | ✅ | ❌ | ❌ |

---

## ⚡ Panduan Menjalankan Project (Quick Start)

### 1. Prasyarat
- Docker Desktop
- Python 3.10+
- Node.js 18+

### 2. Jalankan Database & Cache
```bash
docker-compose up -d
```

### 3. Setup & Jalankan Backend
```bash
cd backend
python -m venv venv

# Windows:
venv\Scripts\activate

# Linux/Mac:
# source venv/bin/activate

pip install -r requirements.txt

# Seed data awal (3 outlet, 7 users, 15 produk):
python -m app.seed

# Jalankan server FastAPI:
uvicorn app.main:app --reload --port 8000
```
API Documentation (Swagger UI): `http://localhost:8000/docs`

### 4. Setup & Jalankan Frontend
```bash
cd ../frontend
npm install
npm run dev
```
Buka di browser: `http://localhost:5173`

---

## 🔑 Akun Demo (Quick Login)

| Role | Email | Password | Cabang |
|---|---|---|---|
| **Admin** | `admin@pos.com` | `password123` | Semua Cabang |
| **Manager** | `manager.jkt@pos.com` | `password123` | Outlet Jakarta |
| **Manager** | `manager.bdg@pos.com` | `password123` | Outlet Bandung |
| **Kasir** | `kasir.jkt@pos.com` | `password123` | Outlet Jakarta |
| **Kasir** | `kasir.bdg@pos.com` | `password123` | Outlet Bandung |

*(Di halaman login web terdapat tombol **Demo Quick Login** untuk masuk dengan 1 klik tanpa mengetik).*

---

## 🗺️ Next Iteration (Roadmap)
- [ ] Real Payment Gateway Integration (Midtrans / Xendit / Stripe)
- [ ] Hardware Barcode & Thermal Receipt Printer Integration
- [ ] Distributed Lock (Redlock) untuk transaksi multi-region
- [ ] Offline-first sync support
