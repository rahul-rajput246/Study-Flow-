<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AchievementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AchievementController extends Controller
{
    public function __construct(private AchievementService $achievements)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->achievements->evaluate($user);

        return response()->json([
            'data' => $this->achievements->listForUser($user),
        ]);
    }
}
