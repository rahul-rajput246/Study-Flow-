<?php

namespace App\Services;

use App\Models\StudySession;
use App\Models\StudySessionPause;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class StudySessionService
{
    public function __construct(
        private OwnershipService $ownership,
        private AchievementService $achievements
    ) {
    }

    public function start(User $user, array $data): StudySession
    {
        $subject = $this->ownership->assertSubject($user, $data['subject_id'] ?? null);
        $topic = $this->ownership->assertTopic($user, $data['topic_id'] ?? null, $subject?->id);
        $schedule = $this->ownership->assertSchedule($user, $data['schedule_id'] ?? null);

        $subjectId = $subject?->id ?? $topic?->subject_id ?? $schedule?->subject_id;
        $topicId = $topic?->id ?? $schedule?->topic_id;

        return DB::transaction(function () use ($user, $data, $subjectId, $topicId, $schedule) {
            /** @var User $lockedUser */
            $lockedUser = User::query()->where('id', $user->id)->lockForUpdate()->firstOrFail();

            if ($lockedUser->active_study_session_id) {
                $existing = StudySession::query()->find($lockedUser->active_study_session_id);
                if ($existing && in_array($existing->status, ['running', 'paused'], true)) {
                    throw new ConflictHttpException('You already have an active study session. Please pause or stop it before starting a new one.');
                }
            }

            $nowUtc = now('UTC');
            $localDate = $lockedUser->localNow()->toDateString();

            $session = StudySession::query()->create([
                'user_id' => $lockedUser->id,
                'subject_id' => $subjectId,
                'topic_id' => $topicId,
                'schedule_id' => $schedule?->id,
                'mode' => $data['mode'] ?? 'stopwatch',
                'status' => 'running',
                'study_date' => $localDate,
                'started_at' => $nowUtc,
                'planned_seconds' => isset($data['planned_minutes']) ? ((int) $data['planned_minutes']) * 60 : null,
                'paused_seconds' => 0,
                'actual_seconds' => 0,
                'notes' => $data['notes'] ?? null,
            ]);

            $lockedUser->forceFill(['active_study_session_id' => $session->id])->save();

            return $session->load(['subject', 'topic', 'schedule', 'pauses']);
        });
    }

    public function pause(User $user, StudySession $session): StudySession
    {
        return DB::transaction(function () use ($session) {
            $locked = StudySession::query()->where('id', $session->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== 'running') {
                throw new ConflictHttpException('Only a running session can be paused.');
            }

            StudySessionPause::query()->create([
                'session_id' => $locked->id,
                'paused_at' => now('UTC'),
            ]);

            $locked->update(['status' => 'paused']);
            return $locked->load(['subject', 'topic', 'schedule', 'pauses']);
        });
    }

    public function resume(User $user, StudySession $session): StudySession
    {
        return DB::transaction(function () use ($session) {
            $locked = StudySession::query()->where('id', $session->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== 'paused') {
                throw new ConflictHttpException('Only a paused session can be resumed.');
            }

            $now = now('UTC');
            $openPause = StudySessionPause::query()
                ->where('session_id', $locked->id)
                ->whereNull('resumed_at')
                ->latest('id')
                ->lockForUpdate()
                ->first();

            $added = 0;
            if ($openPause) {
                $added = max(0, (int) $openPause->paused_at->diffInSeconds($now, false));
                $openPause->update([
                    'resumed_at' => $now,
                    'duration_seconds' => $added,
                ]);
            }

            $locked->update([
                'status' => 'running',
                'paused_seconds' => $locked->paused_seconds + $added,
            ]);

            return $locked->load(['subject', 'topic', 'schedule', 'pauses']);
        });
    }

    public function stop(User $user, StudySession $session, ?string $notes = null, bool $abandon = false): StudySession
    {
        $completed = DB::transaction(function () use ($user, $session, $notes, $abandon) {
            $lockedUser = User::query()->where('id', $user->id)->lockForUpdate()->firstOrFail();
            $locked = StudySession::query()->where('id', $session->id)->lockForUpdate()->firstOrFail();

            if (!in_array($locked->status, ['running', 'paused'], true)) {
                throw new ConflictHttpException('This session is already ended.');
            }

            $now = now('UTC');
            $pausedTotal = (int) $locked->paused_seconds;

            $openPause = StudySessionPause::query()
                ->where('session_id', $locked->id)
                ->whereNull('resumed_at')
                ->latest('id')
                ->lockForUpdate()
                ->first();

            if ($openPause) {
                $added = max(0, (int) $openPause->paused_at->diffInSeconds($now, false));
                $openPause->update([
                    'resumed_at' => $now,
                    'duration_seconds' => $added,
                ]);
                $pausedTotal += $added;
            }

            $gross = max(0, (int) $locked->started_at->diffInSeconds($now, false));
            $actual = max(0, $gross - $pausedTotal);

            $locked->update([
                'status' => $abandon ? 'abandoned' : 'completed',
                'ended_at' => $now,
                'paused_seconds' => $pausedTotal,
                'actual_seconds' => $abandon ? 0 : $actual,
                'notes' => $notes !== null ? $notes : $locked->notes,
            ]);

            if ($lockedUser->active_study_session_id === $locked->id) {
                $lockedUser->forceFill(['active_study_session_id' => null])->save();
            }

            if (!$abandon && $locked->topic_id) {
                $totalTopicSeconds = (int) StudySession::query()
                    ->where('user_id', $user->id)
                    ->where('topic_id', $locked->topic_id)
                    ->where('status', 'completed')
                    ->sum('actual_seconds');

                $topic = Topic::query()->find($locked->topic_id);
                if ($topic) {
                    $updates = ['actual_minutes_cache' => (int) round($totalTopicSeconds / 60)];
                    if ($topic->status === 'not_started') {
                        $updates['status'] = 'in_progress';
                    }
                    $topic->update($updates);
                }
            }

            if (!$abandon && $locked->schedule_id) {
                $locked->schedule()->where('status', 'planned')->update(['status' => 'completed']);
            }

            return $locked->load(['subject', 'topic', 'schedule', 'pauses']);
        });

        if (!$abandon) {
            $this->achievements->evaluate($user);
        }

        return $completed;
    }
}
