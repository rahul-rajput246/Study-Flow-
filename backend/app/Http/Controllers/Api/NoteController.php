<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NoteResource;
use App\Models\Note;
use App\Services\OwnershipService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class NoteController extends Controller
{
    public function __construct(private OwnershipService $ownership)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Note::query()
            ->with(['subject:id,name,color', 'topic:id,title', 'tags'])
            ->where('user_id', $request->user()->id);

        if ($request->filled('subject_id')) {
            $query->where('subject_id', (int) $request->input('subject_id'));
        }
        if ($request->filled('topic_id')) {
            $query->where('topic_id', (int) $request->input('topic_id'));
        }
        if ($request->filled('tag_id')) {
            $tagId = (int) $request->input('tag_id');
            $query->whereHas('tags', fn ($q) => $q->where('tags.id', $tagId));
        }
        if ($request->boolean('pinned_only')) {
            $query->where('is_pinned', true);
        }
        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where(fn ($q) => $q->where('title', 'like', $term)->orWhere('content', 'like', $term));
        }

        $notes = $query
            ->orderByDesc('is_pinned')
            ->orderByDesc('updated_at')
            ->paginate(min(50, max(5, (int) $request->input('per_page', 18))));

        return response()->json([
            'data' => NoteResource::collection($notes->items()),
            'meta' => [
                'current_page' => $notes->currentPage(),
                'last_page' => $notes->lastPage(),
                'total' => $notes->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'content' => ['required', 'string'],
            'subject_id' => ['nullable', 'integer'],
            'topic_id' => ['nullable', 'integer'],
            'study_session_id' => ['nullable', 'integer'],
            'is_pinned' => ['nullable', 'boolean'],
            'tag_ids' => ['nullable', 'array'],
            'tag_ids.*' => ['integer'],
        ]);

        $subject = $this->ownership->assertSubject($user, $data['subject_id'] ?? null);
        $topic = $this->ownership->assertTopic($user, $data['topic_id'] ?? null, $subject?->id);
        $session = $this->ownership->assertSession($user, $data['study_session_id'] ?? null);
        $tagIds = $this->ownership->assertTagIds($user, $data['tag_ids'] ?? []);

        $note = Note::query()->create([
            'user_id' => $user->id,
            'subject_id' => $subject?->id ?? $topic?->subject_id ?? $session?->subject_id,
            'topic_id' => $topic?->id ?? $session?->topic_id,
            'study_session_id' => $session?->id,
            'title' => $data['title'],
            'content' => $data['content'],
            'is_pinned' => (bool) ($data['is_pinned'] ?? false),
        ]);

        if (!empty($tagIds)) {
            $note->tags()->sync($tagIds);
        }

        return response()->json([
            'message' => 'Note saved.',
            'data' => new NoteResource($note->load(['subject:id,name,color', 'topic:id,title', 'tags'])),
        ], 201);
    }

    public function show(Note $note): JsonResponse
    {
        Gate::authorize('view', $note);
        return response()->json([
            'data' => new NoteResource($note->load(['subject:id,name,color', 'topic:id,title', 'tags'])),
        ]);
    }

    public function update(Request $request, Note $note): JsonResponse
    {
        Gate::authorize('update', $note);
        $user = $request->user();

        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'content' => ['sometimes', 'required', 'string'],
            'subject_id' => ['nullable', 'integer'],
            'topic_id' => ['nullable', 'integer'],
            'study_session_id' => ['nullable', 'integer'],
            'is_pinned' => ['sometimes', 'boolean'],
            'tag_ids' => ['sometimes', 'array'],
            'tag_ids.*' => ['integer'],
        ]);

        $subjectId = array_key_exists('subject_id', $data) ? $data['subject_id'] : $note->subject_id;
        $topicId = array_key_exists('topic_id', $data) ? $data['topic_id'] : $note->topic_id;
        $subject = $this->ownership->assertSubject($user, $subjectId);
        $topic = $this->ownership->assertTopic($user, $topicId, $subject?->id);

        if (array_key_exists('study_session_id', $data)) {
            $this->ownership->assertSession($user, $data['study_session_id']);
        }

        $updatePayload = collect($data)->except('tag_ids')->all();
        $updatePayload['subject_id'] = $subject?->id ?? $topic?->subject_id;
        $updatePayload['topic_id'] = $topic?->id;

        $note->update($updatePayload);

        if (array_key_exists('tag_ids', $data)) {
            $tagIds = $this->ownership->assertTagIds($user, $data['tag_ids']);
            $note->tags()->sync($tagIds);
        }

        return response()->json([
            'message' => 'Note updated.',
            'data' => new NoteResource($note->load(['subject:id,name,color', 'topic:id,title', 'tags'])),
        ]);
    }

    public function togglePin(Note $note): JsonResponse
    {
        Gate::authorize('update', $note);
        $note->update(['is_pinned' => !$note->is_pinned]);

        return response()->json([
            'message' => $note->is_pinned ? 'Note pinned.' : 'Note unpinned.',
            'data' => new NoteResource($note->load(['subject:id,name,color', 'topic:id,title', 'tags'])),
        ]);
    }

    public function destroy(Note $note): JsonResponse
    {
        Gate::authorize('delete', $note);
        $note->delete();

        return response()->json(['message' => 'Note deleted.']);
    }
}
