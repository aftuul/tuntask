<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $demoUser = User::query()->updateOrCreate(
            ['email' => 'demo@tuntask.test'],
            [
                'name' => 'Afifatul Ukhrowiyah',
                'password' => Hash::make('password123'),
            ]
        );

        $courseNames = [
            'Basis Data Lanjut',
            'Rekayasa Perangkat Lunak',
            'Pemrograman Web',
            'Jaringan Komputer',
            'Kecerdasan Buatan',
        ];

        $courses = [];
        foreach ($courseNames as $name) {
            $courses[$name] = Course::query()->firstOrCreate([
                'user_id' => $demoUser->id,
                'name' => $name,
            ]);
        }

        // Hindari duplikasi jika seeder dijalankan berulang
        if ($demoUser->tasks()->count() > 0) {
            return;
        }

        $nowWib = Carbon::now('Asia/Jakarta');

        $tasks = [
            [
                'course' => 'Basis Data Lanjut',
                'title' => 'Perancangan ERD & Normalisasi 3NF',
                'description' => 'Menyusun diagram relasi antar entitas dan normalisasi tabel hingga bentuk normal ketiga.',
                'deadline' => $nowWib->copy()->subDays(2)->setTime(23, 59, 0),
                'priority' => 'tinggi',
                'status' => 'belum_dimulai',
                'progress' => 0,
            ],
            [
                'course' => 'Rekayasa Perangkat Lunak',
                'title' => 'Revisi Dokumen SRS & Use Case',
                'description' => 'Melengkapi matriks keterlacakan kebutuhan fungsional dan nonfungsional.',
                'deadline' => $nowWib->copy()->subDay()->setTime(17, 0, 0),
                'priority' => 'tinggi',
                'status' => 'sedang_dikerjakan',
                'progress' => 65,
            ],
            [
                'course' => 'Pemrograman Web',
                'title' => 'Implementasi REST API & Token Sanctum',
                'description' => 'Membangun endpoint autentikasi, mata kuliah, dan tugas dengan validasi FormRequest.',
                'deadline' => $nowWib->copy()->addHours(5),
                'priority' => 'tinggi',
                'status' => 'sedang_dikerjakan',
                'progress' => 50,
            ],
            [
                'course' => 'Jaringan Komputer',
                'title' => 'Simulasi Subnetting VLAN Antar Ruang',
                'description' => 'Konfigurasi pembagian segmen jaringan lokal antar laboratorium menggunakan simulator.',
                'deadline' => $nowWib->copy()->addDay()->setTime(21, 0, 0),
                'priority' => 'sedang',
                'status' => 'belum_dimulai',
                'progress' => 0,
            ],
            [
                'course' => 'Kecerdasan Buatan',
                'title' => 'Laporan Praktikum Algoritma Pencarian A*',
                'description' => 'Evaluasi fungsi heuristik Manhattan dan Euclidean pada pencarian jalur terpendek.',
                'deadline' => $nowWib->copy()->addDays(2)->setTime(23, 59, 0),
                'priority' => 'sedang',
                'status' => 'sedang_dikerjakan',
                'progress' => 75,
            ],
            [
                'course' => 'Basis Data Lanjut',
                'title' => 'Optimasi Indeks & Query Execution Plan',
                'description' => 'Analisis EXPLAIN pada query gabungan untuk mempercepat waktu respons.',
                'deadline' => $nowWib->copy()->addDays(3)->setTime(19, 0, 0),
                'priority' => 'tinggi',
                'status' => 'belum_dimulai',
                'progress' => 0,
            ],
            [
                'course' => 'Pemrograman Web',
                'title' => 'Desain Antarmuka Kanban Responsif',
                'description' => 'Membuat papan Kanban tiga kolom dan laci detail tugas yang nyaman di desktop maupun ponsel.',
                'deadline' => $nowWib->copy()->addDays(4)->setTime(23, 59, 0),
                'priority' => 'sedang',
                'status' => 'sedang_dikerjakan',
                'progress' => 40,
            ],
            [
                'course' => 'Jaringan Komputer',
                'title' => 'Rangkuman Protokol Routing OSPF & BGP',
                'description' => 'Membuat ringkasan perbandingan tabel routing dinamis pada skala kampus dan ISP.',
                'deadline' => $nowWib->copy()->addDays(6)->setTime(16, 0, 0),
                'priority' => 'rendah',
                'status' => 'belum_dimulai',
                'progress' => 0,
            ],
            [
                'course' => 'Kecerdasan Buatan',
                'title' => 'Klasifikasi Dataset Mahasiswa dengan Decision Tree',
                'description' => 'Melatih model pohon keputusan dan menghitung akurasi menggunakan confusion matrix.',
                'deadline' => $nowWib->copy()->addDays(8)->setTime(23, 59, 0),
                'priority' => 'rendah',
                'status' => 'sedang_dikerjakan',
                'progress' => 25,
            ],
            [
                'course' => 'Rekayasa Perangkat Lunak',
                'title' => 'Presentasi Studi Kasus Manajemen Waktu',
                'description' => 'Menyusun salindia presentasi kelompok terkait solusi pencatatan tugas kuliah terpusat.',
                'deadline' => $nowWib->copy()->subDays(3)->setTime(20, 0, 0),
                'priority' => 'tinggi',
                'status' => 'selesai',
                'progress' => 100,
            ],
            [
                'course' => 'Pemrograman Web',
                'title' => 'Inisialisasi Repositori & Struktur Proyek',
                'description' => 'Menyiapkan struktur direktori Laravel dan konvensi kode tim.',
                'deadline' => $nowWib->copy()->subDays(5)->setTime(15, 0, 0),
                'priority' => 'rendah',
                'status' => 'selesai',
                'progress' => 100,
            ],
            [
                'course' => 'Basis Data Lanjut',
                'title' => 'Latihan Stored Procedure & Trigger',
                'description' => 'Membuat trigger audit perubahan stok dan prosedur tersimpan di MySQL.',
                'deadline' => $nowWib->copy()->subDays(4)->setTime(18, 0, 0),
                'priority' => 'sedang',
                'status' => 'selesai',
                'progress' => 100,
            ],
        ];

        foreach ($tasks as $item) {
            Task::query()->create([
                'user_id' => $demoUser->id,
                'course_id' => $courses[$item['course']]->id,
                'title' => $item['title'],
                'description' => $item['description'],
                'deadline' => $item['deadline'],
                'priority' => $item['priority'],
                'status' => $item['status'],
                'progress' => $item['progress'],
            ]);
        }
    }
}
