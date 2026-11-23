# WasteFlow

**WasteFlow** adalah Sistem Pendukung Keputusan (Decision Support System) berbasis web untuk membantu pengelola dan operator **TPS3R** (Tempat Pengolahan Sampah Reduce-Reuse-Recycle) menentukan alokasi pengolahan sampah secara multi-objektif—menyeimbangkan efisiensi biaya, pemulihan material (*material recovery*), dan pengurangan residu akhir.

## Arsitektur Proyek

Repository ini terdiri dari dua bagian utama:

| Folder | Teknologi | Dokumentasi |
| :--- | :--- | :--- |
| `frontend/` | React 19, Vite, Tailwind CSS v4 | [frontend/README.md](frontend/README.md) |
| `backend/` | Express.js, Prisma ORM, Supabase (PostgreSQL) | [backend/README.md](backend/README.md) |

## Fitur Utama

1. **Dashboard:** Ringkasan 4 KPI utama, komposisi material masuk, utilisasi kapasitas jalur, riwayat optimasi, dan cuplikan AI Insight.
2. **Waste Management:** Pencatatan batch sampah masuk (*Field Data* / *Synthetic Data*) beserta kuantitas tiap material.
3. **Facility Configuration:** Pengaturan kapasitas jalur pengolahan, kompatibilitas material–jalur, biaya (`Rp/kg`), serta *recovery* & *residual yield*.
4. **Optimization:** Pemeriksaan kelayakan (*Readiness Checklist*), pengaturan bobot prioritas multi-objektif, hasil alokasi, dan perbandingan *Baseline Greedy*.
5. **Scenario Analysis & AI Insights:** Perbandingan 4 skenario prioritas dan interpretasi hasil berbantuan AI.
6. **History & Auth:** Arsip riwayat optimasi/AI serta autentikasi pengguna (`/login`, `/register`).

## Menjalankan Secara Lokal

Jalankan Backend dan Frontend pada dua terminal terpisah:

```bash
# Terminal 1 — Backend
cd backend
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```
