<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudySession extends Model
{
    protected $fillable = [
        'user_id',
        'subject_id',
        'topic_id',
        'schedule_id',
        'mode',
        'status',
        'study_date',
        'started_at',
        'ended_at',
        'planned_seconds',
        'paused_seconds',
        'actual_seconds',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'study_date' => 'date:Y-m-d',
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
            'planned_seconds' => 'integer',
            'paused_seconds' => 'integer',
            'actual_seconds' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function topic(): BelongsTo
    {
        return $this->belongsTo(Topic::class);
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(StudySchedule::class, 'schedule_id');
    }

    public function pauses(): HasMany
    {
        return $this->hasMany(StudySessionPause::class, 'session_id');
    }

    public function notesList(): HasMany
    {
        return $this->hasMany(Note::class, 'study_session_id');
    }

    public function computeLiveElapsedSeconds(): int
    {
        if (in_array($this->status, ['completed', 'abandoned'], true)) {
            return (int) $this->actual_seconds;
        }

        $now = now('UTC');
        $gross = max(0, (int) $this->started_at->diffInSeconds($now, false));
        $paused = (int) $this->paused_seconds;

        if ($this->status === 'paused') {
            $openPause = $this->relationLoaded('pauses')
                ? $this->pauses->firstWhere('resumed_at', null)
                : $this->pauses()->whereNull('resumed_at')->latest('id')->first();
            if ($openPause) {
                $paused += max(0, (int) $openPause->paused_at->diffInSeconds($now, false));
            }
        }

        return max(0, $gross - $paused);
    }
}
