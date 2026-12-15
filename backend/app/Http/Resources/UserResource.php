<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'email_verified_at' => $this->email_verified_at?->toISOString(),
            'avatar_url' => $this->avatar_path ? Storage::url($this->avatar_path) : null,
            'timezone' => $this->timezone ?: 'UTC',
            'theme' => $this->theme ?: 'light',
            'week_starts_on' => (int) ($this->week_starts_on ?? 1),
            'preferred_study_days' => $this->preferred_study_days ?? [1, 2, 3, 4, 5, 6],
            'qualifying_day_minutes' => (int) ($this->qualifying_day_minutes ?? 20),
            'pomodoro_focus_minutes' => (int) ($this->pomodoro_focus_minutes ?? 25),
            'pomodoro_short_break_minutes' => (int) ($this->pomodoro_short_break_minutes ?? 5),
            'pomodoro_long_break_minutes' => (int) ($this->pomodoro_long_break_minutes ?? 15),
            'pomodoro_cycles_before_long' => (int) ($this->pomodoro_cycles_before_long ?? 4),
            'active_study_session_id' => $this->active_study_session_id,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
