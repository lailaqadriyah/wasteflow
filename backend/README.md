# WasteFlow — Backend API

Backend REST API untuk **WasteFlow** (Sistem Pendukung Keputusan Alokasi Pengolahan Sampah TPS3R), dibangun menggunakan **Express.js**, **Prisma ORM**, dan **Supabase (PostgreSQL)**.

## Tech Stack

- **Runtime & Framework:** Node.js + Express 5
- **ORM & Database:** Prisma (`@prisma/client`) + Supabase PostgreSQL
- **Validation & Auth:** Joi + JWT (`jsonwebtoken`) + `bcryptjs`
- **ML/AI Client:** Axios (meneruskan proses optimasi PuLP & analisis Gemini ke service eksternal atau mode mock lokal)

## Struktur Direktori

```text
backend/
├── prisma/
│   ├── schema.prisma         # Skema database PostgreSQL (10 model)
│   └── seed.js               # Seeder data demo (user, fasilitas, material, rute, batch)
├── src/
│   ├── config/
│   │   └── prisma.js         # Instance PrismaClient
│   ├── controllers/
│   │   ├── ai.controller.js
│   │   ├── auth.controller.js
│   │   ├── dashboard.controller.js
│   │   ├── facility.controller.js
│   │   ├── intake.controller.js
│   │   └── optimization.controller.js
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   └── validate.middleware.js
│   ├── routes/
│   │   ├── auth.route.js
│   │   └── index.js          # Prefix /api/v1
│   ├── services/
│   │   └── mlClient.service.js # Adapter ke ML_SERVICE_URL + ML_MOCK_MODE
│   ├── utils/
│   │   └── appError.js
│   ├── validations/
│   │   ├── auth.validation.js
│   │   ├── facility.validation.js
│   │   ├── intake.validation.js
│   │   └── optimization.validation.js
│   └── index.js              # Entry point Express
├── env.example
└── package.json
```

## Konfigurasi Environment

Salin `env.example` menjadi `.env` lalu sesuaikan nilainya:

```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Supabase PostgreSQL (Transaction Pooler & Direct Session Pooler)
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-1-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres"

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key
JWT_EXPIRY=24h
JWT_REFRESH_EXPIRY=7d

# Service ML / Optimasi & Gemini AI
ML_SERVICE_URL=http://localhost:8000
ML_SERVICE_TIMEOUT_MS=30000
ML_MOCK_MODE=true
```

> Set `ML_MOCK_MODE=true` untuk pengujian lokal sebelum service ML (Python/PuLP/Gemini) dihubungkan.

## Menjalankan Secara Lokal

1. Masuk ke folder `backend`:
   ```bash
   cd backend
   ```
2. Install dependensi:
   ```bash
   npm install
   ```
3. Generate Prisma Client, sinkronkan skema ke Supabase, dan jalankan seeder:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
4. Jalankan server development:
   ```bash
   npm run dev
   ```
   Server berjalan di `http://localhost:3000` (health check: `GET /health`).

### Akun Demo Seeder

- **Admin:** `admin@wasteflow.id` / `Password123!`
- **Operator:** `operator@wasteflow.id` / `Password123!`

## Daftar Endpoint (`/api/v1`)

- **Health Check:** `GET /health`
- **Auth:**
  - `POST /api/v1/auth/register`
  - `POST /api/v1/auth/login`
  - `GET /api/v1/auth/me`
- **Dashboard:**
  - `GET /api/v1/dashboard`
- **Master & Fasilitas:**
  - `GET /api/v1/facilities`
  - `GET /api/v1/materials`, `POST /api/v1/materials`, `PUT /api/v1/materials/:id`, `DELETE /api/v1/materials/:id`
  - `GET /api/v1/routes`, `POST /api/v1/routes`, `PUT /api/v1/routes/:id`
- **Waste Intake:**
  - `GET /api/v1/intakes`, `GET /api/v1/intakes/:id`, `POST /api/v1/intakes`
- **Optimasi & Validasi:**
  - `GET /api/v1/optimization/validate/:batch_id`
  - `POST /api/v1/optimization/run`
  - `GET /api/v1/optimization/runs`, `GET /api/v1/optimization/runs/:id`
- **AI Analysis:**
  - `POST /api/v1/optimization/runs/:id/analysis`
  - `GET /api/v1/ai/history`, `GET /api/v1/ai/analyses/:id`
