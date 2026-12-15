<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ConsistencyService;
use App\Services\GoalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GoalController extends Controller
{
    public function __construct(
        private GoalService $goals,
        private ConsistencyService $consistency
    ) {
    }

    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        return response()->json([
            'data' => $this->goals->getProgressSnapshot($user),
            'meta' => [
                'history' => $this->goals->getHistory($user, 30),
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'daily_minutes_target' => ['required', 'integer', 'between:10,720'],
            'weekly_minutes_target' => ['required', 'integer', 'between:30,5040'],
            'daily_sessions_target' => ['required', 'integer', 'between:1,20'],
            'daily_topics_target' => ['required', 'integer', 'between:0,20'],
            'daily_tasks_target' => ['required', 'integer', 'between:0,30'],
            'qualifying_day_minutes' => ['nullable', 'integer', 'between:5,240'],
        ]);

        $this->goals->upsertTodayGoal($request->user(), $data);

        return response()->json([
            'message' => 'Goals updated for today onward (past goal history preserved).',
            'data' => $this->goals->getProgressSnapshot($request->user()->fresh()),
            'meta' => [
                'history' => $this->goals->getHistory($request->user()->fresh(), 30),
            ],
        ]);
    }

    public function consistency(Request $request): JsonResponse
    {
        $days = min(180, max(14, (int) $request->input('days', 91)));
        return response()->json([
            'data' => $this->consistency->getSummary($request->user(), $days),
        ]);
    }
}
