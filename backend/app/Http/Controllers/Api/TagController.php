<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class TagController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tags = Tag::query()
            ->where('user_id', $request->user()->id)
            ->orderBy('name')
            ->get(['id', 'name', 'color']);

        return response()->json(['data' => $tags]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:50',
                Rule::unique('tags', 'name')->where(fn ($q) => $q->where('user_id', $user->id)),
            ],
            'color' => ['nullable', 'string', 'max:20'],
        ]);

        $tag = Tag::query()->create([
            'user_id' => $user->id,
            'name' => $data['name'],
            'color' => $data['color'] ?? '#4f46e5',
        ]);

        return response()->json([
            'message' => 'Tag created.',
            'data' => $tag->only(['id', 'name', 'color']),
        ], 201);
    }

    public function destroy(Tag $tag): JsonResponse
    {
        Gate::authorize('delete', $tag);
        $tag->delete();
        return response()->json(['message' => 'Tag deleted.']);
    }
}
