<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StudyScheduleResource;
use App\Http\Resources\StudySessionResource;
use App\Http\Resources\TaskResource;
use App\Models\StudySchedule;
use App\Models\StudySession;
use App\Models\Subject;
use App\Models\Task;
use App\Services\AnalyticsService;
use App\Services\GoalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(
        private GoalService $goals,
        private AnalyticsService $analytics
    ) {
    }

    public function dashboard(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = $user->localNow()->toDateString();

        $analytics = $this->analytics->getOverview($user, 14);
        $goalSnapshot = $this->goals->getProgressSnapshot($user);

        $todaySchedules = StudySchedule::query()
            ->with(['subject:id,name,color', 'topic:id,title'])
            ->where('user_id', $user->id)
            ->whereDate('scheduled_date', $today)
            ->orderBy('start_at')
            ->get();

        $upcomingSchedules = StudySchedule::query()
            ->with(['subject:id,name,color', 'topic:id,title'])
            ->where('user_id', $user->id)
            ->where('status', 'planned')
            ->whereDate('scheduled_date', '>', $today)
            ->orderBy('start_at')
            ->limit(5)
            ->get();

        $pendingTasks = Task::query()
            ->with(['subject:id,name,color', 'topic:id,title'])
            ->where('user_id', $user->id)
            ->where('status', 'pending')
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('due_date')
            ->limit(6)
            ->get();

        $recentSessions = StudySession::query()
            ->with(['subject:id,name,color', 'topic:id,title'])
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->latest('ended_at')
            ->limit(6)
            ->get();

        $subjectsProgress = Subject::query()
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->withCount([
                'topics',
                'topics as completed_topics_count' => fn ($q) => $q->where('status', 'completed'),
            ])
            ->withSum(
                ['studySessions as total_study_seconds' => fn ($q) => $q->where('status', 'completed')],
                'actual_seconds'
            )
            ->orderBy('name')
            ->limit(6)
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'name' => $s->name,
                'color' => $s->color,
                'icon' => $s->icon ?: 'bi-book',
                'topics_count' => (int) $s->topics_count,
                'completed_topics_count' => (int) $s->completed_topics_count,
                'progress_percent' => $s->topics_count > 0 ? (int) round(($s->completed_topics_count / $s->topics_count) * 100) : 0,
                'total_study_minutes' => (int) round(((int) $s->total_study_seconds) / 60),
            ]);

        return response()->json([
            'data' => [
                'today' => $today,
                'totals' => $analytics['totals'],
                'goals' => $goalSnapshot,
                'consistency' => [
                    'current_streak' => $analytics['consistency']['current_streak'],
                    'longest_streak' => $analytics['consistency']['longest_streak'],
                    'consistency_score' => $analytics['consistency']['consistency_score'],
                    'weekly_active_days' => $analytics['consistency']['weekly_active_days'],
                ],
                'active_subjects_count' => $analytics['active_subjects'],
                'topics_summary' => $analytics['topics'],
                'tasks_summary' => $analytics['tasks'],
                'subjects_progress' => $subjectsProgress,
                'today_schedules' => StudyScheduleResource::collection($todaySchedules),
                'upcoming_schedules' => StudyScheduleResource::collection($upcomingSchedules),
                'pending_tasks' => TaskResource::collection($pendingTasks),
                'recent_sessions' => StudySessionResource::collection($recentSessions),
                'weekly_series' => $analytics['weekly_series'],
                'daily_trend' => $analytics['daily_trend'],
                'subject_distribution' => $analytics['subject_distribution'],
                'unread_notifications' => $user->notificationsList()->whereNull('read_at')->count(),
            ],
        ]);
    }

    public function analytics(Request $request): JsonResponse
    {
        $days = min(365, max(7, (int) $request->input('days', 30)));
        return response()->json([
            'data' => $this->analytics->getOverview($request->user(), $days),
        ]);
    }

    public function calendar(Request $request): JsonResponse
    {
        $user = $request->user();
        $nowLocal = $user->localNow();
        $from = $request->input('from', $nowLocal->startOfMonth()->toDateString());
        $to = $request->input('to', $nowLocal->endOfMonth()->toDateString());

        $schedules = StudySchedule::query()
            ->with(['subject:id,name,color', 'topic:id,title'])
            ->where('user_id', $user->id)
            ->whereBetween('scheduled_date', [$from, $to])
            ->orderBy('start_at')
            ->get();

        $sessions = StudySession::query()
            ->with(['subject:id,name,color', 'topic:id,title'])
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereBetween('study_date', [$from, $to])
            ->orderBy('started_at')
            ->get();

        $tasks = Task::query()
            ->with(['subject:id,name,color', 'topic:id,title'])
            ->where('user_id', $user->id)
            ->whereNotNull('due_date')
            ->whereBetween('due_date', [$from, $to])
            ->get();

        return response()->json([
            'data' => [
                'from' => $from,
                'to' => $to,
                'schedules' => StudyScheduleResource::collection($schedules),
                'sessions' => StudySessionResource::collection($sessions),
                'tasks' => TaskResource::collection($tasks),
                'goal_history' => $this->goals->getHistory($user, 60)['daily'],
            ],
        ]);
    }
}
