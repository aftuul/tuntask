<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReminderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'task_id' => $this->task_id,
            'task_title' => $this->whenLoaded('task', fn () => $this->task?->title),
            'task_deadline' => $this->whenLoaded('task', fn () => $this->task?->deadline?->copy()->setTimezone('Asia/Jakarta')->toIso8601String()),
            'sender_id' => $this->sender_id,
            'sender_name' => $this->whenLoaded('sender', fn () => $this->sender?->name),
            'recipient_id' => $this->recipient_id,
            'channel' => $this->channel,
            'message' => $this->message,
            'is_read' => $this->read_at !== null,
            'read_at' => $this->read_at?->copy()->setTimezone('Asia/Jakarta')->toIso8601String(),
            'created_at' => $this->created_at?->copy()->setTimezone('Asia/Jakarta')->toIso8601String(),
        ];
    }
}
