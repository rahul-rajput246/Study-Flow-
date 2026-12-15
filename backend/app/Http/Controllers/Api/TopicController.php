<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TopicResource;
use App\Models\Subject;
use App\Models\Topic;
use App\Services\AchievementService;
use App\Services\OwnershipService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class TopicController extends Controller
{
    public function __construct(
        private OwnershipService $ownership,
        private AchievementService $achievements
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Topic::query()
            ->with('subject:id,name,color')
            ->where('user_id', $request->user()->id);

        if ($request->boolean('with_trashed')) {
            $query->withTrashed();
        }
        if ($request->filled('subject_id')) {
            $query->where('subject_id', (int) $request->input('subject_id'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('priority')) {
            $query->where('priority', $request->string('priority'));
        }
        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where('title', 'like', $term);
        }

        $topics = $query->orderByDesc('updated_at')->get();

        return response()->json([
            'data' => TopicResource::collection($topics),
        ]);
    }

    public function bySubject(Request $request, Subject $subject): JsonResponse
    {
        Gate::authorize('view', $subject);

        $query = $subject->topics()->with('subject:id,name,color');
        if ($request->boolean('with_trashed')) {
            $query->withTrashed();
        }

        return response()->json([
            'data' => TopicResource::collection($query->orderByDesc('created_at')->get()),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'subject_id' => ['required', 'integer'],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:3000'],
            'priority' => ['nullable', Rule::in(['low', 'medium', 'high'])],
            'status' => ['nullable', Rule::in(['not_started', 'in_progress', 'completed'])],
            'progress_percent' => ['nullable', 'integer', 'between:0,100'],
            'estimated_minutes' => ['nullable', 'integer', 'between:0,10000'],
        ]);

        $subject = $this->ownership->assertSubject($user, (int) $data['subject_id']);
        $status = $data['status'] ?? 'not_started';
        $progress = $data['progress_percent'] ?? ($status === 'completed' ? 100 : 0);

        $topic = Topic::query()->create([
            'user_id' => $user->id,
            'subject_id' => $subject->id,
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'priority' => $data['priority'] ?? 'medium',
            'status' => $status,
            'progress_percent' => $status === 'completed' ? 100 : $progress,
            'estimated_minutes' => (int) ($data['estimated_minutes'] ?? 0),
            'completed_at' => $status === 'completed' ? now('UTC') : null,
        ]);

        if ($status === 'completed') {
            $this->achievements->evaluate($user);
        }

        return response()->json([
            'message' => 'Topic created.',
            'data' => new TopicResource($topic->load('subject:id,name,color')),
        ], 201);
    }

    public function show(Topic $topic): JsonResponse
    {
        Gate::authorize('view', $topic);

        $topic->load('subject:id,name,color');
        $sessions = $topic->studySessions()
            ->where('status', 'completed')
            ->latest('started_at')
            ->limit(20)
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'study_date' => $s->study_date?->format('Y-m-d'),
                'actual_seconds' => (int) $s->actual_seconds,
                'mode' => $s->mode,
                'notes' => $s->notes,
            ]);

        return response()->json([
            'data' => new TopicResource($topic),
            'meta' => ['sessions' => $sessions],
        ]);
    }

    public function update(Request $request, Topic $topic): JsonResponse
    {
        Gate::authorize('update', $topic);
        $user = $request->user();

        $data = $request->validate([
            'subject_id' => ['sometimes', 'integer'],
            'title' => ['sometimes', 'required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:3000'],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
            'status' => ['sometimes', Rule::in(['not_started', 'in_progress', 'completed'])],
            'progress_percent' => ['sometimes', 'integer', 'between:0,100'],
            'estimated_minutes' => ['sometimes', 'integer', 'between:0,10000'],
        ]);

        if (isset($data['subject_id'])) {
            $this->ownership->assertSubject($user, (int) $data['subject_id']);
        }

        $wasCompleted = $topic->status === 'completed';
        if (isset($data['status'])) {
            if ($data['status'] === 'completed') {
                $data['progress_percent'] = 100;
                $data['completed_at'] = $wasCompleted ? $topic->completed_at : now('UTC');
            } else {
                $data['completed_at'] = null;
                if ($data['status'] === 'not_started' && !isset($data['progress_percent'])) {
                    $data['progress_percent'] = 0;
                }
            }
        }

        $topic->update($data);

        if (!$wasCompleted && $topic->status === 'completed') {
            $this->achievements->evaluate($user);
        }

        return response()->json([
            'message' => 'Topic updated.',
            'data' => new TopicResource($topic->load('subject:id,name,color')),
        ]);
    }

    public function destroy(Topic $topic): JsonResponse
    {
        Gate::authorize('delete', $topic);
        $topic->delete();

        return response()->json(['message' => 'Topic deleted.']);
    }

    public function restore(int $id): JsonResponse
    {
        $topic = Topic::withTrashed()->findOrFail($id);
        Gate::authorize('restore', $topic);
        $topic->restore();

        return response()->json([
            'message' => 'Topic restored.',
            'data' => new TopicResource($topic->load('subject:id,name,color')),
        ]);
    }
}
