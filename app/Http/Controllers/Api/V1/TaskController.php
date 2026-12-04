<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\TaskFilterRequest;
use App\Http\Requests\UpdateTaskProgressRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Services\GamificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class TaskController extends Controller
{
    public function __construct(private readonly GamificationService $gamification)
    {
    }

    /**
     * API-10 & API-17..22: Menampilkan daftar tugas dengan filter, sorting, dan paginasi.
     */
    public function index(TaskFilterRequest $request): JsonResponse
    {
        $query = Task::query()
            ->accessibleBy($request->user()->id)
            ->with(['course', 'members.user', 'subtasks.assignee'])
            ->withCount(['members', 'subtasks']);

        if ($request->filled('course_id')) {
            $query->where('course_id', $request->integer('course_id'));
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->string('priority')->toString());
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('search')) {
            $search = $request->string('search')->trim()->toString();
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->boolean('overdue')) {
            $query->overdue();
        }

        if ($request->filled('deadline_from')) {
            $from = Carbon::parse($request->string('deadline_from')->toString(), 'Asia/Jakarta')->startOfDay();
            $query->where('deadline', '>=', $from);
        }

        if ($request->filled('deadline_to')) {
            $to = Carbon::parse($request->string('deadline_to')->toString(), 'Asia/Jakarta')->endOfDay();
            $query->where('deadline', '<=', $to);
        }

        $sortBy = $request->input('sort_by', 'deadline');
        $sortOrder = strtolower($request->input('sort_order', 'asc')) === 'desc' ? 'desc' : 'asc';

        if ($sortBy === 'priority') {
            $query->orderByRaw(
                "CASE priority WHEN 'tinggi' THEN 3 WHEN 'sedang' THEN 2 WHEN 'rendah' THEN 1 ELSE 0 END {$sortOrder}"
            )->orderBy('id', 'asc');
        } else {
            $query->orderBy('deadline', $sortOrder)->orderBy('id', 'asc');
        }

        $perPage = min(100, max(1, (int) $request->input('per_page', 20)));
        $paginator = $query->paginate($perPage);

        $message = $paginator->isEmpty()
            ? 'Tidak ada tugas yang ditemukan'
            : 'Daftar tugas berhasil diambil';

        return response()->json([
            'message' => $message,
            'data' => TaskResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ], 200);
    }

    /**
     * API-16: Menampilkan daftar tugas yang terlambat menurut waktu WIB.
     */
    public function overdue(Request $request): JsonResponse
    {
        $tasks = Task::query()
            ->accessibleBy($request->user()->id)
            ->with(['course', 'members.user', 'subtasks.assignee'])
            ->withCount(['members', 'subtasks'])
            ->overdue()
            ->orderBy('deadline', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        $message = $tasks->isEmpty()
            ? 'Tidak ada tugas yang terlambat'
            : 'Daftar tugas terlambat berhasil diambil';

        return response()->json([
            'message' => $message,
            'data' => TaskResource::collection($tasks),
        ], 200);
    }

    /**
     * API-11: Menambahkan tugas baru (status awal selalu belum_dimulai dan progres 0).
     */
    public function store(StoreTaskRequest $request): JsonResponse
    {
        $user = $request->user();
        $activeTasksBefore = Task::query()
            ->accessibleBy($user->id)
            ->where('status', '!=', 'selesai')
            ->count();

        $deadline = Carbon::parse($request->string('deadline')->toString(), 'Asia/Jakarta')
            ->setTimezone('Asia/Jakarta');

        $task = DB::transaction(function () use ($request, $user, $deadline) {
            return Task::query()->create([
                'user_id' => $user->id,
                'course_id' => $request->integer('course_id'),
                'title' => $request->string('title')->trim()->toString(),
                'description' => $request->filled('description')
                    ? $request->string('description')->trim()->toString()
                    : null,
                'deadline' => $deadline,
                'priority' => $request->string('priority')->toString(),
                'status' => 'belum_dimulai',
                'progress' => 0,
            ]);
        });

        $this->gamification->recordTaskCreated($user, $task, $activeTasksBefore);

        $task->load(['course', 'members.user', 'subtasks.assignee'])->loadCount(['members', 'subtasks']);

        return response()->json([
            'message' => 'Tugas berhasil ditambahkan',
            'data' => new TaskResource($task),
        ], 201);
    }

    /**
     * API-12: Menampilkan detail tugas tertentu.
     */
    public function show(Task $task): JsonResponse
    {
        Gate::authorize('view', $task);

        $task->load(['course', 'members.user', 'subtasks.assignee'])->loadCount(['members', 'subtasks']);

        return response()->json([
            'message' => 'Detail tugas berhasil diambil',
            'data' => new TaskResource($task),
        ], 200);
    }

    /**
     * API-13: Memperbarui detail tugas.
     */
    public function update(UpdateTaskRequest $request, Task $task): JsonResponse
    {
        Gate::authorize('update', $task);

        $deadline = Carbon::parse($request->string('deadline')->toString(), 'Asia/Jakarta')
            ->setTimezone('Asia/Jakarta');

        DB::transaction(function () use ($request, $task, $deadline) {
            $task->update([
                'course_id' => $request->integer('course_id'),
                'title' => $request->string('title')->trim()->toString(),
                'description' => $request->filled('description')
                    ? $request->string('description')->trim()->toString()
                    : null,
                'deadline' => $deadline,
                'priority' => $request->string('priority')->toString(),
            ]);
        });

        $task->load('course');

        return response()->json([
            'message' => 'Tugas berhasil diperbarui',
            'data' => new TaskResource($task),
        ], 200);
    }

    /**
     * API-15: Memperbarui status dan progres tugas sesuai aturan konsistensi.
     */
    public function updateProgress(UpdateTaskProgressRequest $request, Task $task): JsonResponse
    {
        Gate::authorize('updateProgress', $task);

        if ($task->subtasks()->exists()) {
            return response()->json([
                'message' => 'Progres tugas kelompok dihitung otomatis dari rata-rata sub-tugas.',
                'errors' => [
                    'progress' => ['Perbarui progres melalui sub-tugas masing-masing anggota.'],
                ],
            ], 422);
        }

        $user = $request->user();
        $oldProgress = (int) $task->progress;
        $newProgress = $request->integer('progress');
        $newStatus = $request->string('status')->toString();

        $activeTasksBefore = Task::query()
            ->accessibleBy($user->id)
            ->where('status', '!=', 'selesai')
            ->count();

        DB::transaction(function () use ($task, $newStatus, $newProgress) {
            $task->update([
                'status' => $newStatus,
                'progress' => $newProgress,
            ]);
        });

        $this->gamification->recordProgressOrCompletion(
            $user,
            $task,
            $oldProgress,
            $newProgress,
            $newStatus,
            $activeTasksBefore
        );

        $task->load(['course', 'members.user', 'subtasks.assignee'])->loadCount(['members', 'subtasks']);

        return response()->json([
            'message' => 'Progres tugas berhasil diperbarui',
            'data' => new TaskResource($task),
        ], 200);
    }

    /**
     * API-14: Menghapus tugas.
     */
    public function destroy(Task $task): JsonResponse
    {
        Gate::authorize('delete', $task);

        DB::transaction(function () use ($task) {
            $task->delete();
        });

        return response()->json([
            'message' => 'Tugas berhasil dihapus',
            'data' => null,
        ], 200);
    }
}
