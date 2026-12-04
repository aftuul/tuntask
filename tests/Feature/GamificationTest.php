<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class GamificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_weighted_xp_with_on_time_bonus_and_anti_farming_on_completion(): void
    {
        $user = User::factory()->create(['xp' => 0]);
        $course = Course::factory()->create(['user_id' => $user->id]);

        // Tugas prioritas tinggi dengan tenggat masa depan -> 50 XP + 15 XP bonus = 65 XP
        $task = Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'priority' => 'tinggi',
            'status' => 'belum_dimulai',
            'progress' => 0,
            'deadline' => Carbon::now('Asia/Jakarta')->addDays(2),
        ]);

        Sanctum::actingAs($user);

        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'selesai',
            'progress' => 100,
        ])->assertStatus(200);

        $this->getJson('/api/v1/gamification')
            ->assertStatus(200)
            ->assertJsonPath('data.xp', 65)
            ->assertJsonPath('data.current_streak', 1);

        // Anti-farming: ubah ke sedang_dikerjakan lalu selesai lagi -> XP TIDAK boleh bertambah
        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'sedang_dikerjakan',
            'progress' => 50,
        ])->assertStatus(200);

        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'selesai',
            'progress' => 100,
        ])->assertStatus(200);

        $this->getJson('/api/v1/gamification')
            ->assertStatus(200)
            ->assertJsonPath('data.xp', 65);
    }

    public function test_progress_update_xp_is_capped_at_three_times_per_day(): void
    {
        $user = User::factory()->create(['xp' => 0]);
        $course = Course::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'status' => 'belum_dimulai',
            'progress' => 0,
        ]);

        Sanctum::actingAs($user);

        // 4 kali naikkan progres di hari yang sama -> hanya 3 kali pertama mendapat +5 XP (total 15 XP)
        foreach ([10, 20, 30, 40] as $pct) {
            $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
                'status' => 'sedang_dikerjakan',
                'progress' => $pct,
            ])->assertStatus(200);
        }

        $this->getJson('/api/v1/gamification')
            ->assertStatus(200)
            ->assertJsonPath('data.xp', 15)
            ->assertJsonPath('data.daily_progress_xp_used', 3);
    }

    public function test_safe_day_preserves_streak_when_no_active_tasks_exist(): void
    {
        // Pengguna terakhir produktif 4 hari lalu, punya streak 5, dan semua tugasnya sudah selesai (0 tugas aktif)
        $user = User::factory()->create([
            'current_streak' => 5,
            'longest_streak' => 5,
            'last_productive_date' => Carbon::now('Asia/Jakarta')->subDays(4)->toDateString(),
        ]);
        $course = Course::factory()->create(['user_id' => $user->id]);

        Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'status' => 'selesai',
            'progress' => 100,
        ]);

        Sanctum::actingAs($user);

        // Saat cek gamifikasi: Safe Day aktif & streak tetap 5 (tidak hangus)
        $this->getJson('/api/v1/gamification')
            ->assertStatus(200)
            ->assertJsonPath('data.current_streak', 5)
            ->assertJsonPath('data.is_safe_day', true);

        // Ketika membuat tugas baru hari ini, streak bertambah dari 5 menjadi 6
        $this->postJson('/api/v1/tasks', [
            'course_id' => $course->id,
            'title' => 'Tugas Baru Setelah Libur',
            'deadline' => Carbon::now('Asia/Jakarta')->addDays(3)->toIso8601String(),
            'priority' => 'sedang',
        ])->assertStatus(201);

        $this->getJson('/api/v1/gamification')
            ->assertStatus(200)
            ->assertJsonPath('data.current_streak', 6);
    }
}
