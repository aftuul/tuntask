# TunTask — Aplikasi Manajemen Tugas Akademik Mahasiswa

Aplikasi web **TunTask** dibangun menggunakan **Laravel 11 (PHP 8.2+)**, **MySQL**, **Laravel Sanctum (Bearer Token)**, serta antarmuka **Blade + Vanilla JavaScript (`fetch`) + Tailwind CSS CDN** tanpa proses *build* Node/npm untuk produksi sehingga siap di-deploy ke shared hosting.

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
│   │   ├── Middleware/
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
├── bootstrap/
│   └── app.php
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
│   └── seeders/
│       └── DatabaseSeeder.php
├── docs/
│   └── TunTask_Postman_Collection.json
├── public/
│   └── js/
│       └── tuntask.js
├── resources/
│   └── views/
│       └── app.blade.php
├── routes/
│   ├── api.php
│   └── web.php
├── tests/
│   ├── Feature/
│   │   ├── AuthTest.php
│   │   ├── CourseTest.php
│   │   ├── DashboardStatisticsTest.php
│   │   ├── IdempotencyTest.php
│   │   └── TaskTest.php
│   ├── js/
│   └── e2e/
├── .env.example
├── composer.json
└── package.json
