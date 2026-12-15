<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SubjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $topicsCount = (int) ($this->topics_count ?? 0);
        $completedTopics = (int) ($this->completed_topics_count ?? 0);
        $totalSeconds = (int) ($this->total_study_seconds ?? 0);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'color' => $this->color,
            'icon' => $this->icon ?: 'bi-book',
            'status' => $this->status ?: 'active',
            'topics_count' => $topicsCount,
            'completed_topics_count' => $completedTopics,
            'progress_percent' => $topicsCount > 0 ? (int) round(($completedTopics / $topicsCount) * 100) : 0,
            'total_study_minutes' => (int) round($totalSeconds / 60),
            'deleted_at' => $this->deleted_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
