<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Services\AchievementService;
use App\Services\OwnershipService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function __construct(
        private OwnershipService $ownership,
        private AchievementService $achievements
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = $user->localNow()->toDateString();

        $query = Task::query()
            ->with(['subject:id,name,color', 'topic:id,title'])
            ->where('user_id', $user->id);

        if ($request->filled('status')) {
            $status = (string) $request->string('status');
            if ($status === 'overdue') {
                $query->where('status', 'pending')->whereNotNull('due_date')->whereDate('due_date', '<', $today);
            } else {
                $query->where('status', $status);
            }
        }
        if ($request->filled('priority')) {
            $query->where('priority', $request->string('priority'));
        }
        if ($request->filled('subject_id')) {
            $query->where('subject_id', (int) $request->input('subject_id'));
        }
        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where(fn ($q) => $q->where('title', 'like', $term)->orWhere('description', 'like', $term));
        }

        $tasks = $query
            ->orderByRaw("CASE WHEN status = 'pending' THEN 0 ELSE 1 END")
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('due_date')
            ->latest('id')
            ->paginate(min(50, max(5, (int) $request->input('per_page', 20))));

        return response()->json([
            'data' => TaskResource::collection($tasks->items()),
            'meta' => [
                'current_page' => $tasks->currentPage(),
                'last_page' => $tasks->lastPage(),
                'total' => $tasks->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:3000'],
            'subject_id' => ['nullable', 'integer'],
            'topic_id' => ['nullable', 'integer'],
            'due_date' => ['nullable', 'date_format:Y-m-d'],
            'priority' => ['nullable', Rule::in(['low', 'medium', 'high'])],
        ]);

        $subject = $this->ownership->assertSubject($user, $data['subject_id'] ?? null);
        $topic = $this->ownership->assertTopic($user, $data['topic_id'] ?? null, $subject?->id);

        $task = Task::query()->create([
            'user_id' => $user->id,
            'subject_id' => $subject?->id ?? $topic?->subject_id,
            'topic_id' => $topic?->id,
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'due_date' => $data['due_date'] ?? null,
            'priority' => $data['priority'] ?? 'medium',
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Task created.',
            'data' => new TaskResource($task->load(['subject:id,name,color', 'topic:id,title'])),
        ], 201);
    }

    public function show(Task $task): JsonResponse
    {
        Gate::authorize('view', $task);
        return response()->json([
            'data' => new TaskResource($task->load(['subject:id,name,color', 'topic:id,title'])),
        ]);
    }

    public function update(Request $request, Task $task): JsonResponse
    {
        Gate::authorize('update', $task);
        $user = $request->user();

        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:3000'],
            'subject_id' => ['nullable', 'integer'],
            'topic_id' => ['nullable', 'integer'],
            'due_date' => ['nullable', 'date_format:Y-m-d'],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
            'status' => ['sometimes', Rule::in(['pending', 'completed'])],
        ]);

        $subjectId = array_key_exists('subject_id', $data) ? $data['subject_id'] : $task->subject_id;
        $topicId = array_key_exists('topic_id', $data) ? $data['topic_id'] : $task->topic_id;
        $subject = $this->ownership->assertSubject($user, $subjectId);
        $topic = $this->ownership->assertTopic($user, $topicId, $subject?->id);

        $wasCompleted = $task->status === 'completed';
        if (isset($data['status'])) {
            $data['completed_at'] = $data['status'] === 'completed'
                ? ($wasCompleted ? $task->completed_at : now('UTC'))
                : null;
        }
        $data['subject_id'] = $subject?->id ?? $topic?->subject_id;
        $data['topic_id'] = $topic?->id;

        $task->update($data);

        if (!$wasCompleted && $task->status === 'completed') {
            $this->achievements->evaluate($user);
        }

        return response()->json([
            'message' => 'Task updated.',
            'data' => new TaskResource($task->load(['subject:id,name,color', 'topic:id,title'])),
        ]);
    }

    public function toggle(Request $request, Task $task): JsonResponse
    {
        Gate::authorize('update', $task);
        $nextStatus = $task->status === 'completed' ? 'pending' : 'completed';
        $task->update([
            'status' => $nextStatus,
            'completed_at' => $nextStatus === 'completed' ? now('UTC') : null,
        ]);

        if ($nextStatus === 'completed') {
            $this->achievements->evaluate($request->user());
        }

        return response()->json([
            'message' => $nextStatus === 'completed' ? 'Task completed!' : 'Task reopened.',
            'data' => new TaskResource($task->load(['subject:id,name,color', 'topic:id,title'])),
        ]);
    }

    public function destroy(Task $task): JsonResponse
    {
        Gate::authorize('delete', $task);
        $task->delete();

        return response()->json(['message' => 'Task deleted.']);
    }
}
