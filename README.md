# TunTask — Aplikasi Manajemen Tugas Akademik Mahasiswa

Aplikasi web **TunTask** dibangun menggunakan **Laravel 11 (PHP 8.2+)**, **MySQL**, **Laravel Sanctum (Bearer Token)**, serta antarmuka **Blade + Vanilla JavaScript (`fetch`) + Tailwind CSS CDN** tanpa proses *build* Node/npm sehingga siap di-deploy ke shared hosting.

## Cara Menjalankan Proyek
1. Clone repositori ini.
2. Jalankan `composer install` dan `npm install`.
3. Copy file `.env.example` menjadi `.env`.
4. Buat database `tuntask` di MySQL.
5. Jalankan `php artisan key:generate` dan `php artisan migrate --seed`.
6. Jalankan server dengan `php artisan serve`.

## Akun Demo
Untuk keperluan pengujian, gunakan akun berikut:
- **Email:** `demo@tuntask.test`
- **Password:** `password123`

---

## 1. Struktur Folder Utama

```text
tuntask/
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/V1/
│   │   │   ├── AuthController.php
│   │   │   ├── CourseController.php
│   │   │   ├── DashboardController.php
│   │   │   └── TaskController.php
│   │   ├── Requests/
│   │   │   ├── CourseRequest.php
│   │   │   ├── LoginRequest.php
│   │   │   ├── RegisterRequest.php
│   │   │   ├── StoreTaskRequest.php
│   │   │   ├── TaskFilterRequest.php
│   │   │   ├── UpdateTaskProgressRequest.php
│   │   │   └── UpdateTaskRequest.php
│   │   └── Resources/
│   │       ├── CourseResource.php
│   │       ├── TaskResource.php
│   │       └── UserResource.php
│   ├── Models/
│   │   ├── Course.php
│   │   ├── Task.php
│   │   └── User.php
│   └── Policies/
│       ├── CoursePolicy.php
│       └── TaskPolicy.php
├── bootstrap/app.php
├── config/
│   ├── app.php
│   ├── cors.php
│   └── sanctum.php
├── database/
│   ├── factories/
│   │   ├── CourseFactory.php
│   │   └── TaskFactory.php
│   ├── migrations/
│   │   ├── 0001_01_01_000000_create_users_table.php
│   │   ├── 2026_11_28_000001_create_courses_table.php
│   │   ├── 2026_11_28_000002_create_tasks_table.php
│   │   └── ..._create_personal_access_tokens_table.php
│   └── seeders/DatabaseSeeder.php
├── docs/
│   └── TunTask_Postman_Collection.json
├── public/js/tuntask.js
├── resources/views/app.blade.php
├── routes/
│   ├── api.php
│   └── web.php
├── tests/Feature/
│   ├── AuthTest.php
│   ├── CourseTest.php
│   ├── DashboardStatisticsTest.php
│   └── TaskTest.php
└── .env.example
```

---

## 2. Langkah Instalasi Lokal

1. **Instal dependensi PHP:**
   ```bash
   composer install
   ```
2. **Salin konfigurasi environment & sesuaikan koneksi MySQL:**
   ```bash
   cp .env.example .env
   ```
   Pastikan `DB_CONNECTION=mysql`, `DB_DATABASE=tuntask`, `DB_USERNAME`, `DB_PASSWORD`, serta `APP_TIMEZONE=Asia/Jakarta` sudah sesuai dengan MySQL lokal Anda. Buat database `tuntask` terlebih dahulu di MySQL.
3. **Generate application key:**
   ```bash
   php artisan key:generate
   ```
4. **Jalankan migrasi dan seeder data demo:**
   ```bash
   php artisan migrate --seed
   ```
   Akun demo yang dibuat oleh seeder:
   - Email: `demo@tuntask.test`
   - Password: `password123`
   - Berisi 5 mata kuliah dan 12 tugas dengan variasi status, prioritas, dan tenggat (termasuk yang terlambat).
5. **Jalankan server lokal:**
   ```bash
   php artisan serve
   ```
   Buka `http://127.0.0.1:8000` di peramban.
6. **Jalankan Feature Test:**
   ```bash
   php artisan test
   ```

---

## 2A. Menjalankan Pengujian

### Prasyarat
- PHP 8.2+ & Composer (untuk Feature Test PHPUnit dengan SQLite `:memory:`).
- Node.js 18+ (untuk Unit Test JS berbasis `node:test` tanpa dependensi tambahan).
- Server Laravel aktif di `http://127.0.0.1:8000` dengan database MySQL ter-migrate (untuk Playwright E2E).

### 1. Feature Test Backend (PHPUnit)
```bash
php artisan test
```
Menjalankan seluruh skenario autentikasi, CRUD mata kuliah & tugas, aturan status–progres, isolasi data, filter/sort/paginasi, dashboard/statistik, serta pengujian idempotensi (`IdempotencyTest`).

### 2. Unit Test Frontend (Node `node:test`)
```bash
npm run test:unit
```
Menjalankan unit test pada `tests/js/` untuk `offlineStore`, `apiClient`, `taskRepository`, dan `generateIdempotencyKey` menggunakan stub `localStorage`, `navigator.onLine`, dan `fetch`.

### 3. End-to-End Test (Playwright)
Pastikan backend berjalan di `http://127.0.0.1:8000` (`php artisan serve`), lalu jalankan:
```bash
npm run test:e2e
```
Anda dapat meng-override target URL melalui environment variable `BASE_URL`, misalnya:
```bash
BASE_URL=http://127.0.0.1:8080 npm run test:e2e
```

### Cara Membaca Hasil
- **PHPUnit:** Menampilkan daftar test `PASS`/`FAIL` per kelas beserta jumlah total `Tests` dan `assertions`.
- **Node Test:** Menampilkan tanda `✔` untuk tiap test yang lulus atau `✖` jika gagal, diikuti ringkasan `pass`/`fail`.
- **Playwright:** Menampilkan status tiap skenario (`✓` lulus, `✘` gagal) beserta waktu eksekusi. Jika gagal, Playwright menyimpan trace pada retry pertama di `test-results/`.

---

## 3. Catatan Deploy (Produksi / Shared Hosting)

- Arahkan *Document Root* domain ke folder `public/`.
- Tidak memerlukan Node.js / `npm run build` karena frontend menggunakan Blade + Vanilla JS + Tailwind CDN.
- Pada `.env` produksi:
  - Set `APP_ENV=production` dan `APP_DEBUG=false`.
  - Set `APP_URL=https://domain-anda.com` dan `CORS_ALLOWED_ORIGINS=https://domain-anda.com`.
  - Pastikan HTTPS aktif agar pertukaran Bearer Token terenkripsi.
- Jalankan optimasi cache Laravel:
  ```bash
  php artisan config:cache
  php artisan route:cache
  php artisan view:cache
  ```

---

## 4. Pemetaan Endpoint REST API terhadap Kebutuhan Fungsional (KF)

| ID API | Metode | Endpoint | Fungsi | Referensi KF |
|---|---|---|---|---|
| API-01 | `POST` | `/api/v1/register` | Mendaftar akun mahasiswa baru | KF-01 |
| API-02 | `POST` | `/api/v1/login` | Verifikasi kredensial & terbitkan Bearer Token (maks. 5 gagal/menit) | KF-02 |
| API-03 | `POST` | `/api/v1/logout` | Mencabut token Sanctum aktif | KF-03 |
| API-04 | `GET` | `/api/v1/me` | Mengambil profil pengguna yang sedang login | KF-02, KF-04 |
| API-05 | `GET` | `/api/v1/courses` | Menampilkan seluruh mata kuliah milik pengguna | KF-06 |
| API-06 | `POST` | `/api/v1/courses` | Menambahkan mata kuliah baru | KF-05 |
| API-07 | `GET` | `/api/v1/courses/{id}` | Menampilkan detail mata kuliah | KF-06 |
| API-08 | `PUT` | `/api/v1/courses/{id}` | Memperbarui nama mata kuliah | KF-07 |
| API-09 | `DELETE` | `/api/v1/courses/{id}` | Menghapus mata kuliah (ditolak 422 jika masih punya tugas) | KF-08 |
| API-10 | `GET` | `/api/v1/tasks` | Menampilkan daftar tugas dengan paginasi | KF-10 |
| API-11 | `POST` | `/api/v1/tasks` | Menambahkan tugas baru (status `belum_dimulai`, progres `0`) | KF-09 |
| API-12 | `GET` | `/api/v1/tasks/{id}` | Menampilkan detail tugas | KF-10 |
| API-13 | `PUT` | `/api/v1/tasks/{id}` | Memperbarui detail tugas | KF-11 |
| API-14 | `DELETE` | `/api/v1/tasks/{id}` | Menghapus tugas | KF-12 |
| API-15 | `PATCH` | `/api/v1/tasks/{id}/progress` | Memperbarui status dan progres sesuai aturan konsistensi | KF-13 |
| API-16 | `GET` | `/api/v1/tasks/overdue` | Menampilkan daftar tugas terlambat (WIB) | KF-14 |
| API-17 | `GET` | `/api/v1/tasks?course_id={id}` | Filter tugas berdasarkan mata kuliah | KF-15 |
| API-18 | `GET` | `/api/v1/tasks?priority={value}` | Filter tugas berdasarkan prioritas | KF-15 |
| API-19 | `GET` | `/api/v1/tasks?status={value}` | Filter tugas berdasarkan status | KF-15 |
| API-20 | `GET` | `/api/v1/tasks?deadline_from=...&deadline_to=...` | Filter tugas berdasarkan rentang tenggat (WIB) | KF-15 |
| API-21 | `GET` | `/api/v1/tasks?sort_by=deadline&sort_order=asc` | Mengurutkan tugas berdasarkan tenggat waktu | KF-16 |
| API-22 | `GET` | `/api/v1/tasks?sort_by=priority&sort_order=desc` | Mengurutkan tugas berdasarkan prioritas (`tinggi > sedang > rendah`) | KF-16 |
| API-23 | `GET` | `/api/v1/dashboard` | Ringkasan dashboard & maks. 5 tugas belum selesai terdekat | KF-17 |
| API-24 | `GET` | `/api/v1/statistics` | Statistik penyelesaian (`selesai / total`) milik pengguna | KF-18 |
