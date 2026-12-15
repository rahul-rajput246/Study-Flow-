<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DailyGoal extends Model
{
    protected $fillable = [
        'user_id',
        'effective_from',
        'daily_minutes_target',
        'weekly_minutes_target',
        'daily_sessions_target',
        'daily_topics_target',
        'daily_tasks_target',
        'qualifying_day_minutes',
    ];

    protected function casts(): array
    {
        return [
            'effective_from' => 'date:Y-m-d',
            'daily_minutes_target' => 'integer',
            'weekly_minutes_target' => 'integer',
            'daily_sessions_target' => 'integer',
            'daily_topics_target' => 'integer',
            'daily_tasks_target' => 'integer',
            'qualifying_day_minutes' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
