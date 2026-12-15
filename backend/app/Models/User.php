<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'avatar_path',
        'timezone',
        'theme',
        'week_starts_on',
        'preferred_study_days',
        'qualifying_day_minutes',
        'pomodoro_focus_minutes',
        'pomodoro_short_break_minutes',
        'pomodoro_long_break_minutes',
        'pomodoro_cycles_before_long',
        'active_study_session_id',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'preferred_study_days' => 'array',
            'week_starts_on' => 'integer',
            'qualifying_day_minutes' => 'integer',
            'pomodoro_focus_minutes' => 'integer',
            'pomodoro_short_break_minutes' => 'integer',
            'pomodoro_long_break_minutes' => 'integer',
            'pomodoro_cycles_before_long' => 'integer',
        ];
    }

    public function subjects(): HasMany
    {
        return $this->hasMany(Subject::class);
    }

    public function topics(): HasMany
    {
        return $this->hasMany(Topic::class);
    }

    public function studySchedules(): HasMany
    {
        return $this->hasMany(StudySchedule::class);
    }

    public function studySessions(): HasMany
    {
        return $this->hasMany(StudySession::class);
    }

    public function activeStudySession(): BelongsTo
    {
        return $this->belongsTo(StudySession::class, 'active_study_session_id');
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function dailyGoals(): HasMany
    {
        return $this->hasMany(DailyGoal::class);
    }

    public function notes(): HasMany
    {
        return $this->hasMany(Note::class);
    }

    public function tags(): HasMany
    {
        return $this->hasMany(Tag::class);
    }

    public function notificationsList(): HasMany
    {
        return $this->hasMany(Notification::class);
    }

    public function notificationPreference(): HasOne
    {
        return $this->hasOne(NotificationPreference::class);
    }

    public function userAchievements(): HasMany
    {
        return $this->hasMany(UserAchievement::class);
    }

    public function localNow(): \Carbon\CarbonImmutable
    {
        $tz = $this->timezone ?: 'UTC';
        try {
            return \Carbon\CarbonImmutable::now($tz);
        } catch (\Throwable) {
            return \Carbon\CarbonImmutable::now('UTC');
        }
    }
}
