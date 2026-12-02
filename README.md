# Stokpedia Backend

Backend dari **Stokpedia**, yaitu Sistem Informasi Koperasi Sekolah yang digunakan untuk mengelola data dan kegiatan operasional koperasi. Backend ini bertanggung jawab untuk mengelola data aplikasi, autentikasi pengguna, transaksi, serta menyediakan layanan yang digunakan oleh frontend.

## Deskripsi Proyek

Stokpedia merupakan aplikasi pengelolaan koperasi sekolah yang memiliki dua jenis pengguna, yaitu `admin` dan `staff`.

Backend Stokpedia dikembangkan menggunakan Node.js dan Express.js dengan database PostgreSQL. Pengelolaan database menggunakan Sequelize ORM.

Sistem ini menyediakan berbagai layanan, mulai dari pengelolaan pengguna, siswa, kelas, jurusan, barang, tagihan, pembayaran, dashboard, hingga pengaturan profil koperasi dan keamanan akun.

## Teknologi yang Digunakan

| **Teknologi** | **Fungsi** |
| --- | --- |
| Node.js | Menjalankan aplikasi backend |
| Express.js | Membangun server dan mengatur endpoint |
| PostgreSQL | Menyimpan data aplikasi |
| Sequelize | Mengelola database menggunakan ORM |
| pg | Menghubungkan aplikasi dengan PostgreSQL |
| JSON Web Token (JWT) | Autentikasi pengguna |
| bcrypt | Melakukan hashing password |
| dotenv | Mengelola environment variables |
| cors | Mengatur akses komunikasi frontend dan backend |
| ua-parser-js | Mengidentifikasi perangkat dan browser pengguna |
| sequelize-cli | Menjalankan migration dan seeder |
| Nodemon | Membantu proses development |

## Fitur Backend

### 1. Autentikasi dan Pengguna

- Login menggunakan email dan password.
- Autentikasi menggunakan JSON Web Token (JWT).
- Pengelolaan akun dan status pengguna.
- Pengelolaan profil dan perubahan password.
- Pengelolaan sesi aktif pengguna.

### 2. Dashboard

- Menampilkan total siswa dan barang.
- Menampilkan jumlah tagihan.
- Menampilkan tagihan lunas dan belum lunas.
- Menampilkan total pemasukan dari pembayaran.

### 3. Manajemen Jurusan dan Kelas

- Menambahkan, menampilkan, mengubah, dan menghapus data.
- Mengelola kode dan nama jurusan.
- Mengelola nama kelas, tingkat, dan tahun ajaran.
- Menghubungkan kelas dengan jurusan.
- Mengelola status jurusan dan kelas.

### 4. Manajemen Siswa

- Menambahkan, menampilkan, mengubah, dan menghapus data siswa.
- Mengelola NIS, nama, angkatan, dan status siswa.
- Menghubungkan siswa dengan kelas dan jurusan.
- Memvalidasi NIS agar tidak terjadi duplikasi.

### 5. Manajemen Barang

- Menambahkan, menampilkan, mengubah, dan menghapus data barang.
- Mengelola nama dan harga barang.
- Mengatur status barang, seperti Aktif, Nonaktif, dan Akan Datang.
- Mencatat pergerakan stok untuk barang masuk, barang keluar, pembayaran, dan penyesuaian manual.

### 6. Stock Opname

- Admin membuat sesi dengan cakupan semua barang aktif atau pilihan barang.
- Admin menetapkan satu staff untuk setiap barang; staff hanya melihat dan menghitung barang yang ditugaskan kepadanya.
- Hasil hitung disimpan tanpa mengubah stok utama. Admin memeriksa, meminta revisi, atau memfinalisasi sesi.
- Finalisasi merekonsiliasi pergerakan stok setelah penghitungan menggunakan ledger dan versi stok per barang. Jika riwayat tidak lengkap atau saldo tidak cocok, seluruh finalisasi dibatalkan.
- Perubahan sesi, assignment, hasil hitung, revisi, dan rekonsiliasi disimpan di riwayat aktivitas.
- Riwayat dari endpoint Stock Opname lama tetap dapat dibaca. Penulisan langsung melalui `POST /stock-opname` dinonaktifkan agar tidak melewati persetujuan.

### 7. Manajemen Tagihan

- Membuat tagihan untuk satu atau beberapa siswa.
- Menampilkan dan mengubah data tagihan.
- Mengelola nominal dan tanggal jatuh tempo.
- Menghubungkan tagihan dengan siswa dan barang.
- Mengelola status pembayaran tagihan.

### 8. Manajemen Pembayaran

- Mencatat pembayaran tagihan siswa.
- Menampilkan riwayat pembayaran.
- Mengelola metode dan tanggal pembayaran.
- Memvalidasi nominal pembayaran.
- Memperbarui status tagihan menjadi Lunas setelah pembayaran berhasil.

### 9. Pengaturan Koperasi dan Sistem

**Profil Koperasi**
- Mengelola nama, subtitle, dan logo koperasi.

**Pencarian dan Notifikasi**
- Pencarian data siswa, jurusan, kelas, barang, tagihan, dan pembayaran.
- Menampilkan notifikasi tagihan dan pembayaran terbaru.

**Keamanan dan Sesi**
- Mengatur timeout sesi pengguna.
- Mengelola kebijakan password dan login.
- Menampilkan riwayat login.
- Mengelola sesi aktif dan perangkat pengguna.

## Endpoint API

Berikut kelompok endpoint utama yang tersedia pada backend Stokpedia.

Semua endpoint menggunakan prefix `/api`.

| **Modul** | **Base Route** | **Fungsi** |
| --- | --- | --- |
| Authentication | `/auth` | Login, logout, |
| Dashboard | `/dashboard` | Mengambil statistik koperasi |
| Search | `/search` | Pencarian data aplikasi |
| Notifications | `/notifications` | Mengambil notifikasi |
| Jurusan | `/jurusan` | Pengelolaan data jurusan |
| Kelas | `/classes` | Pengelolaan data kelas |
| Siswa | `/students` | Pengelolaan data siswa |
| Barang | `/items` | Pengelolaan data barang |
| Stock Opname | `/stock-opname` | Riwayat opname lama (baca) dan workflow sesi |
| Tagihan | `/bills` | Pengelolaan tagihan siswa |
| Pembayaran | `/payments` | Pengelolaan transaksi pembayaran |
| Pengguna | `/users` | Pengelolaan akun pengguna |
| Profil | `/profile` | Pengelolaan profil dan password |
| Sesi | `/profile/sessions` | Pengelolaan sesi pengguna |
| Profil Koperasi | `/cooperative-profile` | Pengelolaan identitas koperasi |

Endpoint tertentu membutuhkan autentikasi menggunakan JWT melalui header `Authorization` dengan skema `Bearer`.

Endpoint sesi Stock Opname yang tersedia:

| Method | Endpoint | Akses |
| --- | --- | --- |
| `GET` | `/stock-opname/sessions` | Admin dan staff |
| `POST` | `/stock-opname/sessions` | Admin |
| `GET` | `/stock-opname/sessions/:sessionId` | Admin dan staff yang ditugaskan |
| `PATCH` | `/stock-opname/sessions/:sessionId` | Admin, saat draft |
| `PUT` | `/stock-opname/sessions/:sessionId/assignments` | Admin |
| `POST` | `/stock-opname/sessions/:sessionId/start` | Admin |
| `POST` | `/stock-opname/sessions/:sessionId/items/:itemId/count` | Staff yang ditugaskan |
| `POST` | `/stock-opname/sessions/:sessionId/submit` | Admin atau peserta staff |
| `POST` | `/stock-opname/sessions/:sessionId/request-revision` | Admin |
| `POST` | `/stock-opname/sessions/:sessionId/finalize` | Admin |
| `POST` | `/stock-opname/sessions/:sessionId/cancel` | Admin |
| `GET` | `/stock-opname/sessions/:sessionId/audit` | Admin, riwayat berpaginasi |

## Database dan Relasi Data

Backend Stokpedia menggunakan PostgreSQL sebagai database dan Sequelize sebagai ORM.

Beberapa tabel utama yang digunakan:

| **Tabel** | **Fungsi** |
| --- | --- |
| `users` | Menyimpan data akun pengguna |
| `students` | Menyimpan data siswa |
| `classes` | Menyimpan data kelas |
| `jurusan` | Menyimpan data jurusan |
| `items` | Menyimpan data barang |
| `stock_movements` | Ledger pergerakan stok dengan versi berurutan per barang |
| `stock_opname_sessions` | Status, cakupan, pembuat, dan finalisasi sesi |
| `stock_opname_items` | Snapshot barang, penugasan staff, dan hasil hitung |
| `stock_opname_participants` | Daftar staff yang terlibat dalam sesi |
| `stock_opname_audit_events` | Riwayat perubahan operasional, penghitungan, dan penyesuaian stok |
| `bills` | Menyimpan data tagihan |
| `payments` | Menyimpan data pembayaran |
| `sessions` | Menyimpan sesi login pengguna |
| `cooperative_profiles` | Menyimpan profil koperasi |
| `user_security_settings` | Menyimpan pengaturan keamanan pengguna |
| `system_security_settings` | Menyimpan kebijakan keamanan sistem |
| `login_histories` | Menyimpan riwayat login |

Relasi utama antar data meliputi:

- Jurusan memiliki banyak kelas dan siswa.
- Kelas memiliki banyak siswa.
- Siswa memiliki banyak tagihan.
- Barang memiliki banyak tagihan.
- Tagihan memiliki data pembayaran.
- Pengguna memiliki banyak sesi dan riwayat pembayaran.

Struktur database dikelola menggunakan migration Sequelize.

## Keamanan Aplikasi

Beberapa mekanisme keamanan yang diterapkan:

- Password disimpan dalam bentuk hash menggunakan bcrypt.
- Autentikasi menggunakan JWT.
- Pemeriksaan sesi aktif dan masa berlaku token.
- Perlindungan akun admin terakhir agar tidak dapat dinonaktifkan atau dihapus.

## Pengembangan

### Konfigurasi Environment

Backend menggunakan file `.env` untuk menyimpan konfigurasi aplikasi.

| **Variabel** | **Fungsi** |
| --- | --- |
| `PORT` | Port server |
| `DB_HOST` | Host database PostgreSQL |
| `DB_PORT` | Port database |
| `DB_NAME` | Nama database |
| `DB_USER` | Username database |
| `DB_PASSWORD` | Password database |
| `JWT_SECRET` | Secret untuk autentikasi JWT |
| `JWT_EXPIRES_IN` | Durasi berlaku JWT |
| `APP_ENCRYPTION_KEY` | Kunci aplikasi untuk mengenkripsi secret keamanan |
| `INITIAL_ADMIN_EMAIL` | Email akun bootstrap admin, hanya untuk seeder awal |
| `INITIAL_ADMIN_PASSWORD` | Password bootstrap admin minimal 12 karakter, hanya untuk seeder awal |

### Instalasi dan Menjalankan Server

Salin `.env.example` menjadi `.env`, lalu isi konfigurasi PostgreSQL dan
secret khusus untuk lingkungan Anda. Jangan membagikan file `.env`.

Jalankan perintah berikut dari folder `backend`:

```bash
npm ci
npx sequelize-cli db:migrate
npm run dev
```

Script yang tersedia:

```bash
npm run dev
npm start
```

### Migration dan Seeder

Backend menggunakan Sequelize CLI untuk mengelola struktur database melalui migration dan seeder.

Migration dari `001` sampai `029` diterapkan dengan perintah `db:migrate` di
atas; migration yang sudah diterapkan tidak dijalankan ulang dan tidak mereset
data. Periksa status dengan `npx sequelize-cli db:migrate:status`.

Seeder admin awal tersedia pada folder `seeders`. Sebelum menjalankannya pada
database kosong, atur `INITIAL_ADMIN_EMAIL` dan `INITIAL_ADMIN_PASSWORD` di
`.env`; seeder menolak password kosong atau kurang dari 12 karakter dan tidak
menyimpan password default di source code. Jalankan `npx sequelize-cli db:seed:all`
hanya sekali untuk database yang memerlukan admin awal.

### Endpoint Stock Opname

- `GET /api/stock-opname/sessions/staff-summary` — khusus staff; menghitung
  sesi partisipasi, penugasan, hasil tersimpan, dan tugas tertunda dari database.
  Sesi yang dibatalkan tidak dihitung, sedangkan hasil sesi final tetap masuk.
- `GET /api/stock-opname/history` — khusus admin; daftar hasil final dari event
  rekonsiliasi, dengan `limit`, `offset`, `search`, `fromDate`, `toDate`,
  `staffId`, dan `variance` (`all`, `variance`, `no_variance`). Tanggal filter
  menggunakan tanggal pelaksanaan sesi.

Riwayat hasil membaca snapshot pada event finalisasi, bukan saldo barang saat
ini. Endpoint riwayat legacy tetap tersedia dan ditampilkan terpisah di UI.

## Struktur Folder

```text
backend/
├── config/
├── migrations/
├── models/
├── seeders/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── utils/
│   └── server.js
├── uploads/
│   └── cooperative/
├── .env.example
├── package.json
├── package-lock.json
└── .sequelizerc
```

## Penutup

Stokpedia Backend merupakan bagian utama dari sistem informasi koperasi sekolah yang menangani pengelolaan data, transaksi, autentikasi, dan keamanan aplikasi.