<?php

namespace Tests\Feature;

use App\Models\DailyGoal;
use App\Models\StudySchedule;
use App\Models\Subject;
use App\Models\Topic;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\AchievementSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudyTimerAndGoalsTest extends TestCase
{
    use RefreshDatabase;

    public function test_reliable_timer_lifecycle_blocks_conflicts_and_updates_analytics(): void
    {
        $this->seed(AchievementSeeder::class);

        $user = User::factory()->create(['timezone' => 'UTC']);
        Sanctum::actingAs($user);

        $subject = Subject::query()->create(['user_id' => $user->id, 'name' => 'DSA', 'color' => '#10b981']);
        $topic = Topic::query()->create(['user_id' => $user->id, 'subject_id' => $subject->id, 'title' => 'Graphs']);

        $startAt = CarbonImmutable::now('UTC');
        $schedule = StudySchedule::query()->create([
            'user_id' => $user->id,
            'subject_id' => $subject->id,
            'topic_id' => $topic->id,
            'title' => 'Graph BFS',
            'scheduled_date' => $startAt->toDateString(),
            'start_at' => $startAt,
            'end_at' => $startAt->addMinutes(45),
            'planned_minutes' => 45,
            'status' => 'planned',
        ]);

        // Start session
        $startRes = $this->postJson('/api/study-sessions', [
            'subject_id' => $subject->id,
            'topic_id' => $topic->id,
            'schedule_id' => $schedule->id,
            'mode' => 'pomodoro',
            'planned_minutes' => 25,
        ])->assertCreated();

        $sessionId = $startRes->json('data.id');
        $this->assertEquals($sessionId, $user->fresh()->active_study_session_id);

        // Second concurrent start must return 409 Conflict
        $this->postJson('/api/study-sessions', ['mode' => 'stopwatch'])->assertStatus(409);

        // Pause -> Resume -> Stop (rewind started_at by 120s to test real duration math)
        $this->postJson("/api/study-sessions/{$sessionId}/pause")->assertOk()->assertJsonPath('data.status', 'paused');
        $this->postJson("/api/study-sessions/{$sessionId}/pause")->assertStatus(409);
        $this->postJson("/api/study-sessions/{$sessionId}/resume")->assertOk()->assertJsonPath('data.status', 'running');

        \App\Models\StudySession::query()->where('id', $sessionId)->update([
            'started_at' => now('UTC')->subMinutes(30),
        ]);

        $stopRes = $this->postJson("/api/study-sessions/{$sessionId}/stop", [
            'notes' => 'Completed BFS traversal problems.',
        ])->assertOk()->assertJsonPath('data.status', 'completed');

        $this->assertGreaterThanOrEqual(1700, $stopRes->json('data.actual_seconds'));
        $this->assertNull($user->fresh()->active_study_session_id);
        $this->assertEquals('completed', $schedule->fresh()->status);
        $this->assertEquals('in_progress', $topic->fresh()->status);
        $this->assertGreaterThanOrEqual(29, $topic->fresh()->actual_minutes_cache);

        // Achievement unlocked & notification created
        $this->assertDatabaseHas('user_achievements', ['user_id' => $user->id]);
        $this->assertDatabaseHas('notifications', ['user_id' => $user->id, 'type' => 'achievement']);

        // Dashboard, Analytics & Consistency return real data
        $this->getJson('/api/dashboard')->assertOk()->assertJsonPath('data.consistency.current_streak', 1);
        $this->getJson('/api/analytics?days=30')->assertOk()->assertJsonPath('data.totals.total_sessions', 1);
    }

    public function test_subject_soft_delete_allows_recreate_and_restore(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $first = $this->postJson('/api/subjects', ['name' => 'React'])->assertCreated();
        $this->postJson('/api/subjects', ['name' => 'React'])->assertStatus(422);

        $id = $first->json('data.id');
        $this->deleteJson("/api/subjects/{$id}")->assertOk();

        // Can create a new active subject with same name after soft delete
        $second = $this->postJson('/api/subjects', ['name' => 'React'])->assertCreated();

        // Restoring the deleted duplicate returns 409 conflict
        $this->postJson("/api/subjects/{$id}/restore")->assertStatus(409);

        // After deleting the second, restoring the first succeeds
        $this->deleteJson('/api/subjects/'.$second->json('data.id'))->assertOk();
        $this->postJson("/api/subjects/{$id}/restore")->assertOk();
    }

    public function test_daily_goal_updates_preserve_historical_targets(): void
    {
        $user = User::factory()->create(['timezone' => 'UTC']);
        Sanctum::actingAs($user);

        $yesterday = now('UTC')->subDay()->toDateString();
        DailyGoal::query()->create([
            'user_id' => $user->id,
            'effective_from' => $yesterday,
            'daily_minutes_target' => 60,
            'weekly_minutes_target' => 420,
            'daily_sessions_target' => 2,
            'daily_topics_target' => 1,
            'daily_tasks_target' => 2,
            'qualifying_day_minutes' => 15,
        ]);

        $this->putJson('/api/goals', [
            'daily_minutes_target' => 150,
            'weekly_minutes_target' => 1050,
            'daily_sessions_target' => 3,
            'daily_topics_target' => 2,
            'daily_tasks_target' => 4,
            'qualifying_day_minutes' => 30,
        ])->assertOk()->assertJsonPath('data.goal.daily_minutes_target', 150);

        $this->assertDatabaseHas('daily_goals', [
            'user_id' => $user->id,
            'effective_from' => $yesterday,
            'daily_minutes_target' => 60,
        ]);
    }
}
