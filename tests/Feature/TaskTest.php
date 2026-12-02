<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_task_forces_initial_status_belum_dimulai_and_progress_zero(): void
    {
        $user = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $user->id]);
        Sanctum::actingAs($user);

        $res = $this->postJson('/api/v1/tasks', [
            'course_id' => $course->id,
            'title' => 'Laporan Praktikum',
            'description' => 'Bab 1-3',
            'deadline' => '2026-12-05T23:59:00+07:00',
            'priority' => 'tinggi',
            // Klien mencoba mengirim status & progres sendiri -> harus diabaikan backend
            'status' => 'selesai',
            'progress' => 100,
        ]);

        $res->assertStatus(201)
            ->assertJsonPath('data.status', 'belum_dimulai')
            ->assertJsonPath('data.progress', 0);
    }

    public function test_cannot_create_task_with_other_users_course(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $otherCourse = Course::factory()->create(['user_id' => $other->id]);

        Sanctum::actingAs($owner);

        $this->postJson('/api/v1/tasks', [
            'course_id' => $otherCourse->id,
            'title' => 'Tugas Ilegal',
            'deadline' => '2026-12-05T23:59:00+07:00',
            'priority' => 'sedang',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['course_id']);
    }

    public function test_status_progress_consistency_rules(): void
    {
        $user = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'status' => 'belum_dimulai',
            'progress' => 0,
        ]);

        Sanctum::actingAs($user);

        // Tidak konsisten: belum_dimulai != 0
        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'belum_dimulai',
            'progress' => 10,
        ])->assertStatus(422)->assertJsonValidationErrors(['progress']);

        // Tidak konsisten: sedang_dikerjakan = 0 atau 100
        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'sedang_dikerjakan',
            'progress' => 0,
        ])->assertStatus(422)->assertJsonValidationErrors(['progress']);

        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'sedang_dikerjakan',
            'progress' => 100,
        ])->assertStatus(422)->assertJsonValidationErrors(['progress']);

        // Tidak konsisten: selesai != 100
        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'selesai',
            'progress' => 95,
        ])->assertStatus(422)->assertJsonValidationErrors(['progress']);

        // Konsisten: sedang_dikerjakan = 50
        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'sedang_dikerjakan',
            'progress' => 50,
        ])->assertStatus(200)
            ->assertJsonPath('data.status', 'sedang_dikerjakan')
            ->assertJsonPath('data.progress', 50);

        // Konsisten: selesai = 100
        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'selesai',
            'progress' => 100,
        ])->assertStatus(200)
            ->assertJsonPath('data.status', 'selesai')
            ->assertJsonPath('data.progress', 100);
    }

    public function test_overdue_endpoint_and_is_overdue_flag(): void
    {
        $user = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $user->id]);

        $overdueTask = Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'deadline' => Carbon::now('Asia/Jakarta')->subDay(),
            'status' => 'belum_dimulai',
            'progress' => 0,
        ]);

        // Tugas selesai meski deadline lewat tidak dianggap terlambat
        Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'deadline' => Carbon::now('Asia/Jakarta')->subDays(2),
            'status' => 'selesai',
            'progress' => 100,
        ]);

        Sanctum::actingAs($user);

        $res = $this->getJson('/api/v1/tasks/overdue');
        $res->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $overdueTask->id)
            ->assertJsonPath('data.0.is_overdue', true);
    }

    public function test_user_cannot_access_other_users_task(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $owner->id]);
        $task = Task::factory()->create([
            'user_id' => $owner->id,
            'course_id' => $course->id,
        ]);

        Sanctum::actingAs($other);

        $this->getJson("/api/v1/tasks/{$task->id}")->assertStatus(403);
        $this->putJson("/api/v1/tasks/{$task->id}", [
            'course_id' => $course->id,
            'title' => 'Ubah',
            'deadline' => '2026-12-05T23:59:00+07:00',
            'priority' => 'rendah',
        ])->assertStatus(422);
        $this->patchJson("/api/v1/tasks/{$task->id}/progress", [
            'status' => 'selesai',
            'progress' => 100,
        ])->assertStatus(403);
        $this->deleteJson("/api/v1/tasks/{$task->id}")->assertStatus(403);
    }

    public function test_filter_sort_and_pagination_on_tasks_index(): void
    {
        $user = User::factory()->create();
        $c1 = Course::factory()->create(['user_id' => $user->id]);
        $c2 = Course::factory()->create(['user_id' => $user->id]);

        $tLow = Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $c1->id,
            'priority' => 'rendah',
            'status' => 'sedang_dikerjakan',
            'progress' => 20,
            'deadline' => Carbon::parse('2026-12-02 10:00:00', 'Asia/Jakarta'),
        ]);

        $tHigh = Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $c1->id,
            'priority' => 'tinggi',
            'status' => 'sedang_dikerjakan',
            'progress' => 40,
            'deadline' => Carbon::parse('2026-12-05 10:00:00', 'Asia/Jakarta'),
        ]);

        Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $c2->id,
            'priority' => 'tinggi',
            'status' => 'belum_dimulai',
            'progress' => 0,
            'deadline' => Carbon::parse('2026-12-01 10:00:00', 'Asia/Jakarta'),
        ]);

        Sanctum::actingAs($user);

        // Kombinasi filter + sort priority desc (tinggi > sedang > rendah) + pagination
        $res = $this->getJson("/api/v1/tasks?course_id={$c1->id}&status=sedang_dikerjakan&sort_by=priority&sort_order=desc&per_page=1&page=1");
        $res->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $tHigh->id)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.last_page', 2);

        // Halaman 2 harus berisi tLow
        $this->getJson("/api/v1/tasks?course_id={$c1->id}&status=sedang_dikerjakan&sort_by=priority&sort_order=desc&per_page=1&page=2")
            ->assertStatus(200)
            ->assertJsonPath('data.0.id', $tLow->id);
    }

    public function test_idempotency_key_prevents_duplicate_task_creation(): void
    {
        $user = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $user->id]);
        Sanctum::actingAs($user);

        $key = '550e8400-e29b-41d4-a716-446655440000';
        $payload = [
            'course_id' => $course->id,
            'title' => 'Tugas Idempoten',
            'deadline' => '2026-12-10T23:59:00+07:00',
            'priority' => 'tinggi',
        ];

        $first = $this->withHeader('Idempotency-Key', $key)
            ->postJson('/api/v1/tasks', $payload)
            ->assertStatus(201);

        $second = $this->withHeader('Idempotency-Key', $key)
            ->postJson('/api/v1/tasks', $payload)
            ->assertStatus(201)
            ->assertHeader('X-Idempotency-Replayed', 'true');

        $this->assertSame($first->json('data.id'), $second->json('data.id'));
        $this->assertDatabaseCount('tasks', 1);
    }
}
