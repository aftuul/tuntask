<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $authUserId = $request->user()?->id;

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'course_id' => $this->course_id,
            'course' => $this->whenLoaded('course', function () {
                return [
                    'id' => $this->course->id,
                    'name' => $this->course->name,
                ];
            }),
            'title' => $this->title,
            'description' => $this->description,
            'deadline' => $this->deadline?->copy()->setTimezone('Asia/Jakarta')->toIso8601String(),
            'priority' => $this->priority,
            'status' => $this->status,
            'progress' => (int) $this->progress,
            'is_overdue' => $this->is_overdue,
            'invite_code' => $this->when($this->user_id === $authUserId, $this->invite_code),
            'my_role' => $this->user_id === $authUserId ? 'owner' : 'member',
            'members_count' => $this->whenCounted('members'),
            'subtasks_count' => $this->whenCounted('subtasks'),
            'members' => TaskMemberResource::collection($this->whenLoaded('members')),
            'subtasks' => SubtaskResource::collection($this->whenLoaded('subtasks')),
            'created_at' => $this->created_at?->copy()->setTimezone('Asia/Jakarta')->toIso8601String(),
            'updated_at' => $this->updated_at?->copy()->setTimezone('Asia/Jakarta')->toIso8601String(),
        ];
    }
}
