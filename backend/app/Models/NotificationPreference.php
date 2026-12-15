<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationPreference extends Model
{
    protected $fillable = [
        'user_id',
        'in_app_enabled',
        'email_enabled',
        'schedule_reminders',
        'task_due_reminders',
        'daily_goal_reminders',
        'reminder_lead_minutes',
        'daily_reminder_time',
    ];

    protected function casts(): array
    {
        return [
            'in_app_enabled' => 'boolean',
            'email_enabled' => 'boolean',
            'schedule_reminders' => 'boolean',
            'task_due_reminders' => 'boolean',
            'daily_goal_reminders' => 'boolean',
            'reminder_lead_minutes' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
