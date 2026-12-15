<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Models\NotificationPreference;
use App\Models\StudySchedule;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->generateDueRemindersForUser($user);

        $query = Notification::query()->where('user_id', $user->id);
        if ($request->boolean('unread_only')) {
            $query->whereNull('read_at');
        }

        $items = $query->latest('created_at')->paginate(25);
        $unreadCount = Notification::query()->where('user_id', $user->id)->whereNull('read_at')->count();

        return response()->json([
            'data' => collect($items->items())->map(fn (Notification $n) => [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $n->title,
                'body' => $n->body,
                'related_type' => $n->related_type,
                'related_id' => $n->related_id,
                'read_at' => $n->read_at?->toISOString(),
                'sent_via' => $n->sent_via,
                'created_at' => $n->created_at?->toISOString(),
            ])->values(),
            'meta' => [
                'unread_count' => $unreadCount,
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'total' => $items->total(),
            ],
        ]);
    }

    public function markRead(Notification $notification): JsonResponse
    {
        Gate::authorize('update', $notification);
        if (!$notification->read_at) {
            $notification->update(['read_at' => now('UTC')]);
        }
        return response()->json(['message' => 'Marked as read.']);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        Notification::query()
            ->where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now('UTC')]);

        return response()->json(['message' => 'All notifications marked as read.']);
    }

    public function destroy(Notification $notification): JsonResponse
    {
        Gate::authorize('delete', $notification);
        $notification->delete();
        return response()->json(['message' => 'Notification removed.']);
    }

    public function preferences(Request $request): JsonResponse
    {
        $prefs = NotificationPreference::query()->firstOrCreate(['user_id' => $request->user()->id]);
        return response()->json(['data' => $prefs]);
    }

    public function updatePreferences(Request $request): JsonResponse
    {
        $data = $request->validate([
            'in_app_enabled' => ['sometimes', 'boolean'],
            'email_enabled' => ['sometimes', 'boolean'],
            'schedule_reminders' => ['sometimes', 'boolean'],
            'task_due_reminders' => ['sometimes', 'boolean'],
            'daily_goal_reminders' => ['sometimes', 'boolean'],
            'reminder_lead_minutes' => ['sometimes', 'integer', 'between:0,180'],
            'daily_reminder_time' => ['sometimes', 'date_format:H:i'],
        ]);

        $prefs = NotificationPreference::query()->firstOrCreate(['user_id' => $request->user()->id]);
        $prefs->update($data);

        return response()->json([
            'message' => 'Notification preferences updated.',
            'data' => $prefs->fresh(),
        ]);
    }

    private function generateDueRemindersForUser($user): void
    {
        $prefs = NotificationPreference::query()->firstOrCreate(['user_id' => $user->id]);
        if (!$prefs->in_app_enabled) {
            return;
        }

        $nowUtc = now('UTC')->toImmutable();

        if ($prefs->schedule_reminders) {
            $lead = (int) $prefs->reminder_lead_minutes;
            $upcoming = StudySchedule::query()
                ->where('user_id', $user->id)
                ->where('status', 'planned')
                ->whereNull('reminder_sent_at')
                ->whereBetween('start_at', [$nowUtc->subMinutes(5), $nowUtc->addMinutes(max(15, $lead))])
                ->get();

            foreach ($upcoming as $sch) {
                Notification::query()->create([
                    'user_id' => $user->id,
                    'type' => 'schedule_reminder',
                    'title' => 'Upcoming Study Session: '.$sch->title,
                    'body' => 'Planned for '.$sch->planned_minutes.' minutes.',
                    'related_type' => 'study_schedule',
                    'related_id' => $sch->id,
                    'sent_via' => 'in_app',
                ]);
                $sch->update(['reminder_sent_at' => $nowUtc]);
            }
        }

        if ($prefs->task_due_reminders) {
            $today = $user->localNow()->toDateString();
            $dueTasks = Task::query()
                ->where('user_id', $user->id)
                ->where('status', 'pending')
                ->whereNotNull('due_date')
                ->whereDate('due_date', '<=', $today)
                ->limit(5)
                ->get();

            foreach ($dueTasks as $task) {
                $exists = Notification::query()
                    ->where('user_id', $user->id)
                    ->where('type', 'task_due')
                    ->where('related_type', 'task')
                    ->where('related_id', $task->id)
                    ->whereDate('created_at', now('UTC')->toDateString())
                    ->exists();

                if (!$exists) {
                    $isOverdue = $task->due_date->format('Y-m-d') < $today;
                    Notification::query()->create([
                        'user_id' => $user->id,
                        'type' => 'task_due',
                        'title' => ($isOverdue ? 'Overdue Task: ' : 'Task Due Today: ').$task->title,
                        'body' => 'Due '.$task->due_date->format('Y-m-d'),
                        'related_type' => 'task',
                        'related_id' => $task->id,
                        'sent_via' => 'in_app',
                    ]);
                }
            }
        }
    }
}
