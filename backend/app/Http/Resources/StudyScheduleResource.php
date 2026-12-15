<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudyScheduleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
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
            'scheduled_date' => $this->scheduled_date?->format('Y-m-d'),
            'start_at' => $this->start_at?->toISOString(),
            'end_at' => $this->end_at?->toISOString(),
            'planned_minutes' => (int) $this->planned_minutes,
            'priority' => $this->priority,
            'status' => $this->status,
            'reminder_minutes_before' => $this->reminder_minutes_before,
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
