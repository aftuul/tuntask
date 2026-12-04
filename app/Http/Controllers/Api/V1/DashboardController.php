<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\TaskResource;
use App\Models\Course;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    /**
     * API-23: Menampilkan ringkasan dashboard dan maksimal 5 tugas belum selesai dengan tenggat terdekat.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $nowWib = Carbon::now('Asia/Jakarta');

        $baseQuery = Task::query()->accessibleBy($userId);

        $total = (clone $baseQuery)->count();
        $belumDimulai = (clone $baseQuery)->where('status', 'belum_dimulai')->count();
        $sedangDikerjakan = (clone $baseQuery)->where('status', 'sedang_dikerjakan')->count();
        $selesai = (clone $baseQuery)->where('status', 'selesai')->count();
        $terlambat = (clone $baseQuery)
            ->where('status', '!=', 'selesai')
            ->where('deadline', '<', $nowWib)
            ->count();

        $nearestTasks = Task::query()
            ->accessibleBy($userId)
            ->with('course')
            ->where('status', '!=', 'selesai')
            ->orderBy('deadline', 'asc')
            ->orderBy('id', 'asc')
            ->limit(5)
            ->get();

        return response()->json([
            'message' => 'Ringkasan dashboard berhasil diambil',
            'data' => [
                'total' => $total,
                'belum_dimulai' => $belumDimulai,
                'sedang_dikerjakan' => $sedangDikerjakan,
                'selesai' => $selesai,
                'terlambat' => $terlambat,
                'nearest_tasks' => TaskResource::collection($nearestTasks),
            ],
        ], 200);
    }

    /**
     * API-24: Menghitung statistik penyelesaian tugas milik pengguna login.
     */
    public function statistics(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $nowWib = Carbon::now('Asia/Jakarta');

        $tasks = Task::query()
            ->accessibleBy($userId)
            ->with('course')
            ->get();

        $total = $tasks->count();
        $belumDimulai = $tasks->where('status', 'belum_dimulai')->count();
        $sedangDikerjakan = $tasks->where('status', 'sedang_dikerjakan')->count();
        $selesai = $tasks->where('status', 'selesai')->count();
        $terlambat = $tasks->filter(fn (Task $task) => $task->is_overdue)->count();

        // Persentase penyelesaian = proporsi tugas selesai / total (BUKAN rata-rata progres)
        $completionPercentage = $total > 0 ? round(($selesai / $total) * 100, 1) : 0.0;

        $byPriority = [
            'tinggi' => $tasks->where('priority', 'tinggi')->count(),
            'sedang' => $tasks->where('priority', 'sedang')->count(),
            'rendah' => $tasks->where('priority', 'rendah')->count(),
        ];

        $courses = Course::query()
            ->where('user_id', $userId)
            ->orderBy('name', 'asc')
            ->get();

        $byCourse = $courses->map(function (Course $course) use ($tasks) {
            $courseTasks = $tasks->where('course_id', $course->id);
            $cTotal = $courseTasks->count();
            $cDone = $courseTasks->where('status', 'selesai')->count();
            $cOverdue = $courseTasks->filter(fn (Task $task) => $task->is_overdue)->count();

            return [
                'id' => $course->id,
                'name' => $course->name,
                'total' => $cTotal,
                'selesai' => $cDone,
                'terlambat' => $cOverdue,
                'completion_percentage' => $cTotal > 0 ? round(($cDone / $cTotal) * 100, 1) : 0.0,
            ];
        })->values();

        // Radar kepadatan tenggat 7 hari ke depan (WIB)
        $startOfToday = $nowWib->copy()->startOfDay();
        $dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        $weeklyDeadlines = [];

        for ($i = 0; $i < 7; $i++) {
            $dayStart = $startOfToday->copy()->addDays($i);
            $dayEnd = $dayStart->copy()->endOfDay();

            $dayTasks = $tasks->filter(function (Task $task) use ($dayStart, $dayEnd) {
                if ($task->status === 'selesai' || $task->deadline === null) {
                    return false;
                }
                $d = $task->deadline->copy()->setTimezone('Asia/Jakarta');

                return $d->betweenIncluded($dayStart, $dayEnd);
            });

            $weeklyDeadlines[] = [
                'date' => $dayStart->format('Y-m-d'),
                'label' => $i === 0 ? 'Hari Ini' : $dayNames[$dayStart->dayOfWeek],
                'date_label' => $dayStart->format('d/m'),
                'count' => $dayTasks->count(),
                'titles' => $dayTasks->pluck('title')->values()->all(),
            ];
        }

        return response()->json([
            'message' => 'Statistik penyelesaian tugas berhasil diambil',
            'data' => [
                'total' => $total,
                'belum_dimulai' => $belumDimulai,
                'sedang_dikerjakan' => $sedangDikerjakan,
                'selesai' => $selesai,
                'terlambat' => $terlambat,
                'completion_percentage' => $completionPercentage,
                'by_priority' => $byPriority,
                'by_course' => $byCourse,
                'weekly_deadlines' => $weeklyDeadlines,
            ],
        ], 200);
    }
}
