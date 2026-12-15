<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StudySessionResource;
use App\Models\StudySession;
use App\Services\StudySessionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class StudySessionController extends Controller
{
    public function __construct(private StudySessionService $sessions)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = StudySession::query()
            ->with(['subject:id,name,color', 'topic:id,title', 'pauses'])
            ->where('user_id', $request->user()->id);

        if ($request->filled('subject_id')) {
            $query->where('subject_id', (int) $request->input('subject_id'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('from') && $request->filled('to')) {
            $query->whereBetween('study_date', [$request->string('from'), $request->string('to')]);
        }

        $items = $query->latest('started_at')->paginate(min(50, max(5, (int) $request->input('per_page', 15))));

        return response()->json([
            'data' => StudySessionResource::collection($items->items()),
            'meta' => [
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'total' => $items->total(),
            ],
        ]);
    }

    public function active(Request $request): JsonResponse
    {
        $user = $request->user();
        $session = null;
        if ($user->active_study_session_id) {
            $session = StudySession::query()
                ->with(['subject:id,name,color', 'topic:id,title', 'pauses'])
                ->where('user_id', $user->id)
                ->find($user->active_study_session_id);

            if ($session && !in_array($session->status, ['running', 'paused'], true)) {
                $user->forceFill(['active_study_session_id' => null])->save();
                $session = null;
            }
        }

        return response()->json([
            'data' => $session ? new StudySessionResource($session) : null,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'subject_id' => ['nullable', 'integer'],
            'topic_id' => ['nullable', 'integer'],
            'schedule_id' => ['nullable', 'integer'],
            'mode' => ['nullable', Rule::in(['stopwatch', 'countdown', 'pomodoro'])],
            'planned_minutes' => ['nullable', 'integer', 'between:1,360'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        try {
            $session = $this->sessions->start($request->user(), $data);
        } catch (ConflictHttpException $e) {
            $existing = StudySession::query()
                ->with(['subject:id,name,color', 'topic:id,title', 'pauses'])
                ->find($request->user()->fresh()->active_study_session_id);

            return response()->json([
                'message' => $e->getMessage(),
                'data' => $existing ? new StudySessionResource($existing) : null,
            ], 409);
        }

        return response()->json([
            'message' => 'Study session started.',
            'data' => new StudySessionResource($session),
        ], 201);
    }

    public function show(StudySession $studySession): JsonResponse
    {
        Gate::authorize('view', $studySession);
        return response()->json([
            'data' => new StudySessionResource($studySession->load(['subject:id,name,color', 'topic:id,title', 'pauses'])),
        ]);
    }

    public function pause(Request $request, StudySession $studySession): JsonResponse
    {
        Gate::authorize('update', $studySession);
        try {
            $session = $this->sessions->pause($request->user(), $studySession);
        } catch (ConflictHttpException $e) {
            return response()->json(['message' => $e->getMessage()], 409);
        }

        return response()->json([
            'message' => 'Session paused.',
            'data' => new StudySessionResource($session),
        ]);
    }

    public function resume(Request $request, StudySession $studySession): JsonResponse
    {
        Gate::authorize('update', $studySession);
        try {
            $session = $this->sessions->resume($request->user(), $studySession);
        } catch (ConflictHttpException $e) {
            return response()->json(['message' => $e->getMessage()], 409);
        }

        return response()->json([
            'message' => 'Session resumed.',
            'data' => new StudySessionResource($session),
        ]);
    }

    public function stop(Request $request, StudySession $studySession): JsonResponse
    {
        Gate::authorize('update', $studySession);
        $data = $request->validate([
            'notes' => ['nullable', 'string', 'max:2000'],
            'abandon' => ['nullable', 'boolean'],
        ]);

        try {
            $session = $this->sessions->stop(
                $request->user(),
                $studySession,
                $data['notes'] ?? null,
                (bool) ($data['abandon'] ?? false)
            );
        } catch (ConflictHttpException $e) {
            return response()->json(['message' => $e->getMessage()], 409);
        }

        return response()->json([
            'message' => !empty($data['abandon']) ? 'Session discarded.' : 'Study session saved!',
            'data' => new StudySessionResource($session),
        ]);
    }

    public function updateNotes(Request $request, StudySession $studySession): JsonResponse
    {
        Gate::authorize('update', $studySession);
        $data = $request->validate(['notes' => ['nullable', 'string', 'max:2000']]);
        $studySession->update(['notes' => $data['notes'] ?? null]);

        return response()->json([
            'message' => 'Session notes updated.',
            'data' => new StudySessionResource($studySession->load(['subject:id,name,color', 'topic:id,title', 'pauses'])),
        ]);
    }
}
