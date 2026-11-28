<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourseRequest;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CourseController extends Controller
{
    /**
     * API-05: Menampilkan seluruh mata kuliah milik pengguna login.
     */
    public function index(Request $request): JsonResponse
    {
        $nowWib = Carbon::now('Asia/Jakarta');

        $courses = Course::query()
            ->where('user_id', $request->user()->id)
            ->withCount([
                'tasks',
                'tasks as completed_tasks_count' => fn ($query) => $query->where('status', 'selesai'),
                'tasks as overdue_tasks_count' => fn ($query) => $query
                    ->where('status', '!=', 'selesai')
                    ->where('deadline', '<', $nowWib),
            ])
            ->orderBy('name', 'asc')
            ->get();

        $message = $courses->isEmpty()
            ? 'Belum ada mata kuliah yang terdaftar'
            : 'Daftar mata kuliah berhasil diambil';

        return response()->json([
            'message' => $message,
            'data' => CourseResource::collection($courses),
        ], 200);
    }

    /**
     * API-06: Menambahkan mata kuliah baru milik pengguna login.
     */
    public function store(CourseRequest $request): JsonResponse
    {
        $course = DB::transaction(function () use ($request) {
            return Course::query()->create([
                'user_id' => $request->user()->id,
                'name' => $request->string('name')->trim()->toString(),
            ]);
        });

        $course->loadCount('tasks');

        return response()->json([
            'message' => 'Mata kuliah berhasil ditambahkan',
            'data' => new CourseResource($course),
        ], 201);
    }

    /**
     * API-07: Menampilkan detail mata kuliah tertentu.
     */
    public function show(Course $course): JsonResponse
    {
        Gate::authorize('view', $course);

        $nowWib = Carbon::now('Asia/Jakarta');
        $course->loadCount([
            'tasks',
            'tasks as completed_tasks_count' => fn ($query) => $query->where('status', 'selesai'),
            'tasks as overdue_tasks_count' => fn ($query) => $query
                ->where('status', '!=', 'selesai')
                ->where('deadline', '<', $nowWib),
        ]);

        return response()->json([
            'message' => 'Detail mata kuliah berhasil diambil',
            'data' => new CourseResource($course),
        ], 200);
    }

    /**
     * API-08: Memperbarui nama mata kuliah.
     */
    public function update(CourseRequest $request, Course $course): JsonResponse
    {
        Gate::authorize('update', $course);

        DB::transaction(function () use ($request, $course) {
            $course->update([
                'name' => $request->string('name')->trim()->toString(),
            ]);
        });

        $course->loadCount('tasks');

        return response()->json([
            'message' => 'Mata kuliah berhasil diperbarui',
            'data' => new CourseResource($course),
        ], 200);
    }

    /**
     * API-09: Menghapus mata kuliah jika tidak memiliki tugas terkait.
     */
    public function destroy(Course $course): JsonResponse
    {
        Gate::authorize('delete', $course);

        if ($course->tasks()->exists()) {
            return response()->json([
                'message' => 'Mata kuliah tidak dapat dihapus karena masih memiliki tugas terkait. Hapus atau pindahkan tugas terlebih dahulu.',
                'errors' => [
                    'course' => ['Mata kuliah masih memiliki tugas terkait.'],
                ],
            ], 422);
        }

        DB::transaction(function () use ($course) {
            $course->delete();
        });

        return response()->json([
            'message' => 'Mata kuliah berhasil dihapus',
            'data' => null,
        ], 200);
    }
}
