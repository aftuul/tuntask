<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardStatisticsTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_and_statistics_only_count_authenticated_users_tasks(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        $course = Course::factory()->create(['user_id' => $user->id]);
        $otherCourse = Course::factory()->create(['user_id' => $otherUser->id]);

        // Tugas milik user lain (tidak boleh ikut terhitung)
        Task::factory()->create([
            'user_id' => $otherUser->id,
            'course_id' => $otherCourse->id,
            'status' => 'selesai',
            'progress' => 100,
        ]);

        // 4 tugas milik user: 1 selesai, 2 sedang_dikerjakan (progres 80 & 90), 1 belum_dimulai (terlambat)
        Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'status' => 'selesai',
            'progress' => 100,
            'deadline' => Carbon::now('Asia/Jakarta')->subDays(2),
        ]);

        Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'status' => 'sedang_dikerjakan',
            'progress' => 80,
            'deadline' => Carbon::now('Asia/Jakarta')->addDays(1),
        ]);

        Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'status' => 'sedang_dikerjakan',
            'progress' => 90,
            'deadline' => Carbon::now('Asia/Jakarta')->addDays(2),
        ]);

        Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'status' => 'belum_dimulai',
            'progress' => 0,
            'deadline' => Carbon::now('Asia/Jakarta')->subDay(),
        ]);

        Sanctum::actingAs($user);

        // Statistik: completion_percentage = 1 / 4 * 100 = 25.0 (BUKAN rata-rata progres 67.5)
        $this->getJson('/api/v1/statistics')
            ->assertStatus(200)
            ->assertJsonPath('data.total', 4)
            ->assertJsonPath('data.belum_dimulai', 1)
            ->assertJsonPath('data.sedang_dikerjakan', 2)
            ->assertJsonPath('data.selesai', 1)
            ->assertJsonPath('data.terlambat', 1)
            ->assertJsonPath('data.completion_percentage', 25);

        // Dashboard: maksimal 5 tugas belum selesai dengan tenggat terdekat (di sini ada 3 belum selesai)
        $this->getJson('/api/v1/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('data.total', 4)
            ->assertJsonPath('data.terlambat', 1)
            ->assertJsonCount(3, 'data.nearest_tasks');
    }
}
