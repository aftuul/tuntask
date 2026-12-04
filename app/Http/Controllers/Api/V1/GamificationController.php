<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\GamificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GamificationController extends Controller
{
    public function __construct(private readonly GamificationService $gamification)
    {
    }

    /**
     * Menampilkan profil gamifikasi pengguna (XP, level, streak WIB, Safe Day, log XP).
     */
    public function index(Request $request): JsonResponse
    {
        $freshUser = $request->user()->fresh();

        return response()->json([
            'message' => 'Data gamifikasi berhasil diambil',
            'data' => $this->gamification->getSummary($freshUser),
        ], 200);
    }
}
