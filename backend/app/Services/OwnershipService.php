<?php

namespace App\Services;

use App\Models\StudySchedule;
use App\Models\StudySession;
use App\Models\Subject;
use App\Models\Tag;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class OwnershipService
{
    public function assertSubject(User $user, ?int $subjectId): ?Subject
    {
        if (!$subjectId) {
            return null;
        }
        $subject = Subject::query()->where('id', $subjectId)->where('user_id', $user->id)->first();
        if (!$subject) {
            throw ValidationException::withMessages(['subject_id' => ['Selected subject was not found in your account.']]);
        }
        return $subject;
    }

    public function assertTopic(User $user, ?int $topicId, ?int $subjectId = null): ?Topic
    {
        if (!$topicId) {
            return null;
        }
        $topic = Topic::query()->where('id', $topicId)->where('user_id', $user->id)->first();
        if (!$topic) {
            throw ValidationException::withMessages(['topic_id' => ['Selected topic was not found in your account.']]);
        }
        if ($subjectId && $topic->subject_id !== $subjectId) {
            throw ValidationException::withMessages(['topic_id' => ['Selected topic does not belong to the chosen subject.']]);
        }
        return $topic;
    }

    public function assertSchedule(User $user, ?int $scheduleId): ?StudySchedule
    {
        if (!$scheduleId) {
            return null;
        }
        $schedule = StudySchedule::query()->where('id', $scheduleId)->where('user_id', $user->id)->first();
        if (!$schedule) {
            throw ValidationException::withMessages(['schedule_id' => ['Selected schedule was not found in your account.']]);
        }
        return $schedule;
    }

    public function assertSession(User $user, ?int $sessionId): ?StudySession
    {
        if (!$sessionId) {
            return null;
        }
        $session = StudySession::query()->where('id', $sessionId)->where('user_id', $user->id)->first();
        if (!$session) {
            throw ValidationException::withMessages(['study_session_id' => ['Selected study session was not found in your account.']]);
        }
        return $session;
    }

    /**
     * @param array<int> $tagIds
     * @return array<int>
     */
    public function assertTagIds(User $user, array $tagIds): array
    {
        if (empty($tagIds)) {
            return [];
        }
        $valid = Tag::query()
            ->where('user_id', $user->id)
            ->whereIn('id', $tagIds)
            ->pluck('id')
            ->all();

        if (count($valid) !== count(array_unique($tagIds))) {
            throw ValidationException::withMessages(['tag_ids' => ['One or more tags do not belong to your account.']]);
        }
        return $valid;
    }
}
