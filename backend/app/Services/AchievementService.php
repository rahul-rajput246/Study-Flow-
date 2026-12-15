<?php

namespace App\Services;

use App\Models\Achievement;
use App\Models\Notification;
use App\Models\StudySession;
use App\Models\Task;
use App\Models\Topic;
use App\Models\User;
use App\Models\UserAchievement;

class AchievementService
{
    public function __construct(private ConsistencyService $consistency)
    {
    }

    public function getMetrics(User $user): array
    {
        $completedSessions = StudySession::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->count();

        $totalSeconds = (int) StudySession::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->sum('actual_seconds');

        $completedTopics = Topic::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->count();

        $completedTasks = Task::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->count();

        $streak = $this->consistency->getSummary($user, 30);

        return [
            'completed_sessions' => $completedSessions,
            'total_minutes' => (int) round($totalSeconds / 60),
            'completed_topics' => $completedTopics,
            'completed_tasks' => $completedTasks,
            'longest_streak' => $streak['longest_streak'],
            'active_days' => $streak['total_active_days'],
            'daily_goals_met' => $streak['daily_goals_met'],
        ];
    }

    /**
     * Evaluate and unlock any newly earned achievements idempotently.
     *
     * @return array<int, array<string, mixed>>
     */
    public function evaluate(User $user): array
    {
        $achievements = Achievement::query()->orderBy('threshold')->get();
        if ($achievements->isEmpty()) {
            return [];
        }

        $metrics = $this->getMetrics($user);
        $alreadyUnlocked = UserAchievement::query()
            ->where('user_id', $user->id)
            ->pluck('achievement_id')
            ->all();

        $newlyUnlocked = [];

        foreach ($achievements as $ach) {
            $value = (int) ($metrics[$ach->metric] ?? 0);
            if ($value >= $ach->threshold && !in_array($ach->id, $alreadyUnlocked, true)) {
                UserAchievement::query()->create([
                    'user_id' => $user->id,
                    'achievement_id' => $ach->id,
                    'unlocked_at' => now('UTC'),
                    'progress_value' => $value,
                ]);

                $prefs = $user->notificationPreference;
                if (!$prefs || $prefs->in_app_enabled) {
                    Notification::query()->create([
                        'user_id' => $user->id,
                        'type' => 'achievement',
                        'title' => 'Achievement Unlocked: '.$ach->title,
                        'body' => $ach->description,
                        'related_type' => 'achievement',
                        'related_id' => $ach->id,
                        'sent_via' => 'in_app',
                    ]);
                }

                $newlyUnlocked[] = [
                    'code' => $ach->code,
                    'title' => $ach->title,
                    'description' => $ach->description,
                ];
            }
        }

        return $newlyUnlocked;
    }

    public function listForUser(User $user): array
    {
        $metrics = $this->getMetrics($user);
        $unlocked = UserAchievement::query()
            ->where('user_id', $user->id)
            ->get()
            ->keyBy('achievement_id');

        return Achievement::query()
            ->orderBy('category')
            ->orderBy('threshold')
            ->get()
            ->map(function (Achievement $a) use ($metrics, $unlocked) {
                $ua = $unlocked->get($a->id);
                $val = (int) ($metrics[$a->metric] ?? 0);
                return [
                    'id' => $a->id,
                    'code' => $a->code,
                    'title' => $a->title,
                    'description' => $a->description,
                    'icon' => $a->icon,
                    'category' => $a->category,
                    'metric' => $a->metric,
                    'threshold' => $a->threshold,
                    'progress_value' => min($a->threshold, $val),
                    'progress_percent' => $a->threshold > 0 ? min(100, (int) round(($val / $a->threshold) * 100)) : 0,
                    'unlocked' => (bool) $ua,
                    'unlocked_at' => $ua?->unlocked_at?->toISOString(),
                ];
            })
            ->values()
            ->all();
    }
}
