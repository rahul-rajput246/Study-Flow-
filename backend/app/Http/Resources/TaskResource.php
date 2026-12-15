<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $today = $user ? $user->localNow()->toDateString() : now('UTC')->toDateString();
        $dueStr = $this->due_date?->format('Y-m-d');

        return [
            'id' => $this->id,
            'subject_id' => $this->subject_id,
            'topic_id' => $this->topic_id,
            'subject' => $this->whenLoaded('subject', fn () => $this->subject ? [
                'id' => $this->subject->id,
                'name' => $this->subject->name,
                'color' => $this->subject->color,
            ] : null),
            'topic' => $this->whenLoaded('topic', fn () => $this->topic ? [
                'id' => $this->topic->id,
                'title' => $this->topic->title,
            ] : null),
            'title' => $this->title,
            'description' => $this->description,
            'due_at' => $this->due_at?->toISOString(),
            'due_date' => $dueStr,
            'priority' => $this->priority,
            'status' => $this->status,
            'is_overdue' => $this->status === 'pending' && $dueStr !== null && $dueStr < $today,
            'completed_at' => $this->completed_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
