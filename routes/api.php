<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CourseController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\TaskController;
use App\Http\Middleware\HandleIdempotency;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Endpoint Autentikasi Publik (dengan rate limit)
    Route::post('/register', [AuthController::class, 'register'])
        ->middleware('throttle:10,1');
    Route::post('/login', [AuthController::class, 'login']);

    // Endpoint Terproteksi Sanctum Bearer Token + Idempotency-Key untuk mutasi
    Route::middleware(['auth:sanctum', HandleIdempotency::class])->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);

        // Mata Kuliah (Courses)
        Route::apiResource('courses', CourseController::class);

        // Tugas (Tasks) - /tasks/overdue wajib didaftarkan SEBELUM /tasks/{task}
        Route::get('/tasks/overdue', [TaskController::class, 'overdue']);
        Route::patch('/tasks/{task}/progress', [TaskController::class, 'updateProgress']);
        Route::apiResource('tasks', TaskController::class);

        // Dashboard & Statistik
        Route::get('/dashboard', [DashboardController::class, 'dashboard']);
        Route::get('/statistics', [DashboardController::class, 'statistics']);
    });
});
