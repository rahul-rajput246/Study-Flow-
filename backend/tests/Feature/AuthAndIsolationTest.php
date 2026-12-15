<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\Subject;
use App\Models\Task;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthAndIsolationTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_login_and_fetch_profile(): void
    {
        $res = $this->postJson('/api/auth/register', [
            'name' => 'Rahul Sharma',
            'email' => 'rahul@studyflow.test',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
            'timezone' => 'Asia/Kolkata',
        ]);

        $res->assertCreated()
            ->assertJsonPath('data.email', 'rahul@studyflow.test')
            ->assertJsonPath('data.timezone', 'Asia/Kolkata');

        $this->assertDatabaseHas('notification_preferences', [
            'user_id' => $res->json('data.id'),
        ]);

        $this->postJson('/api/auth/logout')->assertOk();

        $this->postJson('/api/auth/login', [
            'email' => 'rahul@studyflow.test',
            'password' => 'WrongPassword',
        ])->assertStatus(422);

        $this->postJson('/api/auth/login', [
            'email' => 'rahul@studyflow.test',
            'password' => 'StrongPass123!',
        ])->assertOk();

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.name', 'Rahul Sharma');
    }

    public function test_cross_user_data_isolation_is_strictly_enforced(): void
    {
        $rahul = User::factory()->create(['email' => 'rahul@example.com']);
        $aman = User::factory()->create(['email' => 'aman@example.com']);

        $rahulSubject = Subject::query()->create([
            'user_id' => $rahul->id,
            'name' => 'Laravel',
            'color' => '#4f46e5',
        ]);
        $rahulTopic = Topic::query()->create([
            'user_id' => $rahul->id,
            'subject_id' => $rahulSubject->id,
            'title' => 'Sanctum Auth',
        ]);
        $rahulTask = Task::query()->create([
            'user_id' => $rahul->id,
            'subject_id' => $rahulSubject->id,
            'title' => 'Build API',
        ]);
        $rahulNote = Note::query()->create([
            'user_id' => $rahul->id,
            'subject_id' => $rahulSubject->id,
            'title' => 'Private Notes',
            'content' => 'Secret study summary',
        ]);

        Sanctum::actingAs($aman);

        // Aman cannot see Rahul's records in list endpoints
        $this->getJson('/api/subjects')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/topics')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/tasks')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/notes')->assertOk()->assertJsonCount(0, 'data');

        // Aman receives 403 on direct read/update/delete of Rahul's resources
        $this->getJson("/api/subjects/{$rahulSubject->id}")->assertForbidden();
        $this->putJson("/api/subjects/{$rahulSubject->id}", ['name' => 'Hacked'])->assertForbidden();
        $this->deleteJson("/api/subjects/{$rahulSubject->id}")->assertForbidden();

        $this->getJson("/api/topics/{$rahulTopic->id}")->assertForbidden();
        $this->putJson("/api/tasks/{$rahulTask->id}", ['title' => 'Hacked'])->assertForbidden();
        $this->getJson("/api/notes/{$rahulNote->id}")->assertForbidden();

        // Aman cannot spoof Rahul's subject_id when creating a topic or task
        $this->postJson('/api/topics', [
            'subject_id' => $rahulSubject->id,
            'title' => 'Spoofed Topic',
        ])->assertStatus(422);

        $this->postJson('/api/tasks', [
            'subject_id' => $rahulSubject->id,
            'title' => 'Spoofed Task',
        ])->assertStatus(422);
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/dashboard')->assertUnauthorized();
        $this->getJson('/api/subjects')->assertUnauthorized();
        $this->postJson('/api/study-sessions', [])->assertUnauthorized();
    }
}
