# Aturan perubahan kode EchoMarket

## 1. Ambil kode terbaru dari `main`

`main` adalah branch produksi EchoMarket. Anggota yang memiliki akses tulis bisa push langsung ke `main`. Setiap push ke branch tersebut memicu GitHub Actions untuk merilis backend dan frontend ke Vercel.

Jalankan perintah ini di **Command Prompt (CMD)** dari folder repo sebelum mulai mengedit. Jika `git status` menunjukkan perubahan lokal yang belum selesai, simpan pekerjaan itu terlebih dahulu.

```cmd
git status --short --branch
git switch main
git pull --ff-only origin main
```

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

Jika mengubah schema Prisma, sertakan file migrasi, uji di database pengembangan, dan koordinasikan migrasi Neon sebelum push. Workflow Vercel tidak menjalankan migrasi database. Simpan kredensial lokal di `.env` dan konfigurasi produksi di Vercel. Jika menambah variabel, perbarui `.env.example` dengan nama dan nilai contoh.

## 3. Commit dan push manual ke `main`

Periksa perubahan, lalu tambahkan file yang berkaitan. Contoh di bawah memakai `frontend/src/main.jsx`. Ganti dengan path file yang benar dan ulangi `git add` untuk file lain yang ingin dimasukkan.

```cmd
git status --short
git diff
git add -- frontend/src/main.jsx
git diff --cached
git commit -m "fix: perbaiki tampilan keranjang"
git push origin main
```

Jika push ditolak karena anggota lain sudah memperbarui `main`, jalankan `git pull --rebase origin main`. Selesaikan konflik bila ada, uji kembali perubahan yang terdampak, lalu jalankan `git push origin main`. Hindari force-push ke `main`.

## 4. Cek auto-deploy di GitHub Actions

1. Buka [GitHub Actions EchoMarket](https://github.com/jiminbxbble/echomarket-pengweb/actions/workflows/deploy-vercel.yml), lalu pilih run **Deploy EchoMarket to Vercel** dengan commit yang baru di-push ke `main`.
2. Tunggu **Deploy backend** dan **Deploy frontend** selesai. Workflow merilis backend dan mengecek `/health` sebelum melanjutkan ke frontend.
3. Jika kedua langkah hijau, buka URL produksi, lalu uji perubahan yang baru dirilis. Jika ada langkah merah, buka log pada langkah tersebut dan kirim link run ke grup tim. Bila langkah backend gagal, workflow melewati frontend.

| Bagian | Folder | Proyek Vercel | Pemeriksaan setelah rilis |
| --- | --- | --- | --- |
| Backend | `backend/` | `echomarket-api` | Cek [health check](https://echomarket-api.vercel.app/health), [Swagger](https://echomarket-api.vercel.app/api/docs), dan endpoint yang berubah. |
| Frontend | `frontend/` | `echomarket-web` | Buka [EchoMarket](https://echomarket-web.vercel.app/), uji alur yang berubah, dan refresh rute terkait. |
