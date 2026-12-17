# Aplikasi Web Tanda Tangan Digital Dokumen (SHA-256 + ECDSA)

Aplikasi web untuk menandatangani dan memverifikasi dokumen digital menggunakan **SHA-256** dan **ECDSA (kurva NIST P-256 / secp256r1)**. Seluruh proses kriptografi berjalan di browser pengguna dengan **Web Crypto API**, sehingga kunci privat tidak pernah dikirim ke server.

> Tugas kelompok mata kuliah Kriptografi: merancang mekanisme autentikasi, integritas data, dan nirsangkal (non-repudiation) pada dokumen digital.

## Tautan

- **Aplikasi (deployed):** https://ttd-digital-ecdsa-alpha.vercel.app/
- **Repositori kode sumber:** https://github.com/marthaa19/ttd-digital-ecdsa
- **Video demo:** ISI_LINK_YOUTUBE_UNLISTED_DI_SINI

## Anggota Kelompok

| Nama | NIM |
|---|---|
| Martha Saulina Nababan | 11S24006 |
| Miftahul Jannah Siregar | 11S24007 |

## Fitur

1. **Manajemen Pasangan Kunci.** Membangkitkan kunci ECDSA P-256 dalam format JWK. Kunci privat diunduh pengguna sebagai berkas lokal, kunci publik dapat dipublikasikan ke direktori kunci publik di aplikasi.
2. **Penandatanganan Dokumen (sisi pengirim).** Mengunggah dokumen (PDF, DOCX, gambar, TXT) dan kunci privat. Hash SHA-256 dihitung di browser, lalu ditandatangani dengan ECDSA. Hasilnya berkas tanda tangan terpisah (`.sig.json`) berisi nilai (r, s), algoritma, stempel waktu, dan kunci publik penandatangan.
3. **Verifikasi Dokumen (sisi penerima).** Mengunggah dokumen yang diterima, berkas tanda tangan, dan kunci publik pengirim (dari direktori atau berkas). Aplikasi menampilkan status **VALID** atau **TIDAK VALID** beserta perbandingan hash SHA-256 yang dihitung ulang.
4. **Panel Inspeksi Kriptografi.** Menampilkan message digest, komponen tanda tangan (r, s), dan kunci publik (Q) dalam heksadesimal agar alur pemrosesan transparan.

## Cara Kerja Singkat

```
Penandatanganan (Alice)
  dokumen --SHA-256--> hash --ECDSA Sign (kunci privat d)--> (r, s) --> berkas .sig.json

Verifikasi (Bob)
  dokumen --SHA-256--> hash baru (e')
  (r, s) + e' + kunci publik Alice (Q) --ECDSA Verify--> v == r ?  VALID : TIDAK VALID
```

ECDSA **tidak** mendekripsi tanda tangan untuk memunculkan kembali hash asli. Verifikasi menghitung ulang hash dokumen (e'), lalu memeriksa kesamaan v dengan r menggunakan pasangan (r, s) dan kunci publik pengirim.

## Teknologi

- React + Vite
- Web Crypto API (`crypto.subtle`): `generateKey`, `sign`, `verify`, `digest`
- Tanpa backend; semua proses berjalan di sisi klien

## Instalasi dan Menjalankan

Prasyarat: **Node.js versi 18 atau lebih baru**.

```bash
# 1. Salin repositori
git clone https://github.com/marthaa19/ttd-digital-ecdsa.git
cd ttd-digital-ecdsa

# 2. Pasang dependensi
npm install

# 3. Jalankan mode pengembangan
npm run dev
```

Buka alamat yang tampil di terminal (biasanya `http://localhost:5173`).

Untuk membuat versi produksi:

```bash
npm run build     # hasil di folder dist/
npm run preview   # mencoba hasil build secara lokal
```

> Web Crypto API hanya tersedia pada konteks aman (HTTPS atau `localhost`).

## Cara Menggunakan

1. Buka tab **Kunci**, isi nama pemilik, lalu bangkitkan pasangan kunci. Unduh kunci privat dan kunci publik, lalu klik **Publikasikan Kunci Publik**.
2. Buka tab **Tanda Tangan**, pilih dokumen dan berkas kunci privat, lalu klik **Tandatangani Dokumen**. Unduh berkas `.sig.json`.
3. Buka tab **Verifikasi**, pilih dokumen yang diterima, berkas tanda tangan, dan kunci publik pengirim, lalu klik **Verifikasi Dokumen**.

## Skenario Pengujian

| No | Skenario | Masukan | Hasil yang diharapkan |
|---|---|---|---|
| 1 | Normal | Dokumen asli + tanda tangan + kunci publik yang tepat | **VALID** |
| 2 | Dokumen dimanipulasi | Dokumen diubah 1 karakter setelah ditandatangani | **TIDAK VALID**, hash berubah drastis (avalanche effect) |
| 3a | Kunci publik salah | Kunci publik milik pengguna lain | **TIDAK VALID** |
| 3b | Tanda tangan dokumen lain | Berkas tanda tangan dari dokumen berbeda | **TIDAK VALID** |

## Struktur Proyek

```
src/
  components/
    KeyGenerator.jsx     # modul 1: pasangan kunci dan direktori
    SignDocument.jsx     # modul 2: penandatanganan
    VerifyDocument.jsx   # modul 3: verifikasi
    Field.jsx            # baris panel inspeksi + tombol salin
  lib/
    crypto.js            # inti kriptografi (SHA-256, ECDSA)
    keys.js              # fungsi bantu kunci dan berkas
    directory.js         # direktori kunci publik (localStorage)
  App.jsx
  index.css
```

## Catatan Keamanan

- **Kunci privat hanya ada di sisi pengguna.** Aplikasi tidak mengirim data apa pun ke server.
- **Nonce (ephemeral key k) dibangkitkan oleh pustaka standar** (Web Crypto API), bukan oleh generator acak biasa, sehingga mencegah kebocoran kunci privat.
- **Kunci publik untuk verifikasi diambil dari sumber terpisah** (direktori atau berkas), bukan dari berkas tanda tangan. Jika tidak, penyerang dapat mengganti dokumen, tanda tangan, dan kunci sekaligus.
- Status VALID ditentukan oleh verifikasi ECDSA terhadap isi berkas yang sebenarnya, bukan oleh kolom `documentHash` pada berkas tanda tangan.
- **Keterbatasan:** direktori kunci publik disimpan di `localStorage` browser, sehingga tidak dibagikan antar perangkat dan belum menjamin kunci benar-benar milik orang yang tertulis namanya. Pada sistem nyata, hal ini diselesaikan dengan sertifikat digital dan otoritas tepercaya (CA).
- Jangan pernah mengunggah berkas kunci privat (`*-private.jwk.json`) ke repositori.
