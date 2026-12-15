<?php

namespace App\Services;

use App\Models\DailyGoal;
use App\Models\StudySession;
use App\Models\User;
use Carbon\CarbonImmutable;

class ConsistencyService
{
    public function getSummary(User $user, int $heatmapDays = 91): array
    {
        $nowLocal = $user->localNow();
        $today = $nowLocal->toDateString();

        $sessions = StudySession::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->get(['study_date', 'actual_seconds']);

        $minutesByDate = [];
        foreach ($sessions as $s) {
            $d = $s->study_date->format('Y-m-d');
            $minutesByDate[$d] = ($minutesByDate[$d] ?? 0) + ($s->actual_seconds / 60);
        }

        $goals = DailyGoal::query()
            ->where('user_id', $user->id)
            ->orderBy('effective_from')
            ->get();

        $thresholdFor = function (string $date) use ($goals, $user): int {
            $g = $goals->filter(fn ($row) => $row->effective_from->format('Y-m-d') <= $date)->last();
            return $g ? $g->qualifying_day_minutes : ($user->qualifying_day_minutes ?: 20);
        };

        $targetFor = function (string $date) use ($goals): int {
            $g = $goals->filter(fn ($row) => $row->effective_from->format('Y-m-d') <= $date)->last();
            return $g ? $g->daily_minutes_target : 120;
        };

        $qualifiedDates = [];
        $dailyGoalsMet = 0;
        foreach ($minutesByDate as $d => $mins) {
            $rounded = (int) round($mins);
            if ($rounded >= $thresholdFor($d)) {
                $qualifiedDates[$d] = true;
            }
            if ($rounded >= $targetFor($d)) {
                $dailyGoalsMet++;
            }
        }

        $totalActiveDays = count($qualifiedDates);

        // Current streak (count today if qualified; otherwise allow starting from yesterday so streak doesn't falsely reset mid-day)
        $currentStreak = 0;
        $cursor = isset($qualifiedDates[$today]) ? $nowLocal : $nowLocal->subDay();
        while (isset($qualifiedDates[$cursor->toDateString()])) {
            $currentStreak++;
            $cursor = $cursor->subDay();
        }

        // Longest streak across all qualified dates
        $longestStreak = 0;
        $sortedDates = array_keys($qualifiedDates);
        sort($sortedDates);
        $run = 0;
        $prevDate = null;
        foreach ($sortedDates as $ds) {
            $cur = CarbonImmutable::parse($ds);
            if ($prevDate && $prevDate->addDay()->toDateString() === $ds) {
                $run++;
            } else {
                $run = 1;
            }
            $prevDate = $cur;
            if ($run > $longestStreak) {
                $longestStreak = $run;
            }
        }

        $activeIn = function (int $days) use ($nowLocal, $qualifiedDates): int {
            $count = 0;
            for ($i = 0; $i < $days; $i++) {
                if (isset($qualifiedDates[$nowLocal->subDays($i)->toDateString()])) {
                    $count++;
                }
            }
            return $count;
        };

        $weekActive = $activeIn(7);
        $prevWeekActive = 0;
        for ($i = 7; $i < 14; $i++) {
            if (isset($qualifiedDates[$nowLocal->subDays($i)->toDateString()])) {
                $prevWeekActive++;
            }
        }
        $monthActive = $activeIn(30);

        $weeklyPct = (int) round(($weekActive / 7) * 100);
        $monthlyPct = (int) round(($monthActive / 30) * 100);
        $missedLast30 = 30 - $monthActive;

        // Weighted consistency score (steady habits rewarded without encouraging burnout)
        $consistencyScore = (int) min(100, round($weeklyPct * 0.55 + $monthlyPct * 0.45));

        $heatmap = [];
        for ($i = $heatmapDays - 1; $i >= 0; $i--) {
            $d = $nowLocal->subDays($i)->toDateString();
            $mins = (int) round($minutesByDate[$d] ?? 0);
            $thr = $thresholdFor($d);
            $level = $mins === 0 ? 0 : ($mins < $thr ? 1 : ($mins < 60 ? 2 : ($mins < 120 ? 3 : 4)));
            $heatmap[] = [
                'date' => $d,
                'minutes' => $mins,
                'qualified' => $mins >= $thr,
                'level' => $level,
            ];
        }

        return [
            'current_streak' => $currentStreak,
            'longest_streak' => $longestStreak,
            'total_active_days' => $totalActiveDays,
            'daily_goals_met' => $dailyGoalsMet,
            'weekly_active_days' => $weekActive,
            'weekly_consistency_percent' => $weeklyPct,
            'previous_week_active_days' => $prevWeekActive,
            'weekly_improvement_days' => $weekActive - $prevWeekActive,
            'monthly_active_days' => $monthActive,
            'monthly_consistency_percent' => $monthlyPct,
            'missed_days_last_30' => $missedLast30,
            'qualifying_day_minutes' => $user->qualifying_day_minutes ?: 20,
            'consistency_score' => $consistencyScore,
            'habit_comparison' => [
                'consistent_example' => ['days_per_week' => 6, 'minutes_per_day' => 45, 'weekly_total_minutes' => 270],
                'inconsistent_example' => ['days_per_week' => 2, 'minutes_per_day' => 135, 'weekly_total_minutes' => 270],
                'your_last_7_days_minutes' => (int) round(array_sum(array_map(
                    fn ($i) => $minutesByDate[$nowLocal->subDays($i)->toDateString()] ?? 0,
                    range(0, 6)
                ))),
            ],
            'heatmap' => $heatmap,
        ];
    }
}
