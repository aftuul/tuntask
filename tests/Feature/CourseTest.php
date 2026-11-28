<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_crud_own_courses(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // List kosong tetap 200 dengan data []
        $this->getJson('/api/v1/courses')
            ->assertStatus(200)
            ->assertJson(['data' => []]);

        // Create
        $createRes = $this->postJson('/api/v1/courses', [
            'name' => 'Basis Data Lanjut',
        ]);
        $createRes->assertStatus(201)
            ->assertJsonPath('data.name', 'Basis Data Lanjut')
            ->assertJsonPath('data.user_id', $user->id);

        $courseId = $createRes->json('data.id');

        // Show
        $this->getJson("/api/v1/courses/{$courseId}")
            ->assertStatus(200)
            ->assertJsonPath('data.name', 'Basis Data Lanjut');

        // Update
        $this->putJson("/api/v1/courses/{$courseId}", [
            'name' => 'Basis Data Terdistribusi',
        ])->assertStatus(200)
            ->assertJsonPath('data.name', 'Basis Data Terdistribusi');

        // Delete (kosong)
        $this->deleteJson("/api/v1/courses/{$courseId}")
            ->assertStatus(200);

        $this->assertDatabaseMissing('courses', ['id' => $courseId]);
    }

    public function test_cannot_delete_course_that_still_has_tasks(): void
    {
        $user = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $user->id]);
        Task::factory()->create([
            'user_id' => $user->id,
            'course_id' => $course->id,
        ]);

        Sanctum::actingAs($user);

        $this->deleteJson("/api/v1/courses/{$course->id}")
            ->assertStatus(422)
            ->assertJsonStructure(['message', 'errors' => ['course']]);

        $this->assertDatabaseHas('courses', ['id' => $course->id]);
    }

    public function test_user_cannot_access_other_users_course(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $course = Course::factory()->create(['user_id' => $owner->id]);

        Sanctum::actingAs($other);

        $this->getJson("/api/v1/courses/{$course->id}")->assertStatus(403);
        $this->putJson("/api/v1/courses/{$course->id}", ['name' => 'Hack'])->assertStatus(403);
        $this->deleteJson("/api/v1/courses/{$course->id}")->assertStatus(403);
    }
}
