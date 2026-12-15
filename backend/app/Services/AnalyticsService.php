<?php

namespace App\Services;

use App\Models\StudySchedule;
use App\Models\StudySession;
use App\Models\Subject;
use App\Models\Task;
use App\Models\Topic;
use App\Models\User;
use Carbon\CarbonImmutable;

class AnalyticsService
{
    public function __construct(
        private GoalService $goals,
        private ConsistencyService $consistency
    ) {
    }

    public function getOverview(User $user, int $days = 30): array
    {
        $nowLocal = $user->localNow();
        $today = $nowLocal->toDateString();
        $rangeStart = $nowLocal->subDays($days - 1)->toDateString();
        $yearStart = $nowLocal->startOfYear()->toDateString();
        $tz = $user->timezone ?: 'UTC';

        $allSessions = StudySession::query()
            ->with('subject:id,name,color')
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->get();

        $todaySec = 0;
        $weekSec = 0;
        $monthSec = 0;
        $yearSec = 0;
        $totalSec = 0;

        $weekStart = $nowLocal->startOfWeek($user->week_starts_on === 0 ? CarbonImmutable::SUNDAY : CarbonImmutable::MONDAY)->toDateString();
        $monthStart = $nowLocal->startOfMonth()->toDateString();

        $byDate = [];
        $bySubject = [];
        $byWeekday = [
            'Mon' => 0, 'Tue' => 0, 'Wed' => 0, 'Thu' => 0, 'Fri' => 0, 'Sat' => 0, 'Sun' => 0,
        ];
        $byHour = array_fill(0, 24, 0);

        foreach ($allSessions as $s) {
            $d = $s->study_date->format('Y-m-d');
            $sec = (int) $s->actual_seconds;
            $totalSec += $sec;

            if ($d === $today) {
                $todaySec += $sec;
            }
            if ($d >= $weekStart) {
                $weekSec += $sec;
            }
            if ($d >= $monthStart) {
                $monthSec += $sec;
            }
            if ($d >= $yearStart) {
                $yearSec += $sec;
            }

            if ($d >= $rangeStart && $d <= $today) {
                $byDate[$d] = ($byDate[$d] ?? 0) + $sec;
                $wd = CarbonImmutable::parse($d)->format('D');
                if (isset($byWeekday[$wd])) {
                    $byWeekday[$wd] += $sec;
                }
                $localHour = (int) $s->started_at->copy()->setTimezone($tz)->format('G');
                $byHour[$localHour] += $sec;
            }

            $subKey = $s->subject_id ?: 0;
            if (!isset($bySubject[$subKey])) {
                $bySubject[$subKey] = [
                    'subject_id' => $s->subject_id,
                    'name' => $s->subject?->name ?? 'Unassigned',
                    'color' => $s->subject?->color ?? '#64748b',
                    'seconds' => 0,
                    'sessions_count' => 0,
                ];
            }
            $bySubject[$subKey]['seconds'] += $sec;
            $bySubject[$subKey]['sessions_count']++;
        }

        // Daily trend series
        $dailyTrend = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $d = $nowLocal->subDays($i)->toDateString();
            $mins = (int) round(($byDate[$d] ?? 0) / 60);
            $dailyTrend[] = ['date' => $d, 'minutes' => $mins];
        }

        // Weekly series (last 8 weeks)
        $weeklySeries = [];
        for ($w = 7; $w >= 0; $w--) {
            $ws = $nowLocal->subWeeks($w)->startOfWeek(CarbonImmutable::MONDAY);
            $we = $ws->endOfWeek(CarbonImmutable::MONDAY);
            $sec = $allSessions
                ->filter(fn ($s) => $s->study_date->format('Y-m-d') >= $ws->toDateString() && $s->study_date->format('Y-m-d') <= $we->toDateString())
                ->sum('actual_seconds');
            $weeklySeries[] = [
                'label' => $ws->format('M j'),
                'hours' => round($sec / 3600, 2),
                'minutes' => (int) round($sec / 60),
            ];
        }

        // Planned vs actual (last 14 days)
        $pvStart = $nowLocal->subDays(13)->toDateString();
        $schedules = StudySchedule::query()
            ->where('user_id', $user->id)
            ->whereBetween('scheduled_date', [$pvStart, $today])
            ->where('status', '!=', 'cancelled')
            ->get(['scheduled_date', 'planned_minutes'])
            ->groupBy(fn ($r) => $r->scheduled_date->format('Y-m-d'));

        $plannedVsActual = [];
        for ($i = 13; $i >= 0; $i--) {
            $d = $nowLocal->subDays($i)->toDateString();
            $planned = (int) ($schedules->get($d)?->sum('planned_minutes') ?? 0);
            $actual = (int) round(($byDate[$d] ?? 0) / 60);
            $plannedVsActual[] = [
                'date' => $d,
                'planned_minutes' => $planned,
                'actual_minutes' => $actual,
            ];
        }

        $subjectsDist = array_values(array_map(function ($row) use ($totalSec) {
            $row['minutes'] = (int) round($row['seconds'] / 60);
            $row['hours'] = round($row['seconds'] / 3600, 2);
            $row['percent'] = $totalSec > 0 ? round(($row['seconds'] / $totalSec) * 100, 1) : 0;
            unset($row['seconds']);
            return $row;
        }, $bySubject));
        usort($subjectsDist, fn ($a, $b) => $b['minutes'] <=> $a['minutes']);

        $topicStats = Topic::query()->where('user_id', $user->id)->get(['status']);
        $totalTopics = $topicStats->count();
        $completedTopics = $topicStats->where('status', 'completed')->count();
        $inProgressTopics = $topicStats->where('status', 'in_progress')->count();

        $taskStats = Task::query()->where('user_id', $user->id)->get(['status', 'due_date']);
        $totalTasks = $taskStats->count();
        $completedTasks = $taskStats->where('status', 'completed')->count();
        $pendingTasks = $taskStats->where('status', 'pending')->count();
        $overdueTasks = $taskStats->where('status', 'pending')->filter(fn ($t) => $t->due_date && $t->due_date->format('Y-m-d') < $today)->count();

        $bestDay = null;
        $maxDaySec = 0;
        foreach ($byWeekday as $dayName => $sec) {
            if ($sec > $maxDaySec) {
                $maxDaySec = $sec;
                $bestDay = $dayName;
            }
        }

        $bestHour = null;
        $maxHourSec = 0;
        foreach ($byHour as $hr => $sec) {
            if ($sec > $maxHourSec) {
                $maxHourSec = $sec;
                $bestHour = sprintf('%02d:00', $hr);
            }
        }

        $rangeTotalMinutes = (int) round(array_sum($byDate) / 60);
        $consistency = $this->consistency->getSummary($user, 91);
        $goalHistory = $this->goals->getHistory($user, min(30, $days));
        $goalsMetCount = collect($goalHistory['daily'])->where('achieved', true)->count();

        return [
            'totals' => [
                'today_minutes' => (int) round($todaySec / 60),
                'week_hours' => round($weekSec / 3600, 2),
                'month_hours' => round($monthSec / 3600, 2),
                'year_hours' => round($yearSec / 3600, 2),
                'total_hours' => round($totalSec / 3600, 2),
                'total_sessions' => $allSessions->count(),
                'daily_average_minutes' => $days > 0 ? (int) round($rangeTotalMinutes / $days) : 0,
                'weekly_average_hours' => $days > 0 ? round(($rangeTotalMinutes / 60) / max(1, $days / 7), 2) : 0,
                'goal_completion_percent' => count($goalHistory['daily']) > 0 ? (int) round(($goalsMetCount / count($goalHistory['daily'])) * 100) : 0,
            ],
            'topics' => [
                'total' => $totalTopics,
                'completed' => $completedTopics,
                'in_progress' => $inProgressTopics,
                'not_started' => max(0, $totalTopics - $completedTopics - $inProgressTopics),
                'completion_percent' => $totalTopics > 0 ? (int) round(($completedTopics / $totalTopics) * 100) : 0,
            ],
            'tasks' => [
                'total' => $totalTasks,
                'completed' => $completedTasks,
                'pending' => $pendingTasks,
                'overdue' => $overdueTasks,
                'completion_percent' => $totalTasks > 0 ? (int) round(($completedTasks / $totalTasks) * 100) : 0,
            ],
            'active_subjects' => Subject::query()->where('user_id', $user->id)->where('status', 'active')->count(),
            'best_study_day' => $bestDay,
            'most_productive_hour' => $bestHour,
            'daily_trend' => $dailyTrend,
            'weekly_series' => $weeklySeries,
            'subject_distribution' => $subjectsDist,
            'planned_vs_actual' => $plannedVsActual,
            'by_weekday' => array_map(fn ($k, $v) => ['day' => $k, 'minutes' => (int) round($v / 60)], array_keys($byWeekday), $byWeekday),
            'by_hour' => array_map(fn ($h, $v) => ['hour' => sprintf('%02d:00', $h), 'minutes' => (int) round($v / 60)], array_keys($byHour), $byHour),
            'consistency' => $consistency,
        ];
    }
}
