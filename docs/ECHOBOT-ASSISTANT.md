# Dokumentasi Fitur: EchoBot AI Shopping Assistant

Dokumen ini menjelaskan rancangan arsitektur, kontrak API, dan alur pengguna (*user flow*) untuk **EchoBot AI Shopping Assistant** pada EchoMarket. EchoBot tidak hanya menjawab pertanyaan, tetapi juga mengecek ketersediaan stok di database Neon PostgreSQL, menampilkan kartu produk interaktif, mengarahkan pengguna ke halaman tujuan, hingga membantu proses penambahan ke keranjang dan menuju Checkout.

---

## 1. Alur Kerja (User & System Flow)

```mermaid
flowchart LR
    U["User di Halaman Mana Saja"] -->|Kirim pesan di EchoBot| FE["Global EchoBot Widget (React)"]
    FE -->|POST /api/ai/chat| BE["AiService (NestJS)"]
    BE -->|Query stok & produk relevan| DB[("Neon PostgreSQL")]
    DB -->|Katalog real-time| BE
    BE -->|Prompt + Katalog + Skema Aksi| AI["Google Gemini API"]
    AI -->|JSON: reply + productIds + action| BE
    BE -->|Response terstruktur| FE
    FE -->|Render| CARD["Mini Product Cards + Tombol Aksi"]
    FE -->|Eksekusi Aksi| ACT{"Jenis Aksi?"}
    ACT -->|navigate| NAV["Arahkan ke /produk, /profil, /echomunitas, dll."]
    ACT -->|add_to_cart / checkout| CART["POST /api/cart -> Arahkan ke /keranjang atau /pembayaran"]
```

---

## 2. Kontrak API (`POST /api/ai/chat`)

### Request Body
```json
{
  "message": "Tolong belikan tempat pensil kardus 2 pcs dan langsung checkout",
  "history": [
    { "role": "user", "content": "Ada tempat pensil dari kardus?" },
    { "role": "assistant", "content": "Ada, tersedia Tempat pensil kardus Rp 5.000." }
  ]
}
```

### Response Body
```json
{
  "reply": "Baik! Tempat pensil kardus tersedia (stok 50). Saya siapkan 2 pcs untuk masuk ke keranjang dan lanjut ke checkout.",
  "mode": "gemini",
  "recommendations": [
    {
      "id": 11,
      "nama": "Tempat pensil kardus",
      "harga": 5000,
      "stok": 50,
      "kategoriId": "kardus",
      "lokasi": "Bandung",
      "rating": 4.8,
      "gambar": "/img/produk.webp"
    }
  ],
  "action": {
    "type": "checkout",
    "productId": 11,
    "jumlah": 2,
    "path": "/keranjang",
    "label": "Masukkan Keranjang & Checkout"
  }
}
```

### Daftar Jenis Aksi (`action.type`)
| Tipe | Keterangan | Perilaku Frontend |
| :--- | :--- | :--- |
| `none` | Hanya tanya-jawab / informasi umum | Menampilkan teks jawaban dan kartu rekomendasi (jika ada). |
| `navigate` | Mengarahkan ke halaman tertentu (`/produk?id=...`, `/marketplace`, `/echomunitas`, `/profil`, `/keranjang`) | Menampilkan tombol navigasi langsung (atau berpindah halaman saat diklik). |
| `add_to_cart` | Menambahkan produk (`productId`, `jumlah`) ke keranjang user | Memanggil `POST /api/cart` (jika belum login, arahkan ke `/masuk`), lalu menampilkan notifikasi & tombol ke `/keranjang`. |
| `checkout` | Menambahkan produk (`productId`, `jumlah` jika ada) lalu menuju checkout | Memanggil `POST /api/cart` (bila ada `productId`) lalu mengarahkan user ke `/keranjang` atau `/pembayaran`. |

---

## 3. Aturan Keamanan & Validasi
1. **Validasi Stok Real-Time**: `AiService` selalu membaca field `stok` terbaru dari Prisma sebelum mengembalikan `recommendations` atau `action`.
2. **Validasi Aksi di Backend**: `action.productId` dan `action.path` divalidasi agar hanya merujuk pada produk yang benar-benar ada di database dan rute internal yang valid.
3. **Autentikasi JWT**: Operasi `POST /api/cart` tetap membutuhkan JWT Bearer token yang valid; jika pengguna belum login, EchoBot mengarahkan ke `/masuk` dengan pesan yang jelas.

---

## 4. Rencana Implementasi (Sprint Checklist)
1. **Backend (`backend/src/ai/`)**:
   - Memperbarui `AiService` agar meminta output JSON terstruktur dari Gemini (`reply`, `recommendedIds`, `action`) dengan fallback aman jika respons bukan JSON murni.
   - Menyertakan `stok` pada `recommendations`.
   - Menambahkan unit test di `ai.service.spec.ts` untuk skenario aksi terstruktur (`navigate`, `add_to_cart`, `checkout`).
2. **Frontend (`Ecomarket/src/`)**:
   - Membuat komponen global `src/components/EchoBot.jsx` + `src/components/EchoBot.css` (desain solid, bersih tanpa gradien/blur berlebihan).
   - Memasang `<EchoBot />` di `App.jsx` agar tersedia di semua halaman (Beranda, Marketplace, Detail Produk, Keranjang, Echomunitas, Profil).
   - Menghapus widget duplikat dari `Marketplace.jsx`.
   - Mendukung render mini product cards (klik ke `/produk?id=...`, tombol `+ Keranjang`) dan eksekusi `action` ke `/keranjang` / `/pembayaran`.
