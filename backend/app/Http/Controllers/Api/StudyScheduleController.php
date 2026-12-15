<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StudyScheduleResource;
use App\Models\StudySchedule;
use App\Services\OwnershipService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class StudyScheduleController extends Controller
{
    public function __construct(private OwnershipService $ownership)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = StudySchedule::query()
            ->with(['subject:id,name,color', 'topic:id,title'])
            ->where('user_id', $request->user()->id);

        if ($request->filled('from') && $request->filled('to')) {
            $query->whereBetween('scheduled_date', [$request->string('from'), $request->string('to')]);
        } elseif ($request->filled('date')) {
            $query->whereDate('scheduled_date', $request->string('date'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        $items = $query->orderBy('start_at')->get();

        return response()->json([
            'data' => StudyScheduleResource::collection($items),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'subject_id' => ['nullable', 'integer'],
            'topic_id' => ['nullable', 'integer'],
            'scheduled_date' => ['required', 'date_format:Y-m-d'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'priority' => ['nullable', Rule::in(['low', 'medium', 'high'])],
            'reminder_minutes_before' => ['nullable', 'integer', 'between:0,180'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $subject = $this->ownership->assertSubject($user, $data['subject_id'] ?? null);
        $topic = $this->ownership->assertTopic($user, $data['topic_id'] ?? null, $subject?->id);

        $tz = $user->timezone ?: 'UTC';
        $startUtc = CarbonImmutable::parse($data['scheduled_date'].' '.$data['start_time'], $tz)->setTimezone('UTC');
        $endUtc = CarbonImmutable::parse($data['scheduled_date'].' '.$data['end_time'], $tz)->setTimezone('UTC');
        $plannedMinutes = max(1, (int) $startUtc->diffInMinutes($endUtc));

        $schedule = StudySchedule::query()->create([
            'user_id' => $user->id,
            'subject_id' => $subject?->id ?? $topic?->subject_id,
            'topic_id' => $topic?->id,
            'title' => $data['title'],
            'scheduled_date' => $data['scheduled_date'],
            'start_at' => $startUtc,
            'end_at' => $endUtc,
            'planned_minutes' => $plannedMinutes,
            'priority' => $data['priority'] ?? 'medium',
            'status' => 'planned',
            'reminder_minutes_before' => $data['reminder_minutes_before'] ?? 15,
            'notes' => $data['notes'] ?? null,
        ]);

        return response()->json([
            'message' => 'Study session scheduled.',
            'data' => new StudyScheduleResource($schedule->load(['subject:id,name,color', 'topic:id,title'])),
        ], 201);
    }

    public function show(StudySchedule $studySchedule): JsonResponse
    {
        Gate::authorize('view', $studySchedule);
        return response()->json([
            'data' => new StudyScheduleResource($studySchedule->load(['subject:id,name,color', 'topic:id,title'])),
        ]);
    }

    public function update(Request $request, StudySchedule $studySchedule): JsonResponse
    {
        Gate::authorize('update', $studySchedule);
        $user = $request->user();

        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:180'],
            'subject_id' => ['nullable', 'integer'],
            'topic_id' => ['nullable', 'integer'],
            'scheduled_date' => ['sometimes', 'date_format:Y-m-d'],
            'start_time' => ['sometimes', 'date_format:H:i'],
            'end_time' => ['sometimes', 'date_format:H:i'],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
            'status' => ['sometimes', Rule::in(['planned', 'completed', 'missed', 'cancelled'])],
            'reminder_minutes_before' => ['nullable', 'integer', 'between:0,180'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $subjectId = array_key_exists('subject_id', $data) ? $data['subject_id'] : $studySchedule->subject_id;
        $topicId = array_key_exists('topic_id', $data) ? $data['topic_id'] : $studySchedule->topic_id;
        $subject = $this->ownership->assertSubject($user, $subjectId);
        $topic = $this->ownership->assertTopic($user, $topicId, $subject?->id);

        $tz = $user->timezone ?: 'UTC';
        $date = $data['scheduled_date'] ?? $studySchedule->scheduled_date->format('Y-m-d');
        $startTime = $data['start_time'] ?? $studySchedule->start_at->copy()->setTimezone($tz)->format('H:i');
        $endTime = $data['end_time'] ?? $studySchedule->end_at->copy()->setTimezone($tz)->format('H:i');

        $startUtc = CarbonImmutable::parse($date.' '.$startTime, $tz)->setTimezone('UTC');
        $endUtc = CarbonImmutable::parse($date.' '.$endTime, $tz)->setTimezone('UTC');
        if ($endUtc->lessThanOrEqualTo($startUtc)) {
            return response()->json(['message' => 'End time must be after start time.'], 422);
        }

        $studySchedule->update([
            'title' => $data['title'] ?? $studySchedule->title,
            'subject_id' => $subject?->id ?? $topic?->subject_id,
            'topic_id' => $topic?->id,
            'scheduled_date' => $date,
            'start_at' => $startUtc,
            'end_at' => $endUtc,
            'planned_minutes' => max(1, (int) $startUtc->diffInMinutes($endUtc)),
            'priority' => $data['priority'] ?? $studySchedule->priority,
            'status' => $data['status'] ?? $studySchedule->status,
            'reminder_minutes_before' => $data['reminder_minutes_before'] ?? $studySchedule->reminder_minutes_before,
            'reminder_sent_at' => isset($data['scheduled_date']) || isset($data['start_time']) ? null : $studySchedule->reminder_sent_at,
            'notes' => array_key_exists('notes', $data) ? $data['notes'] : $studySchedule->notes,
        ]);

        return response()->json([
            'message' => 'Schedule updated.',
            'data' => new StudyScheduleResource($studySchedule->load(['subject:id,name,color', 'topic:id,title'])),
        ]);
    }

    public function destroy(StudySchedule $studySchedule): JsonResponse
    {
        Gate::authorize('delete', $studySchedule);
        $studySchedule->delete();

        return response()->json(['message' => 'Schedule deleted.']);
    }
}
