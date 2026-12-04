<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\SendReminderRequest;
use App\Http\Resources\ReminderResource;
use App\Models\Reminder;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;

class ReminderController extends Controller
{
    public const COOLDOWN_HOURS = 6;

    public const DEADLINE_THRESHOLD_HOURS = 48;

    /**
     * Mengirim pengingat mendekati deadline (< 48 jam / H-2) ke anggota dengan cooldown 6 jam.
     */
    public function send(SendReminderRequest $request, Task $task): JsonResponse
    {
        Gate::authorize('remind', $task);

        $sender = $request->user();
        $recipientId = $request->integer('recipient_id');
        $channel = $request->string('channel')->toString();

        if ($recipientId === $sender->id) {
            return response()->json([
                'message' => 'Tidak dapat mengirim pengingat ke diri sendiri.',
                'errors' => ['recipient_id' => ['Pilih anggota lain sebagai penerima pengingat.']],
            ], 422);
        }

        $isParticipant = $task->user_id === $recipientId
            || $task->members()->where('user_id', $recipientId)->exists();

        if (! $isParticipant) {
            return response()->json([
                'message' => 'Penerima bukan anggota pada tugas ini.',
                'errors' => ['recipient_id' => ['Penerima tidak terdaftar dalam tugas ini.']],
            ], 422);
        }

        if ($task->status === 'selesai') {
            return response()->json([
                'message' => 'Tugas sudah selesai sehingga pengingat tidak diperlukan.',
                'errors' => ['task' => ['Tugas sudah berstatus selesai.']],
            ], 422);
        }

        // Cek apakah tenggat kurang dari 48 jam (H-2) atau sudah lewat
        $nowWib = Carbon::now('Asia/Jakarta');
        $deadlineWib = $task->deadline->copy()->setTimezone('Asia/Jakarta');
        $hoursRemaining = $nowWib->diffInHours($deadlineWib, false);

        if ($hoursRemaining > self::DEADLINE_THRESHOLD_HOURS) {
            return response()->json([
                'message' => 'Tombol Ingatkan hanya aktif jika tenggat waktu kurang dari 48 jam (H-2).',
                'errors' => ['deadline' => ['Tenggat masih lebih dari 48 jam lagi.']],
            ], 422);
        }

        // Cek apakah penerima masih punya sub-tugas yang belum 100% (jika tugas memiliki sub-tugas)
        $hasSubtasks = $task->subtasks()->exists();
        if ($hasSubtasks) {
            $hasIncompletePart = $task->subtasks()
                ->where('assignee_id', $recipientId)
                ->where('progress', '<', 100)
                ->exists();

            if (! $hasIncompletePart) {
                return response()->json([
                    'message' => 'Bagian anggota tersebut sudah 100% selesai.',
                    'errors' => ['recipient_id' => ['Seluruh sub-tugas anggota ini sudah mencapai 100%.']],
                ], 422);
            }
        }

        // Cooldown minimal 6 jam per pengiriman pengingat ke orang yang sama pada tugas yang sama
        $recentReminder = Reminder::query()
            ->where('task_id', $task->id)
            ->where('recipient_id', $recipientId)
            ->where('created_at', '>=', Carbon::now('Asia/Jakarta')->subHours(self::COOLDOWN_HOURS))
            ->latest('id')
            ->first();

        if ($recentReminder) {
            $nextAllowed = $recentReminder->created_at->copy()->addHours(self::COOLDOWN_HOURS)->setTimezone('Asia/Jakarta');

            return response()->json([
                'message' => 'Pengingat ke anggota ini masih dalam masa jeda (cooldown 6 jam). Coba lagi setelah ' . $nextAllowed->format('H:i') . ' WIB.',
            ], 429);
        }

        $recipient = User::query()->findOrFail($recipientId);
        $deadlineStr = $deadlineWib->format('d M Y, H:i') . ' WIB';
        $remainingText = $hoursRemaining < 0
            ? 'sudah melewati tenggat'
            : "tersisa {$hoursRemaining} jam lagi";

        $defaultMsg = "Halo {$recipient->name}, {$sender->name} mengingatkan untuk segera menyelesaikan bagianmu pada tugas \"{$task->title}\" (Tenggat: {$deadlineStr}, {$remainingText}).";
        $messageText = $request->filled('message')
            ? $request->string('message')->trim()->toString()
            : $defaultMsg;

        $reminder = Reminder::query()->create([
            'task_id' => $task->id,
            'sender_id' => $sender->id,
            'recipient_id' => $recipient->id,
            'channel' => $channel,
            'message' => $messageText,
        ]);

        if ($channel === 'email') {
            Mail::raw($messageText, function ($mail) use ($recipient, $task) {
                $mail->to($recipient->email, $recipient->name)
                    ->subject("[TunTask] Pengingat Tugas: {$task->title}");
            });
        }

        $waNumber = $recipient->normalizedWhatsappNumber();
        $whatsappUrl = $channel === 'whatsapp'
            ? ($waNumber
                ? 'https://wa.me/' . $waNumber . '?text=' . rawurlencode($messageText)
                : 'https://wa.me/?text=' . rawurlencode($messageText))
            : null;

        $reminder->load(['task', 'sender']);

        return response()->json([
            'message' => 'Pengingat berhasil dikirim',
            'data' => [
                'reminder' => new ReminderResource($reminder),
                'whatsapp_url' => $whatsappUrl,
            ],
        ], 201);
    }

    /**
     * Daftar notifikasi pengingat in-app milik pengguna yang sedang login.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $reminders = Reminder::query()
            ->where('recipient_id', $user->id)
            ->with(['task:id,title,deadline', 'sender:id,name'])
            ->orderByDesc('id')
            ->limit(25)
            ->get();

        $unreadCount = Reminder::query()
            ->where('recipient_id', $user->id)
            ->whereNull('read_at')
            ->count();

        return response()->json([
            'message' => $reminders->isEmpty() ? 'Belum ada pengingat masuk' : 'Daftar pengingat berhasil diambil',
            'data' => [
                'unread_count' => $unreadCount,
                'items' => ReminderResource::collection($reminders),
            ],
        ], 200);
    }

    /**
     * Menandai satu pengingat sebagai sudah dibaca.
     */
    public function markAsRead(Request $request, Reminder $reminder): JsonResponse
    {
        if ($reminder->recipient_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk mengubah notifikasi ini.',
            ], 403);
        }

        if ($reminder->read_at === null) {
            $reminder->update(['read_at' => Carbon::now('Asia/Jakarta')]);
        }

        return response()->json([
            'message' => 'Notifikasi ditandai sudah dibaca',
            'data' => new ReminderResource($reminder->load(['task:id,title,deadline', 'sender:id,name'])),
        ], 200);
    }

    /**
     * Menandai semua pengingat milik pengguna sebagai sudah dibaca.
     */
    public function markAllAsRead(Request $request): JsonResponse
    {
        Reminder::query()
            ->where('recipient_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => Carbon::now('Asia/Jakarta')]);

        return response()->json([
            'message' => 'Semua notifikasi ditandai sudah dibaca',
            'data' => null,
        ], 200);
    }
}
