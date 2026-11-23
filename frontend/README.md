# WasteFlow — Frontend

Antarmuka web **WasteFlow** (Sistem Pendukung Keputusan Alokasi Pengolahan Sampah TPS3R) dibangun menggunakan **React**, **Vite**, dan **Tailwind CSS v4** dengan desain **Clean Eco-Tech Dashboard**.

## Tech Stack

- **Framework:** React 19 + Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** Lucide React
- **State & API Sync:** React Context (`src/lib/store.tsx`) terhubung ke Express REST API (`/api/v1`) dengan *fallback* data prototipe saat offline

## Struktur Direktori

```text
frontend/
├── public/
│   └── favicon.png           # Logo tab browser WasteFlow
├── src/
│   ├── assets/               # Ilustrasi & ikon KPI
│   ├── lib/
│   │   ├── data.ts           # Tipe data, preset bobot, & data awal
│   │   ├── diagnose.ts       # Pemeriksaan kelayakan (Readiness Checklist)
│   │   ├── format.ts         # Formatter angka, kg, Rp, persen, & tanggal
│   │   └── store.tsx         # State global, sinkronisasi URL route & API backend
│   ├── views/
│   │   ├── AuthPage.tsx      # Halaman Login (/login) & Register (/register)
│   │   ├── Dashboard.tsx     # Ringkasan KPI, komposisi sampah, & utilisasi jalur
│   │   ├── Waste.tsx         # Daftar batch intake & detail batch
│   │   ├── Facility.tsx      # Konfigurasi jalur, kapasitas, biaya, & yield
│   │   ├── Optimization.tsx  # Readiness checklist, bobot prioritas, & hasil run
│   │   ├── Scenario.tsx      # Perbandingan 4 skenario bobot prioritas
│   │   ├── AiInsights.tsx    # Interpretasi & rekomendasi berbasis AI
│   │   └── History.tsx       # Riwayat run optimasi & analisis AI
│   ├── App.tsx
│   ├── IntakeDrawer.tsx      # Form drawer pencatatan batch intake baru
│   ├── Shell.tsx             # Sidebar, topbar, breadcrumb, & toast
│   ├── shared.tsx            # Komponen grafik & tabel alokasi bersama
│   ├── ui.tsx                # Komponen UI dasar (Card, Btn, Field, Table, dll.)
│   ├── index.css             # Design tokens & Tailwind config
│   └── main.jsx
├── index.html
├── package.json
├── vercel.json               # Rewrite SPA untuk deployment Vercel
└── vite.config.js            # Konfigurasi Vite & proxy /api ke backend
```

## Daftar Halaman & Route

| Route | Halaman | Keterangan |
| :--- | :--- | :--- |
| `/` | Dashboard | Ringkasan operasional, 4 KPI utama, grafik komposisi & utilisasi |
| `/waste` | Waste Management | Daftar batch intake, filter, & detail komposisi batch |
| `/facility` | Facility Configuration | Pengaturan kapasitas jalur & matriks material–rute |
| `/optimization` | Optimization | Validasi kelayakan, pengaturan bobot, & hasil alokasi |
| `/scenario` | Scenario Analysis | Perbandingan skenario *Balanced*, *Cost*, *Recovery*, *Residual* |
| `/ai-insights` | AI Insights | Ringkasan insight, interpretasi trade-off, & rekomendasi AI |
| `/history` | History | Riwayat run optimasi & riwayat analisis AI |
| `/login` | Login | Halaman masuk akun pengguna |
| `/register` | Register | Halaman pendaftaran akun baru |

## Menjalankan Secara Lokal

1. Masuk ke folder `frontend`:
   ```bash
   cd frontend
   ```
2. Install dependensi:
   ```bash
   npm install
   ```
3. *(Opsional)* Salin `.env.example` menjadi `.env` jika ingin mengarahkan API ke URL khusus:
   ```env
   VITE_API_BASE_URL=/api/v1
   ```
   Secara default di development, `vite.config.js` mem-proxy `/api` ke `http://127.0.0.1:3000`.
4. Jalankan server development:
   ```bash
   npm run dev
   ```
   Aplikasi berjalan di `http://localhost:5173`.
5. Build untuk produksi:
   ```bash
   npm run build
   ```

## Deployment di Vercel

- File `vercel.json` sudah tersedia untuk menangani routing SPA (`/(.*) -> /index.html`).
- Di pengaturan project Vercel, pastikan **Root Directory** diisi **`frontend`**.
- Tambahkan Environment Variable `VITE_API_BASE_URL` yang mengarah ke URL backend produksi (contoh: `https://api-domain.com/api/v1`).
