<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_security_headers_and_csp_are_present_on_web_and_api(): void
    {
        $webRes = $this->get('/');
        $webRes->assertStatus(200)
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
        $this->assertStringContainsString("default-src 'self'", (string) $webRes->headers->get('Content-Security-Policy'));
        $this->assertStringContainsString("object-src 'none'", (string) $webRes->headers->get('Content-Security-Policy'));

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $apiRes = $this->getJson('/api/v1/me');
        $apiRes->assertStatus(200)
            ->assertHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    }

    public function test_join_by_code_endpoint_is_rate_limited(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/tasks/join', [
                'invite_code' => 'ZZZ999',
            ])->assertStatus(422);
        }

        $this->postJson('/api/v1/tasks/join', [
            'invite_code' => 'ZZZ999',
        ])->assertStatus(429);
    }

    public function test_changing_password_revokes_other_active_tokens(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('password123'),
        ]);

        $tokenA = $user->createToken('device-a')->plainTextToken;
        $tokenB = $user->createToken('device-b')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->putJson('/api/v1/me', [
                'name' => $user->name,
                'current_password' => 'password123',
                'password' => 'passwordbaru123',
                'password_confirmation' => 'passwordbaru123',
            ])
            ->assertStatus(200);

        $this->app['auth']->forgetGuards();

        // Token perangkat lain (device-b) harus dicabut
        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->getJson('/api/v1/me')
            ->assertStatus(401);

        // Token aktif saat ini (device-a) tetap valid
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->getJson('/api/v1/me')
            ->assertStatus(200);
    }
}
