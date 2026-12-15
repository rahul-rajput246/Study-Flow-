<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SubjectResource;
use App\Models\Subject;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class SubjectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $includeDeleted = $request->boolean('with_trashed');

        $query = Subject::query()
            ->where('user_id', $user->id)
            ->withCount([
                'topics',
                'topics as completed_topics_count' => fn ($q) => $q->where('status', 'completed'),
            ])
            ->withSum(
                ['studySessions as total_study_seconds' => fn ($q) => $q->where('status', 'completed')],
                'actual_seconds'
            );

        if ($includeDeleted) {
            $query->withTrashed();
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where('name', 'like', $term);
        }

        $subjects = $query->orderBy('name')->get();

        return response()->json([
            'data' => SubjectResource::collection($subjects),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('subjects', 'name')->where(fn ($q) => $q->where('user_id', $user->id)->whereNull('deleted_at')),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'color' => ['nullable', 'string', 'max:20'],
            'icon' => ['nullable', 'string', 'max:50'],
            'status' => ['nullable', Rule::in(['active', 'archived', 'completed'])],
        ]);

        $subject = Subject::query()->create([
            'user_id' => $user->id,
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'color' => $data['color'] ?? '#4f46e5',
            'icon' => $data['icon'] ?? 'bi-book',
            'status' => $data['status'] ?? 'active',
        ]);

        return response()->json([
            'message' => 'Subject created.',
            'data' => new SubjectResource($subject),
        ], 201);
    }

    public function show(Request $request, Subject $subject): JsonResponse
    {
        Gate::authorize('view', $subject);

        $subject->loadCount([
            'topics',
            'topics as completed_topics_count' => fn ($q) => $q->where('status', 'completed'),
        ])->loadSum(
            ['studySessions as total_study_seconds' => fn ($q) => $q->where('status', 'completed')],
            'actual_seconds'
        );

        $recentSessions = $subject->studySessions()
            ->with('topic:id,title')
            ->where('status', 'completed')
            ->latest('started_at')
            ->limit(15)
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'topic_title' => $s->topic?->title,
                'study_date' => $s->study_date?->format('Y-m-d'),
                'actual_seconds' => (int) $s->actual_seconds,
                'mode' => $s->mode,
                'notes' => $s->notes,
            ]);

        return response()->json([
            'data' => new SubjectResource($subject),
            'meta' => [
                'recent_sessions' => $recentSessions,
            ],
        ]);
    }

    public function update(Request $request, Subject $subject): JsonResponse
    {
        Gate::authorize('update', $subject);
        $user = $request->user();

        $data = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:150',
                Rule::unique('subjects', 'name')
                    ->ignore($subject->id)
                    ->where(fn ($q) => $q->where('user_id', $user->id)->whereNull('deleted_at')),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'color' => ['sometimes', 'string', 'max:20'],
            'icon' => ['nullable', 'string', 'max:50'],
            'status' => ['sometimes', Rule::in(['active', 'archived', 'completed'])],
        ]);

        $subject->update($data);

        return response()->json([
            'message' => 'Subject updated.',
            'data' => new SubjectResource($subject),
        ]);
    }

    public function destroy(Subject $subject): JsonResponse
    {
        Gate::authorize('delete', $subject);

        DB::transaction(function () use ($subject) {
            $subject->topics()->delete();
            $subject->delete();
        });

        return response()->json(['message' => 'Subject moved to trash.']);
    }

    public function restore(Request $request, int $id): JsonResponse
    {
        $subject = Subject::withTrashed()->findOrFail($id);
        Gate::authorize('restore', $subject);

        $conflict = Subject::query()
            ->where('user_id', $request->user()->id)
            ->where('name', $subject->name)
            ->whereNull('deleted_at')
            ->exists();

        if ($conflict) {
            return response()->json([
                'message' => 'An active subject with this name already exists. Rename or remove it first.',
            ], 409);
        }

        DB::transaction(function () use ($subject) {
            $subject->restore();
            $subject->topics()->withTrashed()->restore();
        });

        return response()->json([
            'message' => 'Subject restored.',
            'data' => new SubjectResource($subject),
        ]);
    }
}
