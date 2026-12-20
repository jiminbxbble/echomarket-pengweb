# Aturan perubahan kode EchoMarket

## 1. Buat branch untuk setiap perubahan

Saat ini versi EchoMarket yang sudah dirilis berasal dari `feat/echobot-assistant`. Selama versi tersebut belum digabung ke `main`, gunakan `feat/echobot-assistant` sebagai dasar branch dan tujuan pull request. Setelah versi itu digabung ke `main`, gunakan `main` untuk keduanya.

Kerjakan satu fitur atau perbaikan terkait per branch. Contoh berikut memakai nama `fix/tampilan-keranjang`. Ganti nama itu sesuai pekerjaan. Semua perintah dijalankan di **Command Prompt (CMD)** dari folder repositori, kecuali jika langkahnya meminta pindah folder.

```cmd
git status --short --branch
git fetch origin
git switch -c fix/tampilan-keranjang origin/feat/echobot-assistant
```

Pastikan perubahan sebelumnya sudah disimpan sebelum berpindah branch. Setelah `main` menjadi branch dasar tim, ganti `origin/feat/echobot-assistant` pada perintah terakhir dengan `origin/main`.

## 2. Uji sebelum mengirim perubahan

Jalankan pemeriksaan untuk bagian yang berubah. Jika perubahan menyentuh integrasi frontend dan backend, jalankan keduanya dan uji alur yang terdampak secara lokal. Jalankan `npm ci` di folder terkait saat menyiapkan repo atau jika lockfile berubah.

**Frontend**

```cmd
cd frontend
npm run build
cd ..
```

**Backend**

```cmd
cd backend
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run build
cd ..
```

Jika mengubah schema Prisma, sertakan file migrasi dan uji di database pengembangan. Catat jika rilis perlu menjalankan migrasi di Neon. Simpan kredensial di `.env` lokal atau pengaturan Vercel. Jika menambah variabel, perbarui `.env.example` dengan nama dan nilai contoh.

## 3. Commit, push branch sendiri, dan buka PR

Periksa perubahan, lalu tambahkan file yang berkaitan. Contoh di bawah memakai `frontend/src/main.jsx`. Ganti dengan path file yang benar dan ulangi `git add` untuk file lain yang ingin dimasukkan.

```cmd
git status --short
git diff
git add -- frontend/src/main.jsx
git diff --cached
git commit -m "fix: perbaiki tampilan keranjang"
git push -u origin fix/tampilan-keranjang
```

- **Push dilakukan manual oleh anggota yang mengerjakan perubahan.** Push ke branch sendiri, lalu buka pull request (PR) ke branch dasar di GitHub.
- Di deskripsi PR, tulis perubahan, hasil pengujian, serta kebutuhan migrasi atau variabel baru bila ada. Untuk perubahan tampilan, sertakan screenshot bagian yang berubah.
- Minta satu anggota tim meninjau PR. Selesaikan konflik dan temuan review sebelum anggota yang berwenang melakukan merge.

## 4. Rilis ke Vercel setelah perubahan digabung

Push atau merge ke GitHub belum memperbarui situs publik karena kedua proyek Vercel saat ini dirilis melalui CLI. Anggota yang mengelola deployment merilis commit yang sudah disetujui dari salinan bersih.

| Bagian | Folder | Proyek Vercel | Pemeriksaan setelah rilis |
| --- | --- | --- | --- |
| Backend | `backend/` | `echomarket-api` | Cek `/health`, Swagger, dan endpoint yang berubah. |
| Frontend | `frontend/` | `echomarket-web` | Buka URL produksi, uji alur yang berubah, dan refresh rute terkait. |

Jika rilis mencakup perubahan database, terapkan migrasi yang sudah diuji sebelum merilis backend yang membutuhkannya. Untuk perubahan yang kompatibel dengan frontend saat ini, rilis dan periksa backend terlebih dahulu, lalu rilis frontend. Catat hash commit dan hasil pengecekan di PR setelah rilis.

- [Repo GitHub](https://github.com/jiminbxbble/echomarket-pengweb)
- [EchoMarket](https://echomarket-web.vercel.app)
- [Swagger](https://echomarket-api.vercel.app/api/docs)
