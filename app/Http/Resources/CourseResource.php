<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->name,
            'tasks_count' => $this->whenCounted('tasks'),
            'completed_tasks_count' => $this->when(
                isset($this->completed_tasks_count),
                fn () => (int) $this->completed_tasks_count
            ),
            'overdue_tasks_count' => $this->when(
                isset($this->overdue_tasks_count),
                fn () => (int) $this->overdue_tasks_count
            ),
            'created_at' => $this->created_at?->copy()->setTimezone('Asia/Jakarta')->toIso8601String(),
            'updated_at' => $this->updated_at?->copy()->setTimezone('Asia/Jakarta')->toIso8601String(),
        ];
    }
}
