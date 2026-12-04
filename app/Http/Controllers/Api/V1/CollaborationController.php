<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\InviteMemberRequest;
use App\Http\Requests\JoinTaskRequest;
use App\Http\Requests\StoreSubtaskRequest;
use App\Http\Requests\UpdateSubtaskRequest;
use App\Http\Resources\SubtaskResource;
use App\Http\Resources\TaskMemberResource;
use App\Http\Resources\TaskResource;
use App\Models\Subtask;
use App\Models\Task;
use App\Models\TaskMember;
use App\Models\User;
use App\Services\GamificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

class CollaborationController extends Controller
{
    public function __construct(private readonly GamificationService $gamification)
    {
    }

    /**
     * Membuat atau mengambil kode undangan 6 digit untuk tugas kelompok (khusus pemilik/ketua).
     */
    public function generateInviteCode(Task $task): JsonResponse
    {
        Gate::authorize('manageMembers', $task);

        if (! $task->invite_code) {
            do {
                $code = strtoupper(Str::random(6));
            } while (Task::query()->where('invite_code', $code)->exists());

            $task->update(['invite_code' => $code]);
        }

        return response()->json([
            'message' => 'Kode undangan berhasil dibuat',
            'data' => [
                'task_id' => $task->id,
                'invite_code' => $task->invite_code,
            ],
        ], 200);
    }

    /**
     * Bergabung ke tugas kelompok menggunakan kode undangan 6 digit.
     */
    public function joinByCode(JoinTaskRequest $request): JsonResponse
    {
        $code = strtoupper($request->string('invite_code')->trim()->toString());
        $task = Task::query()->where('invite_code', $code)->first();

        if (! $task) {
            return response()->json([
                'message' => 'Kode undangan tidak ditemukan.',
                'errors' => ['invite_code' => ['Kode undangan tidak valid atau sudah tidak aktif.']],
            ], 422);
        }

        $user = $request->user();

        if ($task->user_id === $user->id) {
            return response()->json([
                'message' => 'Anda sudah menjadi pemilik tugas ini.',
                'data' => new TaskResource($task->load(['course', 'members.user', 'subtasks.assignee'])),
            ], 200);
        }

        TaskMember::query()->firstOrCreate(
            ['task_id' => $task->id, 'user_id' => $user->id],
            ['role' => 'member']
        );

        $task->load(['course', 'members.user', 'subtasks.assignee']);

        return response()->json([
            'message' => 'Berhasil bergabung ke tugas kelompok',
            'data' => new TaskResource($task),
        ], 200);
    }

    /**
     * Mengundang anggota ke tugas kelompok melalui email akun TunTask (khusus pemilik/ketua).
     */
    public function inviteMember(InviteMemberRequest $request, Task $task): JsonResponse
    {
        Gate::authorize('manageMembers', $task);

        $email = Str::lower($request->string('email')->trim()->toString());
        $targetUser = User::query()->where('email', $email)->firstOrFail();

        if ($targetUser->id === $task->user_id) {
            return response()->json([
                'message' => 'Pemilik tugas tidak perlu diundang sebagai anggota.',
                'errors' => ['email' => ['Email tersebut adalah pemilik tugas ini.']],
            ], 422);
        }

        $exists = TaskMember::query()
            ->where('task_id', $task->id)
            ->where('user_id', $targetUser->id)
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Pengguna sudah terdaftar sebagai anggota tugas ini.',
                'errors' => ['email' => ['Anggota sudah bergabung pada tugas ini.']],
            ], 422);
        }

        $member = TaskMember::query()->create([
            'task_id' => $task->id,
            'user_id' => $targetUser->id,
            'role' => 'member',
        ]);

        $member->load('user');

        return response()->json([
            'message' => 'Anggota berhasil ditambahkan ke tugas kelompok',
            'data' => new TaskMemberResource($member),
        ], 201);
    }

    /**
     * Menghapus anggota dari tugas kelompok (khusus pemilik/ketua).
     */
    public function removeMember(Task $task, User $user): JsonResponse
    {
        Gate::authorize('manageMembers', $task);

        $deleted = TaskMember::query()
            ->where('task_id', $task->id)
            ->where('user_id', $user->id)
            ->delete();

        if (! $deleted) {
            return response()->json([
                'message' => 'Anggota tidak ditemukan pada tugas ini.',
            ], 404);
        }

        // Kosongkan assignee_id pada sub-tugas milik anggota yang dihapus
        Subtask::query()
            ->where('task_id', $task->id)
            ->where('assignee_id', $user->id)
            ->update(['assignee_id' => null]);

        return response()->json([
            'message' => 'Anggota berhasil dihapus dari tugas kelompok',
            'data' => null,
        ], 200);
    }

    /**
     * Daftar sub-tugas pada suatu tugas.
     */
    public function subtasks(Task $task): JsonResponse
    {
        Gate::authorize('view', $task);

        $subtasks = $task->subtasks()->with('assignee')->orderBy('id')->get();

        return response()->json([
            'message' => $subtasks->isEmpty() ? 'Belum ada sub-tugas' : 'Daftar sub-tugas berhasil diambil',
            'data' => SubtaskResource::collection($subtasks),
        ], 200);
    }

    /**
     * Menambahkan sub-tugas baru dan menugaskannya ke anggota (PIC) — khusus pemilik/ketua.
     */
    public function storeSubtask(StoreSubtaskRequest $request, Task $task): JsonResponse
    {
        Gate::authorize('manageMembers', $task);

        $assigneeId = $request->filled('assignee_id') ? $request->integer('assignee_id') : null;
        if ($assigneeId !== null && ! $this->isValidParticipant($task, $assigneeId)) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => ['assignee_id' => ['PIC harus merupakan pemilik atau anggota tugas ini.']],
            ], 422);
        }

        $subtask = DB::transaction(function () use ($request, $task, $assigneeId) {
            $created = Subtask::query()->create([
                'task_id' => $task->id,
                'assignee_id' => $assigneeId,
                'title' => $request->string('title')->trim()->toString(),
                'progress' => 0,
            ]);

            $this->recalculateTaskFromSubtasks($task);

            return $created;
        });

        $subtask->load('assignee');

        return response()->json([
            'message' => 'Sub-tugas berhasil ditambahkan',
            'data' => new SubtaskResource($subtask),
        ], 201);
    }

    /**
     * Memperbarui progres/detail sub-tugas.
     * Pemilik dapat mengubah semua sub-tugas; anggota hanya dapat mengubah progres sub-tugas miliknya sendiri.
     */
    public function updateSubtask(UpdateSubtaskRequest $request, Subtask $subtask): JsonResponse
    {
        $task = $subtask->task;
        $user = $request->user();

        Gate::authorize('view', $task);

        $isOwner = $task->user_id === $user->id;
        if (! $isOwner && $subtask->assignee_id !== $user->id) {
            return response()->json([
                'message' => 'Anda hanya dapat memperbarui progres sub-tugas yang ditugaskan kepada Anda.',
            ], 403);
        }

        if (! $isOwner && ($request->has('title') || $request->has('assignee_id'))) {
            return response()->json([
                'message' => 'Hanya ketua kelompok yang dapat mengubah judul atau PIC sub-tugas.',
            ], 403);
        }

        if ($isOwner && $request->filled('assignee_id') && ! $this->isValidParticipant($task, $request->integer('assignee_id'))) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => ['assignee_id' => ['PIC harus merupakan pemilik atau anggota tugas ini.']],
            ], 422);
        }

        $oldTaskProgress = (int) $task->progress;
        $oldSubtaskProgress = (int) $subtask->progress;
        $activeTasksBefore = Task::query()
            ->accessibleBy($user->id)
            ->where('status', '!=', 'selesai')
            ->count();

        DB::transaction(function () use ($request, $subtask, $task, $isOwner) {
            $updates = [];
            if ($request->has('progress')) {
                $updates['progress'] = $request->integer('progress');
            }
            if ($isOwner && $request->has('title')) {
                $updates['title'] = $request->string('title')->trim()->toString();
            }
            if ($isOwner && $request->has('assignee_id')) {
                $updates['assignee_id'] = $request->filled('assignee_id') ? $request->integer('assignee_id') : null;
            }

            if (! empty($updates)) {
                $subtask->update($updates);
                $this->recalculateTaskFromSubtasks($task);
            }
        });

        $task->refresh();
        $subtask->load('assignee');

        $gamificationResult = null;
        if ($request->has('progress') && (int) $subtask->progress > $oldSubtaskProgress) {
            $gamificationResult = $this->gamification->recordProgressOrCompletion(
                $user,
                $task,
                $oldTaskProgress,
                (int) $task->progress,
                $task->status,
                $activeTasksBefore
            );
        }

        return response()->json([
            'message' => 'Sub-tugas berhasil diperbarui',
            'data' => [
                'subtask' => new SubtaskResource($subtask),
                'task_progress' => (int) $task->progress,
                'task_status' => $task->status,
                'gamification' => $gamificationResult,
            ],
        ], 200);
    }

    /**
     * Menghapus sub-tugas (khusus pemilik/ketua).
     */
    public function destroySubtask(Subtask $subtask): JsonResponse
    {
        $task = $subtask->task;
        Gate::authorize('manageMembers', $task);

        DB::transaction(function () use ($subtask, $task) {
            $subtask->delete();
            $this->recalculateTaskFromSubtasks($task);
        });

        return response()->json([
            'message' => 'Sub-tugas berhasil dihapus',
            'data' => null,
        ], 200);
    }

    private function isValidParticipant(Task $task, int $userId): bool
    {
        if ($task->user_id === $userId) {
            return true;
        }

        return $task->members()->where('user_id', $userId)->exists();
    }

    private function recalculateTaskFromSubtasks(Task $task): void
    {
        $count = $task->subtasks()->count();
        if ($count === 0) {
            return;
        }

        $avg = (int) round((float) $task->subtasks()->avg('progress'));
        $avg = max(0, min(100, $avg));

        $status = match (true) {
            $avg === 0 => 'belum_dimulai',
            $avg === 100 => 'selesai',
            default => 'sedang_dikerjakan',
        };

        $task->update([
            'progress' => $avg,
            'status' => $status,
        ]);
    }
}
