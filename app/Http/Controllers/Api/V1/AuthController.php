<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    /**
     * API-01: Mendaftarkan akun mahasiswa baru.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::query()->create([
            'name' => $request->string('name')->trim()->toString(),
            'email' => Str::lower($request->string('email')->trim()->toString()),
            'phone' => $request->filled('phone') ? $request->string('phone')->trim()->toString() : null,
            'password' => $request->string('password')->toString(),
        ]);

        $token = $user->createToken('tuntask-web')->plainTextToken;

        return response()->json([
            'message' => 'Pendaftaran akun berhasil',
            'data' => [
                'user' => new UserResource($user),
                'token' => $token,
            ],
        ], 201);
    }

    /**
     * API-02: Verifikasi kredensial dan terbitkan Bearer Token.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $email = Str::lower($request->string('email')->trim()->toString());
        $throttleKey = 'login:' . $email . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return response()->json([
                'message' => "Terlalu banyak percobaan login gagal. Silakan coba lagi dalam {$seconds} detik.",
            ], 429);
        }

        $user = User::query()->where('email', $email)->first();

        if (! $user || ! Hash::check($request->string('password')->toString(), $user->password)) {
            RateLimiter::hit($throttleKey, 60);

            return response()->json([
                'message' => 'Email atau password salah.',
            ], 401);
        }

        RateLimiter::clear($throttleKey);

        $token = $user->createToken('tuntask-web')->plainTextToken;

        return response()->json([
            'message' => 'Login berhasil',
            'data' => [
                'user' => new UserResource($user),
                'token' => $token,
            ],
        ], 200);
    }

    /**
     * API-03: Mengakhiri sesi dan mencabut token aktif.
     */
    public function logout(Request $request): JsonResponse
    {
        $token = $request->user()->currentAccessToken();

        if ($token) {
            $token->delete();
        }

        return response()->json([
            'message' => 'Logout berhasil',
            'data' => null,
        ], 200);
    }

    /**
     * API-04: Mengambil profil pengguna yang sedang login.
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'message' => 'Data pengguna berhasil diambil',
            'data' => new UserResource($request->user()),
        ], 200);
    }

    /**
     * Mengambil profil lengkap beserta daftar tugas kelompok yang tergabung.
     */
    public function profile(Request $request): JsonResponse
    {
        $user = $request->user();

        $groups = Task::query()
            ->where(function ($q) use ($user) {
                $q->where(function ($ownerQ) use ($user) {
                    $ownerQ->where('user_id', $user->id)
                        ->where(function ($grp) {
                            $grp->has('members')->orWhereNotNull('invite_code');
                        });
                })->orWhereHas('members', fn ($m) => $m->where('user_id', $user->id));
            })
            ->with(['course:id,name'])
            ->withCount('members')
            ->orderBy('deadline', 'asc')
            ->get()
            ->map(fn (Task $task) => [
                'id' => $task->id,
                'title' => $task->title,
                'course_name' => $task->course?->name,
                'my_role' => $task->user_id === $user->id ? 'owner' : 'member',
                'members_count' => $task->members_count + 1,
                'progress' => (int) $task->progress,
                'status' => $task->status,
                'invite_code' => $task->user_id === $user->id ? $task->invite_code : null,
                'deadline' => $task->deadline?->copy()->setTimezone('Asia/Jakarta')->toIso8601String(),
            ]);

        return response()->json([
            'message' => 'Profil lengkap berhasil diambil',
            'data' => [
                'user' => new UserResource($user),
                'groups' => $groups,
            ],
        ], 200);
    }

    /**
     * Memperbarui pengaturan akun (nama, nomor WhatsApp, dan opsional kata sandi).
     */
    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();

        $passwordChanged = false;
        if ($request->filled('password')) {
            if (! Hash::check($request->string('current_password')->toString(), $user->password)) {
                return response()->json([
                    'message' => 'Validasi gagal',
                    'errors' => [
                        'current_password' => ['Kata sandi saat ini tidak sesuai.'],
                    ],
                ], 422);
            }
            $user->password = $request->string('password')->toString();
            $passwordChanged = true;
        }

        $user->name = $request->string('name')->trim()->toString();
        $user->phone = $request->filled('phone') ? $request->string('phone')->trim()->toString() : null;
        $user->save();

        // Cabut semua token sesi perangkat lain jika kata sandi diubah
        if ($passwordChanged) {
            $currentToken = $user->currentAccessToken();
            $currentTokenId = is_object($currentToken) && isset($currentToken->id) ? $currentToken->id : null;
            $user->tokens()
                ->when($currentTokenId, fn ($q) => $q->where('id', '!=', $currentTokenId))
                ->delete();
        }

        return response()->json([
            'message' => 'Pengaturan akun berhasil diperbarui',
            'data' => new UserResource($user),
        ], 200);
    }
}
