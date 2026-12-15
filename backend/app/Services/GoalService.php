<?php

namespace App\Services;

use App\Models\DailyGoal;
use App\Models\StudySession;
use App\Models\Task;
use App\Models\Topic;
use App\Models\User;
use Carbon\CarbonImmutable;

class GoalService
{
    public function defaults(User $user): array
    {
        return [
            'daily_minutes_target' => 120,
            'weekly_minutes_target' => 840,
            'daily_sessions_target' => 2,
            'daily_topics_target' => 1,
            'daily_tasks_target' => 3,
            'qualifying_day_minutes' => $user->qualifying_day_minutes ?: 20,
        ];
    }

    public function getGoalForDate(User $user, string $localDate): array
    {
        $row = DailyGoal::query()
            ->where('user_id', $user->id)
            ->whereDate('effective_from', '<=', $localDate)
            ->orderByDesc('effective_from')
            ->first();

        if ($row) {
            return [
                'id' => $row->id,
                'effective_from' => $row->effective_from->format('Y-m-d'),
                'daily_minutes_target' => $row->daily_minutes_target,
                'weekly_minutes_target' => $row->weekly_minutes_target,
                'daily_sessions_target' => $row->daily_sessions_target,
                'daily_topics_target' => $row->daily_topics_target,
                'daily_tasks_target' => $row->daily_tasks_target,
                'qualifying_day_minutes' => $row->qualifying_day_minutes,
            ];
        }

        return array_merge(['id' => null, 'effective_from' => $localDate], $this->defaults($user));
    }

    public function upsertTodayGoal(User $user, array $data): DailyGoal
    {
        $today = $user->localNow()->toDateString();

        $goal = DailyGoal::query()->updateOrCreate(
            ['user_id' => $user->id, 'effective_from' => $today],
            [
                'daily_minutes_target' => (int) $data['daily_minutes_target'],
                'weekly_minutes_target' => (int) $data['weekly_minutes_target'],
                'daily_sessions_target' => (int) $data['daily_sessions_target'],
                'daily_topics_target' => (int) $data['daily_topics_target'],
                'daily_tasks_target' => (int) $data['daily_tasks_target'],
                'qualifying_day_minutes' => (int) ($data['qualifying_day_minutes'] ?? $user->qualifying_day_minutes),
            ]
        );

        if (isset($data['qualifying_day_minutes'])) {
            $user->forceFill(['qualifying_day_minutes' => (int) $data['qualifying_day_minutes']])->save();
        }

        return $goal;
    }

    public function getProgressSnapshot(User $user): array
    {
        $nowLocal = $user->localNow();
        $today = $nowLocal->toDateString();
        $weekStart = $nowLocal->startOfWeek($user->week_starts_on === 0 ? CarbonImmutable::SUNDAY : CarbonImmutable::MONDAY)->toDateString();
        $weekEnd = $nowLocal->endOfWeek($user->week_starts_on === 0 ? CarbonImmutable::SUNDAY : CarbonImmutable::MONDAY)->toDateString();

        $goal = $this->getGoalForDate($user, $today);

        $todaySessions = StudySession::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereDate('study_date', $today)
            ->get(['actual_seconds']);

        $todaySeconds = (int) $todaySessions->sum('actual_seconds');
        $todayMinutes = (int) round($todaySeconds / 60);
        $todaySessionCount = $todaySessions->count();

        $weekSeconds = (int) StudySession::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereBetween('study_date', [$weekStart, $weekEnd])
            ->sum('actual_seconds');
        $weekMinutes = (int) round($weekSeconds / 60);

        $dayStartUtc = $nowLocal->startOfDay()->setTimezone('UTC');
        $dayEndUtc = $nowLocal->endOfDay()->setTimezone('UTC');

        $topicsCompletedToday = Topic::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereBetween('completed_at', [$dayStartUtc, $dayEndUtc])
            ->count();

        $tasksCompletedToday = Task::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereBetween('completed_at', [$dayStartUtc, $dayEndUtc])
            ->count();

        $pct = fn (int $done, int $target): int => $target > 0 ? min(100, (int) round(($done / $target) * 100)) : 0;

        return [
            'date' => $today,
            'week_range' => ['start' => $weekStart, 'end' => $weekEnd],
            'goal' => $goal,
            'progress' => [
                'daily_minutes_done' => $todayMinutes,
                'daily_minutes_percent' => $pct($todayMinutes, $goal['daily_minutes_target']),
                'weekly_minutes_done' => $weekMinutes,
                'weekly_minutes_percent' => $pct($weekMinutes, $goal['weekly_minutes_target']),
                'sessions_done' => $todaySessionCount,
                'sessions_percent' => $pct($todaySessionCount, $goal['daily_sessions_target']),
                'topics_done' => $topicsCompletedToday,
                'topics_percent' => $pct($topicsCompletedToday, $goal['daily_topics_target']),
                'tasks_done' => $tasksCompletedToday,
                'tasks_percent' => $pct($tasksCompletedToday, $goal['daily_tasks_target']),
                'goal_achieved' => $todayMinutes >= $goal['daily_minutes_target'],
            ],
        ];
    }

    public function getHistory(User $user, int $days = 30): array
    {
        $nowLocal = $user->localNow();
        $start = $nowLocal->subDays($days - 1)->toDateString();
        $end = $nowLocal->toDateString();

        $goals = DailyGoal::query()
            ->where('user_id', $user->id)
            ->orderBy('effective_from')
            ->get();

        $sessionsByDate = StudySession::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereBetween('study_date', [$start, $end])
            ->get(['study_date', 'actual_seconds'])
            ->groupBy(fn ($s) => $s->study_date->format('Y-m-d'));

        $defaults = $this->defaults($user);
        $history = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $d = $nowLocal->subDays($i)->toDateString();
            $matched = $goals->filter(fn ($g) => $g->effective_from->format('Y-m-d') <= $d)->last();
            $target = $matched ? $matched->daily_minutes_target : $defaults['daily_minutes_target'];
            $qualify = $matched ? $matched->qualifying_day_minutes : $defaults['qualifying_day_minutes'];
            $mins = (int) round(($sessionsByDate->get($d)?->sum('actual_seconds') ?? 0) / 60);
            $history[] = [
                'date' => $d,
                'minutes_done' => $mins,
                'minutes_target' => $target,
                'qualifying_minutes' => $qualify,
                'achieved' => $mins >= $target,
                'qualified' => $mins >= $qualify,
            ];
        }

        return [
            'versions' => $goals->sortByDesc('effective_from')->values()->map(fn ($g) => [
                'id' => $g->id,
                'effective_from' => $g->effective_from->format('Y-m-d'),
                'daily_minutes_target' => $g->daily_minutes_target,
                'weekly_minutes_target' => $g->weekly_minutes_target,
                'daily_sessions_target' => $g->daily_sessions_target,
                'daily_topics_target' => $g->daily_topics_target,
                'daily_tasks_target' => $g->daily_tasks_target,
                'qualifying_day_minutes' => $g->qualifying_day_minutes,
            ]),
            'daily' => $history,
        ];
    }
}
