<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudySessionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'subject_id' => $this->subject_id,
            'topic_id' => $this->topic_id,
            'schedule_id' => $this->schedule_id,
            'subject' => $this->whenLoaded('subject', fn () => $this->subject ? [
                'id' => $this->subject->id,
                'name' => $this->subject->name,
                'color' => $this->subject->color,
            ] : null),
            'topic' => $this->whenLoaded('topic', fn () => $this->topic ? [
                'id' => $this->topic->id,
                'title' => $this->topic->title,
            ] : null),
            'mode' => $this->mode,
            'status' => $this->status,
            'study_date' => $this->study_date?->format('Y-m-d'),
            'started_at' => $this->started_at?->toISOString(),
            'ended_at' => $this->ended_at?->toISOString(),
            'planned_seconds' => $this->planned_seconds !== null ? (int) $this->planned_seconds : null,
            'paused_seconds' => (int) $this->paused_seconds,
            'actual_seconds' => (int) $this->actual_seconds,
            'elapsed_seconds' => $this->computeLiveElapsedSeconds(),
            'server_now' => now('UTC')->toISOString(),
            'notes' => $this->notes,
            'pauses' => $this->whenLoaded('pauses', fn () => $this->pauses->map(fn ($p) => [
                'id' => $p->id,
                'paused_at' => $p->paused_at?->toISOString(),
                'resumed_at' => $p->resumed_at?->toISOString(),
                'duration_seconds' => (int) $p->duration_seconds,
            ])->values()),
        ];
    }
}
