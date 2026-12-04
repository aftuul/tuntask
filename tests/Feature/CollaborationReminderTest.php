<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CollaborationReminderTest extends TestCase
{
    use RefreshDatabase;

    public function test_group_invite_subtasks_auto_progress_and_rbac(): void
    {
        $owner = User::factory()->create(['name' => 'Ketua']);
        $member = User::factory()->create(['name' => 'Anggota', 'email' => 'anggota@tuntask.test']);
        $course = Course::factory()->create(['user_id' => $owner->id]);

        $task = Task::factory()->create([
            'user_id' => $owner->id,
            'course_id' => $course->id,
            'status' => 'belum_dimulai',
            'progress' => 0,
            'deadline' => Carbon::now('Asia/Jakarta')->addDays(3),
        ]);

        Sanctum::actingAs($owner);

        // Generate 6-digit invite code
        $codeRes = $this->postJson("/api/v1/tasks/{$task->id}/invite-code")
            ->assertStatus(200);
        $inviteCode = $codeRes->json('data.invite_code');
        $this->assertSame(6, strlen($inviteCode));

        // Anggota bergabung via kode 6 digit
        Sanctum::actingAs($member);
        $this->postJson('/api/v1/tasks/join', ['invite_code' => $inviteCode])
            ->assertStatus(200)
            ->assertJsonPath('data.my_role', 'member');

        // Ketua membagi 2 sub-tugas (satu ke ketua, satu ke anggota)
        Sanctum::actingAs($owner);
        $subOwner = $this->postJson("/api/v1/tasks/{$task->id}/subtasks", [
            'title' => 'Bagian Ketua',
            'assignee_id' => $owner->id,
        ])->assertStatus(201)->json('data.id');

        $subMember = $this->postJson("/api/v1/tasks/{$task->id}/subtasks", [
            'title' => 'Bagian Anggota',
            'assignee_id' => $member->id,
        ])->assertStatus(201)->json('data.id');

        // Anggota memperbarui progres bagiannya menjadi 100% -> rata-rata tugas utama = 50% (sedang_dikerjakan)
        Sanctum::actingAs($member);
        $this->patchJson("/api/v1/subtasks/{$subMember}", ['progress' => 100])
            ->assertStatus(200)
            ->assertJsonPath('data.task_progress', 50)
            ->assertJsonPath('data.task_status', 'sedang_dikerjakan');

        // RBAC: Anggota TIDAK boleh mengubah sub-tugas milik ketua, maupun menghapus tugas utama
        $this->patchJson("/api/v1/subtasks/{$subOwner}", ['progress' => 100])->assertStatus(403);
        $this->deleteJson("/api/v1/tasks/{$task->id}")->assertStatus(403);
    }

    public function test_reminder_rules_deadline_threshold_cooldown_and_channels(): void
    {
        Mail::fake();

        $owner = User::factory()->create(['name' => 'Ketua']);
        $member = User::factory()->create(['name' => 'Anggota', 'email' => 'anggota2@tuntask.test']);
        $course = Course::factory()->create(['user_id' => $owner->id]);

        // Tugas masih > 48 jam lagi -> tombol Ingatkan harus ditolak (422)
        $farTask = Task::factory()->create([
            'user_id' => $owner->id,
            'course_id' => $course->id,
            'status' => 'belum_dimulai',
            'progress' => 0,
            'deadline' => Carbon::now('Asia/Jakarta')->addDays(5),
        ]);

        Sanctum::actingAs($owner);
        $this->postJson("/api/v1/tasks/{$farTask->id}/members", ['email' => 'anggota2@tuntask.test'])
            ->assertStatus(201);

        $this->postJson("/api/v1/tasks/{$farTask->id}/remind", [
            'recipient_id' => $member->id,
            'channel' => 'in_app',
        ])->assertStatus(422);

        // Tugas mendekati deadline (< 48 jam) -> pengingat berhasil & cooldown 6 jam berlaku
        $nearTask = Task::factory()->create([
            'user_id' => $owner->id,
            'course_id' => $course->id,
            'title' => 'Proyek SWSL12',
            'status' => 'sedang_dikerjakan',
            'progress' => 20,
            'deadline' => Carbon::now('Asia/Jakarta')->addHours(24),
        ]);

        $this->postJson("/api/v1/tasks/{$nearTask->id}/members", ['email' => 'anggota2@tuntask.test'])
            ->assertStatus(201);

        $this->postJson("/api/v1/tasks/{$nearTask->id}/subtasks", [
            'title' => 'Bab 3 Desain',
            'assignee_id' => $member->id,
        ])->assertStatus(201);

        $remindRes = $this->postJson("/api/v1/tasks/{$nearTask->id}/remind", [
            'recipient_id' => $member->id,
            'channel' => 'whatsapp',
        ])->assertStatus(201);

        $this->assertStringContainsString('https://wa.me/?text=', $remindRes->json('data.whatsapp_url'));

        // Kirim ulang dalam 6 jam -> ditolak 429 cooldown
        $this->postJson("/api/v1/tasks/{$nearTask->id}/remind", [
            'recipient_id' => $member->id,
            'channel' => 'in_app',
        ])->assertStatus(429);

        // Anggota melihat notifikasi in-app dan menandainya sudah dibaca
        Sanctum::actingAs($member);
        $listRes = $this->getJson('/api/v1/reminders')
            ->assertStatus(200)
            ->assertJsonPath('data.unread_count', 1);

        $reminderId = $listRes->json('data.items.0.id');
        $this->patchJson("/api/v1/reminders/{$reminderId}/read")
            ->assertStatus(200)
            ->assertJsonPath('data.is_read', true);
    }

    public function test_whatsapp_reminder_uses_normalized_recipient_phone_when_present(): void
    {
        $owner = User::factory()->create();
        $member = User::factory()->create([
            'email' => 'anggotawa@tuntask.test',
            'phone' => '0812-3456-7890',
        ]);

        Sanctum::actingAs($owner);
        $course = Course::create(['user_id' => $owner->id, 'name' => 'RPL', 'color' => '#2563EB']);
        $task = Task::create([
            'user_id' => $owner->id,
            'course_id' => $course->id,
            'title' => 'Laporan Akhir',
            'priority' => 'tinggi',
            'status' => 'sedang_dikerjakan',
            'progress' => 40,
            'deadline' => Carbon::now('Asia/Jakarta')->addHours(12),
        ]);

        $this->postJson("/api/v1/tasks/{$task->id}/members", ['email' => 'anggotawa@tuntask.test'])
            ->assertStatus(201);

        $remindRes = $this->postJson("/api/v1/tasks/{$task->id}/remind", [
            'recipient_id' => $member->id,
            'channel' => 'whatsapp',
        ])->assertStatus(201);

        $this->assertStringStartsWith(
            'https://wa.me/6281234567890?text=',
            $remindRes->json('data.whatsapp_url')
        );
    }
}
