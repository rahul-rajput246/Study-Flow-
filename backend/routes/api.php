<?php

use App\Http\Controllers\Api\AchievementController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\GoalController;
use App\Http\Controllers\Api\NoteController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\StudyScheduleController;
use App\Http\Controllers\Api\StudySessionController;
use App\Http\Controllers\Api\SubjectController;
use App\Http\Controllers\Api\TagController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\TopicController;
use Illuminate\Support\Facades\Route;

// Public Authentication Routes (rate limited)
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:6,1');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:6,1');
    Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
        ->middleware(['signed', 'throttle:6,1'])
        ->name('verification.verify');
});

// Authenticated API Routes (Laravel Sanctum SPA cookie auth)
Route::middleware(['auth:sanctum'])->group(function () {
    // Auth & Session
    Route::prefix('auth')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/email/verification-notification', [AuthController::class, 'resendVerification'])
            ->middleware('throttle:6,1');
    });

    // Profile, Settings & Data Export
    Route::put('/profile', [ProfileController::class, 'updateProfile']);
    Route::post('/profile/avatar', [ProfileController::class, 'uploadAvatar']);
    Route::put('/profile/password', [ProfileController::class, 'changePassword']);
    Route::put('/settings', [ProfileController::class, 'updateSettings']);
    Route::delete('/profile', [ProfileController::class, 'deleteAccount']);
    Route::get('/export', [ProfileController::class, 'exportData']);

    // Dashboard, Analytics & Calendar
    Route::get('/dashboard', [DashboardController::class, 'dashboard']);
    Route::get('/analytics', [DashboardController::class, 'analytics']);
    Route::get('/calendar', [DashboardController::class, 'calendar']);

    // Subjects (with soft-delete restore)
    Route::get('/subjects', [SubjectController::class, 'index']);
    Route::post('/subjects', [SubjectController::class, 'store']);
    Route::get('/subjects/{subject}', [SubjectController::class, 'show']);
    Route::put('/subjects/{subject}', [SubjectController::class, 'update']);
    Route::delete('/subjects/{subject}', [SubjectController::class, 'destroy']);
    Route::post('/subjects/{id}/restore', [SubjectController::class, 'restore']);
    Route::get('/subjects/{subject}/topics', [TopicController::class, 'bySubject']);

    // Topics (with soft-delete restore)
    Route::get('/topics', [TopicController::class, 'index']);
    Route::post('/topics', [TopicController::class, 'store']);
    Route::get('/topics/{topic}', [TopicController::class, 'show']);
    Route::put('/topics/{topic}', [TopicController::class, 'update']);
    Route::delete('/topics/{topic}', [TopicController::class, 'destroy']);
    Route::post('/topics/{id}/restore', [TopicController::class, 'restore']);

    // Study Schedules (Planner)
    Route::apiResource('schedules', StudyScheduleController::class)
        ->parameters(['schedules' => 'studySchedule']);

    // Study Sessions & Reliable Backend Timer
    Route::get('/study-sessions', [StudySessionController::class, 'index']);
    Route::get('/study-sessions/active', [StudySessionController::class, 'active']);
    Route::post('/study-sessions', [StudySessionController::class, 'store']);
    Route::get('/study-sessions/{studySession}', [StudySessionController::class, 'show']);
    Route::post('/study-sessions/{studySession}/pause', [StudySessionController::class, 'pause']);
    Route::post('/study-sessions/{studySession}/resume', [StudySessionController::class, 'resume']);
    Route::post('/study-sessions/{studySession}/stop', [StudySessionController::class, 'stop']);
    Route::put('/study-sessions/{studySession}/notes', [StudySessionController::class, 'updateNotes']);

    // Tasks
    Route::apiResource('tasks', TaskController::class);
    Route::post('/tasks/{task}/toggle', [TaskController::class, 'toggle']);

    // Goals & Consistency
    Route::get('/goals', [GoalController::class, 'show']);
    Route::put('/goals', [GoalController::class, 'update']);
    Route::get('/consistency', [GoalController::class, 'consistency']);

    // Notes & Tags
    Route::apiResource('notes', NoteController::class);
    Route::post('/notes/{note}/pin', [NoteController::class, 'togglePin']);
    Route::get('/tags', [TagController::class, 'index']);
    Route::post('/tags', [TagController::class, 'store']);
    Route::delete('/tags/{tag}', [TagController::class, 'destroy']);

    // Notifications & Preferences
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::delete('/notifications/{notification}', [NotificationController::class, 'destroy']);
    Route::get('/notification-preferences', [NotificationController::class, 'preferences']);
    Route::put('/notification-preferences', [NotificationController::class, 'updatePreferences']);

    // Achievements
    Route::get('/achievements', [AchievementController::class, 'index']);
});
