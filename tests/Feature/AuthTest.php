<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_password_is_hidden(): void
    {
        $response = $this->postJson('/api/v1/register', [
            'name' => 'Dhiya Rahma',
            'email' => 'dhiya@tuntask.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'message',
                'data' => [
                    'user' => ['id', 'name', 'email', 'created_at', 'updated_at'],
                    'token',
                ],
            ])
            ->assertJsonMissingPath('data.user.password');

        $this->assertDatabaseHas('users', [
            'email' => 'dhiya@tuntask.test',
            'name' => 'Dhiya Rahma',
        ]);
    }

    public function test_register_validation_fails_with_422(): void
    {
        User::factory()->create(['email' => 'existing@tuntask.test']);

        $response = $this->postJson('/api/v1/register', [
            'name' => '',
            'email' => 'existing@tuntask.test',
            'password' => 'short',
            'password_confirmation' => 'mismatch',
        ]);

        $response->assertStatus(422)
            ->assertJson(['message' => 'Validasi gagal'])
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_user_can_login_get_me_and_logout(): void
    {
        $user = User::factory()->create([
            'email' => 'mahasiswa@tuntask.test',
            'password' => Hash::make('password123'),
        ]);

        $loginResponse = $this->postJson('/api/v1/login', [
            'email' => 'mahasiswa@tuntask.test',
            'password' => 'password123',
        ]);

        $loginResponse->assertStatus(200)
            ->assertJsonPath('data.user.id', $user->id);

        $token = $loginResponse->json('data.token');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/me')
            ->assertStatus(200)
            ->assertJsonPath('data.email', 'mahasiswa@tuntask.test');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/logout')
            ->assertStatus(200);

        // Pastikan guard auth direset sebelum memakai token yang sudah dicabut
        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/me')
            ->assertStatus(401);
    }

    public function test_login_is_throttled_after_five_failed_attempts(): void
    {
        User::factory()->create([
            'email' => 'throttle@tuntask.test',
            'password' => Hash::make('password123'),
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/login', [
                'email' => 'throttle@tuntask.test',
                'password' => 'wrong-password',
            ])->assertStatus(401);
        }

        $this->postJson('/api/v1/login', [
            'email' => 'throttle@tuntask.test',
            'password' => 'wrong-password',
        ])->assertStatus(429);
    }

    public function test_unauthenticated_request_returns_401_json(): void
    {
        $this->getJson('/api/v1/courses')
            ->assertStatus(401)
            ->assertJsonStructure(['message']);
    }

    public function test_user_can_get_profile_and_update_account_settings(): void
    {
        $user = User::factory()->create([
            'name' => 'Mahasiswa Lama',
            'email' => 'profil@tuntask.test',
            'password' => Hash::make('password123'),
            'phone' => null,
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/profile')
            ->assertStatus(200)
            ->assertJsonPath('data.user.email', 'profil@tuntask.test')
            ->assertJsonPath('data.groups', []);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/me', [
                'name' => 'Mahasiswa Baru',
                'phone' => '081234567890',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.name', 'Mahasiswa Baru')
            ->assertJsonPath('data.phone', '081234567890');

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/me', [
                'name' => 'Mahasiswa Baru',
                'current_password' => 'salah123',
                'password' => 'passwordbaru123',
                'password_confirmation' => 'passwordbaru123',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/me', [
                'name' => 'Mahasiswa Baru',
                'current_password' => 'password123',
                'password' => 'passwordbaru123',
                'password_confirmation' => 'passwordbaru123',
            ])
            ->assertStatus(200);
    }
}
