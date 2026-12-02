<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class IdempotencyTest extends TestCase
{
    use RefreshDatabase;

    public function test_same_key_and_same_payload_replays_response_without_duplication(): void
    {
        $user = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $user->id]);
        Sanctum::actingAs($user);

        $key = '11111111-1111-4111-8111-111111111111';
        $payload = [
            'course_id' => $course->id,
            'title' => 'Laporan Praktikum Idempoten',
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

    public function test_same_key_used_by_two_different_users_does_not_replay_across_users(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();
        $courseA = Course::factory()->create(['user_id' => $userA->id]);
        $courseB = Course::factory()->create(['user_id' => $userB->id]);

        $sharedKey = '22222222-2222-4222-8222-222222222222';

        Sanctum::actingAs($userA);
        $resA = $this->withHeader('Idempotency-Key', $sharedKey)
            ->postJson('/api/v1/tasks', [
                'course_id' => $courseA->id,
                'title' => 'Tugas User A',
                'deadline' => '2026-12-10T23:59:00+07:00',
                'priority' => 'sedang',
            ])
            ->assertStatus(201)
            ->assertHeaderMissing('X-Idempotency-Replayed');

        Sanctum::actingAs($userB);
        $resB = $this->withHeader('Idempotency-Key', $sharedKey)
            ->postJson('/api/v1/tasks', [
                'course_id' => $courseB->id,
                'title' => 'Tugas User B',
                'deadline' => '2026-12-10T23:59:00+07:00',
                'priority' => 'tinggi',
            ])
            ->assertStatus(201)
            ->assertHeaderMissing('X-Idempotency-Replayed');

        $this->assertNotSame($resA->json('data.id'), $resB->json('data.id'));
        $this->assertDatabaseCount('tasks', 2);
        $this->assertDatabaseHas('tasks', ['user_id' => $userA->id, 'title' => 'Tugas User A']);
        $this->assertDatabaseHas('tasks', ['user_id' => $userB->id, 'title' => 'Tugas User B']);
    }

    public function test_422_response_is_not_cached_and_subsequent_valid_request_succeeds(): void
    {
        $user = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $user->id]);
        Sanctum::actingAs($user);

        $key = '33333333-3333-4333-8333-333333333333';

        // Kirim dengan payload tidak valid -> 422 (tidak boleh di-cache)
        $this->withHeader('Idempotency-Key', $key)
            ->postJson('/api/v1/tasks', [
                'course_id' => $course->id,
                'title' => '',
                'deadline' => '2026-12-10T23:59:00+07:00',
                'priority' => 'tinggi',
            ])
            ->assertStatus(422);

        // Kirim ulang kunci yang sama dengan payload valid -> 201 dan tugas dibuat
        $this->withHeader('Idempotency-Key', $key)
            ->postJson('/api/v1/tasks', [
                'course_id' => $course->id,
                'title' => 'Tugas Valid Setelah 422',
                'deadline' => '2026-12-10T23:59:00+07:00',
                'priority' => 'tinggi',
            ])
            ->assertStatus(201)
            ->assertHeaderMissing('X-Idempotency-Replayed');

        $this->assertDatabaseCount('tasks', 1);
    }

    public function test_without_idempotency_key_two_posts_create_two_tasks(): void
    {
        $user = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $user->id]);
        Sanctum::actingAs($user);

        $payload = [
            'course_id' => $course->id,
            'title' => 'Tugas Tanpa Kunci',
            'deadline' => '2026-12-10T23:59:00+07:00',
            'priority' => 'rendah',
        ];

        $this->postJson('/api/v1/tasks', $payload)->assertStatus(201);
        $this->postJson('/api/v1/tasks', $payload)->assertStatus(201);

        $this->assertDatabaseCount('tasks', 2);
    }

    public function test_patch_progress_and_delete_task_with_same_key_replay_safely(): void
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

        $patchKey = '44444444-4444-4444-8444-444444444444';
        $this->withHeader('Idempotency-Key', $patchKey)
            ->patchJson("/api/v1/tasks/{$task->id}/progress", [
                'status' => 'sedang_dikerjakan',
                'progress' => 50,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.progress', 50);

        $this->withHeader('Idempotency-Key', $patchKey)
            ->patchJson("/api/v1/tasks/{$task->id}/progress", [
                'status' => 'sedang_dikerjakan',
                'progress' => 50,
            ])
            ->assertStatus(200)
            ->assertHeader('X-Idempotency-Replayed', 'true')
            ->assertJsonPath('data.progress', 50);

        $deleteKey = '55555555-5555-4555-8555-555555555555';
        $this->withHeader('Idempotency-Key', $deleteKey)
            ->deleteJson("/api/v1/tasks/{$task->id}")
            ->assertStatus(200);

        // Tanpa idempotency replay, DELETE kedua akan menghasilkan 404.
        // Dengan Idempotency-Key sama, respons 200 di-replay dan penghapusan hanya terjadi sekali.
        $this->withHeader('Idempotency-Key', $deleteKey)
            ->deleteJson("/api/v1/tasks/{$task->id}")
            ->assertStatus(200)
            ->assertHeader('X-Idempotency-Replayed', 'true');

        $this->assertDatabaseMissing('tasks', ['id' => $task->id]);
    }

    public function test_same_key_with_different_payload_replays_original_response_known_limitation(): void
    {
        // KETERBATASAN YANG DIKETAHUI:
        // HandleIdempotency saat ini hanya meng-hash (user_id + method + path + Idempotency-Key)
        // tanpa membandingkan hash body payload, sehingga tidak mengembalikan 409 Conflict
        // ketika Idempotency-Key yang sama dipakai dengan payload berbeda.
        $user = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $user->id]);
        Sanctum::actingAs($user);

        $key = '66666666-6666-4666-8666-666666666666';

        $first = $this->withHeader('Idempotency-Key', $key)
            ->postJson('/api/v1/tasks', [
                'course_id' => $course->id,
                'title' => 'Payload Pertama',
                'deadline' => '2026-12-10T23:59:00+07:00',
                'priority' => 'tinggi',
            ])
            ->assertStatus(201);

        $second = $this->withHeader('Idempotency-Key', $key)
            ->postJson('/api/v1/tasks', [
                'course_id' => $course->id,
                'title' => 'Payload Berbeda',
                'deadline' => '2026-12-11T23:59:00+07:00',
                'priority' => 'rendah',
            ])
            ->assertStatus(201)
            ->assertHeader('X-Idempotency-Replayed', 'true');

        $this->assertSame($first->json('data.id'), $second->json('data.id'));
        $this->assertSame('Payload Pertama', $second->json('data.title'));
        $this->assertDatabaseCount('tasks', 1);
    }
}
