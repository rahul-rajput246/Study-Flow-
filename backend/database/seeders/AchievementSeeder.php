<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AchievementSeeder extends Seeder
{
    public function run(): void
    {
        $now = now('UTC');

        $items = [
            [
                'code' => 'first_session',
                'title' => 'First Focus',
                'description' => 'Complete your first recorded study session.',
                'icon' => 'bi-play-circle-fill',
                'category' => 'milestone',
                'metric' => 'completed_sessions',
                'threshold' => 1,
            ],
            [
                'code' => 'sixty_minute_focus',
                'title' => 'Deep Focus Hour',
                'description' => 'Accumulate 60 minutes of focused study time.',
                'icon' => 'bi-hourglass-split',
                'category' => 'focus',
                'metric' => 'total_minutes',
                'threshold' => 60,
            ],
            [
                'code' => 'ten_hours_studied',
                'title' => 'Dedicated Learner',
                'description' => 'Reach 10 total hours of tracked study time.',
                'icon' => 'bi-clock-history',
                'category' => 'focus',
                'metric' => 'total_minutes',
                'threshold' => 600,
            ],
            [
                'code' => 'first_topic_completed',
                'title' => 'Topic Mastered',
                'description' => 'Mark your first topic as completed.',
                'icon' => 'bi-check2-circle',
                'category' => 'learning',
                'metric' => 'completed_topics',
                'threshold' => 1,
            ],
            [
                'code' => 'ten_topics_completed',
                'title' => 'Knowledge Builder',
                'description' => 'Complete 10 topics across your subjects.',
                'icon' => 'bi-layers-fill',
                'category' => 'learning',
                'metric' => 'completed_topics',
                'threshold' => 10,
            ],
            [
                'code' => 'streak_3',
                'title' => 'Momentum Starter',
                'description' => 'Study consistently for 3 qualifying days in a row.',
                'icon' => 'bi-fire',
                'category' => 'consistency',
                'metric' => 'longest_streak',
                'threshold' => 3,
            ],
            [
                'code' => 'streak_7',
                'title' => 'Seven-Day Streak',
                'description' => 'Build a full week of consistent daily study.',
                'icon' => 'bi-lightning-charge-fill',
                'category' => 'consistency',
                'metric' => 'longest_streak',
                'threshold' => 7,
            ],
            [
                'code' => 'streak_30',
                'title' => 'Monthly Consistency',
                'description' => 'Reach 30 active qualifying study days.',
                'icon' => 'bi-award-fill',
                'category' => 'consistency',
                'metric' => 'active_days',
                'threshold' => 30,
            ],
            [
                'code' => 'ten_tasks_done',
                'title' => 'Task Finisher',
                'description' => 'Complete 10 study tasks or assignments.',
                'icon' => 'bi-list-check',
                'category' => 'productivity',
                'metric' => 'completed_tasks',
                'threshold' => 10,
            ],
            [
                'code' => 'ten_daily_goals',
                'title' => 'Goal Keeper',
                'description' => 'Achieve your daily study goal 10 times.',
                'icon' => 'bi-bullseye',
                'category' => 'consistency',
                'metric' => 'daily_goals_met',
                'threshold' => 10,
            ],
        ];

        foreach ($items as $item) {
            DB::table('achievements')->updateOrInsert(
                ['code' => $item['code']],
                [
                    'title' => $item['title'],
                    'description' => $item['description'],
                    'icon' => $item['icon'],
                    'category' => $item['category'],
                    'metric' => $item['metric'],
                    'threshold' => $item['threshold'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }
}
