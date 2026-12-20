# EchoMarket

EchoMarket adalah marketplace barang daur ulang dengan Echomunitas dan EchoBot, asisten belanja yang memakai katalog produk. Aplikasi React/Vite memanggil REST API NestJS. Backend mengelola autentikasi JWT, menyimpan data melalui Prisma dan Neon PostgreSQL, serta menghubungi Gemini atau Groq untuk EchoBot.

## Struktur repositori

| Folder | Isi |
| --- | --- |
| `frontend/` | Aplikasi React, konfigurasi Vite, dan konfigurasi deploy Vercel |
| `backend/src/` | Modul NestJS, controller, service, DTO, dan unit test |
| `backend/prisma/` | Schema PostgreSQL, migrasi, dan seed data demo |
| `backend/test/` | Pengujian end-to-end |
| `docs/` | Dokumentasi proyek |

## Menjalankan secara lokal

Gunakan Node.js 22 dan npm. Salin `backend/.env.example` ke `backend/.env` dan `frontend/.env.example` ke `frontend/.env`. Gunakan database pengembangan untuk migrasi lokal dan seed demo.

| Variabel | Lokasi | Fungsi |
| --- | --- | --- |
| `DATABASE_URL`, `DIRECT_URL` | Backend | URL Neon pooled untuk aplikasi dan URL direct untuk migrasi |
| `JWT_SECRET` | Backend | Secret penandatangan JWT. Gunakan nilai acak yang unik. |
| `CORS_ORIGIN` | Backend | Origin frontend yang diizinkan. Pisahkan dengan koma jika ada beberapa. |
| `GEMINI_API_KEY`, `GROQ_API_KEY` | Backend | Kredensial penyedia AI. Gemini dicoba terlebih dahulu jika dikonfigurasi. |
| `VITE_API_URL` | Frontend | URL dasar REST API, termasuk akhiran `/api` |

Jalankan backend dari terminal pertama.

```bash
cd backend
npm ci
npm run db:migrate
npm run db:seed
npm run start:dev
```

Jalankan frontend dari terminal kedua.

```bash
cd frontend
npm ci
npm run dev
```

- Frontend lokal tersedia di `http://localhost:5173`.
- Backend lokal menyediakan REST API di `http://localhost:3000/api`, Swagger di `http://localhost:3000/api/docs`, dan health check di `http://localhost:3000/health`.

## Ringkasan API

| Rute | Fungsi |
| --- | --- |
| `GET /health` | Memeriksa status server |
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Registrasi, login, dan akun aktif |
| `GET /api/categories`, `GET /api/products` | Kategori dan daftar produk |
| `/api/cart`, `/api/orders` | Keranjang dan pesanan |
| `/api/profile`, `/api/addresses` | Profil pengguna dan alamat |
| `/api/community/posts`, `GET /api/community/tutorials` | Postingan dan tutorial Echomunitas |
| `POST /api/ai/chat` | Tanya EchoBot tentang katalog produk |

Swagger mendokumentasikan parameter, payload, dan kebutuhan autentikasi. Gunakan tombol **Authorize** untuk menguji rute terproteksi dengan token dari respons login.

## Pengujian dan build

Dari folder `backend/`, jalankan `npm test -- --runInBand` untuk unit test, `npm run test:e2e -- --runInBand` untuk pengujian end-to-end, dan `npm run build` untuk membuat build produksi. Dari folder `frontend/`, jalankan `npm run build` untuk menghasilkan `dist/`.

## Deployment

1. **Neon.** Siapkan branch atau database produksi yang memang diperuntukkan untuk EchoMarket. Ambil connection string pooled dan direct dari dashboard Neon.
2. **Render.** Impor `render.yaml` sebagai Blueprint dari branch Git yang akan dirilis. Blueprint menggunakan Web Service gratis di Singapura, menjalankan migrasi Prisma saat startup, dan memeriksa `/health`. Masukkan `DATABASE_URL`, `DIRECT_URL`, dan `GEMINI_API_KEY` di dashboard Render. Render membuat `JWT_SECRET` untuk layanan. Seed lokal membuat akun demo, jadi gunakan seed tersebut hanya pada database pengembangan.
3. **Vercel.** Impor repo, pilih Root Directory `frontend`, dan set `VITE_API_URL` ke URL API Render dengan akhiran `/api`, misalnya `https://<layanan>.onrender.com/api`. Konfigurasi Vercel meneruskan rute React ke `index.html` saat halaman dibuka langsung atau di-refresh.
4. **Hubungkan frontend dan backend.** Atur `CORS_ORIGIN` di Render ke origin frontend Vercel, tanpa path atau garis miring di akhir. Verifikasi health check, Swagger, refresh rute frontend, katalog, dan EchoBot dari URL produksi.
