<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CollaborationController;
use App\Http\Controllers\Api\V1\CourseController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\GamificationController;
use App\Http\Controllers\Api\V1\ReminderController;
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
        Route::get('/profile', [AuthController::class, 'profile']);
        Route::put('/me', [AuthController::class, 'updateProfile'])
            ->middleware('throttle:10,1');

        // Mata Kuliah (Courses)
        Route::apiResource('courses', CourseController::class);

        // Tugas (Tasks) - rute statis wajib didaftarkan SEBELUM /tasks/{task}
        Route::get('/tasks/overdue', [TaskController::class, 'overdue']);
        Route::post('/tasks/join', [CollaborationController::class, 'joinByCode'])
            ->middleware('throttle:10,1');
        Route::patch('/tasks/{task}/progress', [TaskController::class, 'updateProgress']);
        Route::apiResource('tasks', TaskController::class);

        // Kolaborasi Tugas Kelompok & Sub-tugas
        Route::post('/tasks/{task}/invite-code', [CollaborationController::class, 'generateInviteCode'])
            ->middleware('throttle:10,1');
        Route::post('/tasks/{task}/members', [CollaborationController::class, 'inviteMember'])
            ->middleware('throttle:15,1');
        Route::delete('/tasks/{task}/members/{user}', [CollaborationController::class, 'removeMember']);
        Route::get('/tasks/{task}/subtasks', [CollaborationController::class, 'subtasks']);
        Route::post('/tasks/{task}/subtasks', [CollaborationController::class, 'storeSubtask']);
        Route::patch('/subtasks/{subtask}', [CollaborationController::class, 'updateSubtask']);
        Route::delete('/subtasks/{subtask}', [CollaborationController::class, 'destroySubtask']);

        // Pengingat & Notifikasi In-App
        Route::post('/tasks/{task}/remind', [ReminderController::class, 'send']);
        Route::get('/reminders', [ReminderController::class, 'index']);
        Route::patch('/reminders/{reminder}/read', [ReminderController::class, 'markAsRead']);
        Route::post('/reminders/read-all', [ReminderController::class, 'markAllAsRead']);

        // Gamifikasi (Streak, Safe Day, XP)
        Route::get('/gamification', [GamificationController::class, 'index']);

        // Dashboard & Statistik
        Route::get('/dashboard', [DashboardController::class, 'dashboard']);
        Route::get('/statistics', [DashboardController::class, 'statistics']);
    });
});
