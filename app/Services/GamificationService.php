<?php

namespace App\Services;

use App\Models\Task;
use App\Models\User;
use App\Models\XpLog;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class GamificationService
{
    public const DAILY_PROGRESS_XP_LIMIT = 3;

    public const PROGRESS_XP_AMOUNT = 5;

    public const ON_TIME_BONUS_XP = 15;

    public const PRIORITY_XP = [
        'rendah' => 20,
        'sedang' => 35,
        'tinggi' => 50,
    ];

    /**
     * Catat aksi produktif pembuatan tugas (memperbarui streak WIB).
     */
    public function recordTaskCreated(User $user, Task $task, int $activeTasksBefore): void
    {
        DB::transaction(function () use ($user, $task, $activeTasksBefore) {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);
            $this->touchStreak($lockedUser, $activeTasksBefore);

            XpLog::query()->create([
                'user_id' => $lockedUser->id,
                'task_id' => $task->id,
                'action_type' => 'task_created',
                'xp_amount' => 0,
                'logged_date' => $this->todayWib(),
            ]);
        });
    }

    /**
     * Catat pembaruan progres / penyelesaian tugas dengan aturan XP berbobot & anti-farming.
     *
     * @return array{xp_gained: int, streak: int, reason: string|null}
     */
    public function recordProgressOrCompletion(
        User $user,
        Task $task,
        int $oldProgress,
        int $newProgress,
        string $newStatus,
        int $activeTasksBefore
    ): array {
        return DB::transaction(function () use ($user, $task, $oldProgress, $newProgress, $newStatus, $activeTasksBefore) {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);
            $todayWib = $this->todayWib();
            $xpGained = 0;
            $reason = null;

            $isProductive = $newStatus === 'selesai' || $newProgress > $oldProgress;
            if (! $isProductive) {
                return [
                    'xp_gained' => 0,
                    'streak' => $this->computeEffectiveStreak($lockedUser),
                    'reason' => null,
                ];
            }

            $this->touchStreak($lockedUser, $activeTasksBefore);

            if ($newStatus === 'selesai') {
                $alreadyClaimed = XpLog::query()
                    ->where('user_id', $lockedUser->id)
                    ->where('task_id', $task->id)
                    ->where('action_type', 'task_completed')
                    ->exists();

                if (! $alreadyClaimed) {
                    $baseXp = self::PRIORITY_XP[$task->priority] ?? 20;
                    $nowWib = Carbon::now('Asia/Jakarta');
                    $deadlineWib = $task->deadline->copy()->setTimezone('Asia/Jakarta');
                    $bonusXp = $nowWib->lte($deadlineWib) ? self::ON_TIME_BONUS_XP : 0;

                    $xpGained = $baseXp + $bonusXp;
                    $lockedUser->xp += $xpGained;
                    $lockedUser->save();

                    XpLog::query()->create([
                        'user_id' => $lockedUser->id,
                        'task_id' => $task->id,
                        'action_type' => 'task_completed',
                        'xp_amount' => $xpGained,
                        'logged_date' => $todayWib,
                    ]);

                    $reason = $bonusXp > 0
                        ? "Tugas selesai tepat waktu (+{$baseXp} XP + {$bonusXp} XP bonus)"
                        : "Tugas selesai (+{$baseXp} XP)";
                } else {
                    $reason = 'XP penyelesaian untuk tugas ini sudah pernah diklaim.';
                }
            } elseif ($newProgress > $oldProgress) {
                $dailyCount = XpLog::query()
                    ->where('user_id', $lockedUser->id)
                    ->where('action_type', 'progress_update')
                    ->where('logged_date', $todayWib)
                    ->count();

                if ($dailyCount < self::DAILY_PROGRESS_XP_LIMIT) {
                    $xpGained = self::PROGRESS_XP_AMOUNT;
                    $lockedUser->xp += $xpGained;
                    $lockedUser->save();

                    XpLog::query()->create([
                        'user_id' => $lockedUser->id,
                        'task_id' => $task->id,
                        'action_type' => 'progress_update',
                        'xp_amount' => $xpGained,
                        'logged_date' => $todayWib,
                    ]);

                    $reason = "Progres meningkat (+{$xpGained} XP)";
                } else {
                    $reason = 'Batas harian XP pembaruan progres (3x/hari) telah tercapai.';
                }
            }

            return [
                'xp_gained' => $xpGained,
                'streak' => $lockedUser->current_streak,
                'reason' => $reason,
            ];
        });
    }

    /**
     * Ringkasan profil gamifikasi pengguna (XP, level, streak, Safe Day, log terbaru).
     */
    public function getSummary(User $user): array
    {
        $todayWib = $this->todayWib();
        $activeTasksCount = Task::query()
            ->accessibleBy($user->id)
            ->where('status', '!=', 'selesai')
            ->count();

        $effectiveStreak = $this->computeEffectiveStreak($user, $activeTasksCount);
        $lastDate = $user->last_productive_date?->format('Y-m-d');
        $yesterdayWib = Carbon::now('Asia/Jakarta')->subDay()->toDateString();

        $isSafeDay = $activeTasksCount === 0
            && $effectiveStreak > 0
            && $lastDate !== $todayWib;

        $dailyProgressXpUsed = XpLog::query()
            ->where('user_id', $user->id)
            ->where('action_type', 'progress_update')
            ->where('logged_date', $todayWib)
            ->count();

        $xp = (int) $user->xp;
        $level = (int) floor($xp / 100) + 1;
        $currentLevelFloor = ($level - 1) * 100;
        $nextLevelXp = $level * 100;

        $recentLogs = XpLog::query()
            ->where('user_id', $user->id)
            ->where('xp_amount', '>', 0)
            ->with('task:id,title')
            ->orderByDesc('id')
            ->limit(10)
            ->get()
            ->map(fn (XpLog $log) => [
                'id' => $log->id,
                'action_type' => $log->action_type,
                'xp_amount' => $log->xp_amount,
                'task_title' => $log->task?->title,
                'logged_date' => $log->logged_date?->format('Y-m-d'),
                'created_at' => $log->created_at?->copy()->setTimezone('Asia/Jakarta')->toIso8601String(),
            ]);

        return [
            'xp' => $xp,
            'level' => $level,
            'level_progress_xp' => $xp - $currentLevelFloor,
            'next_level_xp' => $nextLevelXp,
            'current_streak' => $effectiveStreak,
            'longest_streak' => (int) $user->longest_streak,
            'last_productive_date' => $lastDate,
            'is_productive_today' => $lastDate === $todayWib,
            'is_safe_day' => $isSafeDay,
            'active_tasks_count' => $activeTasksCount,
            'daily_progress_xp_used' => $dailyProgressXpUsed,
            'daily_progress_xp_limit' => self::DAILY_PROGRESS_XP_LIMIT,
            'recent_xp_logs' => $recentLogs,
        ];
    }

    public function computeEffectiveStreak(User $user, ?int $activeTasksCount = null): int
    {
        $lastDate = $user->last_productive_date?->format('Y-m-d');
        if (! $lastDate) {
            return 0;
        }

        $todayWib = $this->todayWib();
        $yesterdayWib = Carbon::now('Asia/Jakarta')->subDay()->toDateString();

        if ($lastDate === $todayWib || $lastDate === $yesterdayWib) {
            return (int) $user->current_streak;
        }

        $active = $activeTasksCount ?? Task::query()
            ->accessibleBy($user->id)
            ->where('status', '!=', 'selesai')
            ->count();

        // Safe Day: jika tidak ada tugas aktif yang tertunda, streak tidak hangus
        if ($active === 0) {
            return (int) $user->current_streak;
        }

        return 0;
    }

    private function touchStreak(User $user, int $activeTasksBefore): void
    {
        $todayWib = $this->todayWib();
        $yesterdayWib = Carbon::now('Asia/Jakarta')->subDay()->toDateString();
        $lastDate = $user->last_productive_date?->format('Y-m-d');

        if ($lastDate === $todayWib) {
            return;
        }

        if ($lastDate === $yesterdayWib) {
            $user->current_streak = ((int) $user->current_streak) + 1;
        } elseif ($lastDate !== null && $lastDate < $yesterdayWib && $activeTasksBefore === 0) {
            // Safe Day: streak sebelumnya bertahan dan bertambah +1 saat mulai produktif lagi
            $user->current_streak = ((int) $user->current_streak) + 1;
        } else {
            $user->current_streak = 1;
        }

        $user->longest_streak = max((int) $user->longest_streak, (int) $user->current_streak);
        $user->last_productive_date = $todayWib;
        $user->save();
    }

    private function todayWib(): string
    {
        return Carbon::now('Asia/Jakarta')->toDateString();
    }
}
