<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;

Route::get('/', function () {
    $dbConnected = false;
    $dbVersion = '—';
    $dbDriver = DB::getDriverName();
    $dbName = DB::connection()->getDatabaseName();
    $trackedTables = [
        'users',
        'subjects',
        'topics',
        'study_schedules',
        'study_sessions',
        'tasks',
        'daily_goals',
        'notes',
        'notifications',
        'achievements',
    ];
    $tableCounts = array_fill_keys($trackedTables, 0);

    try {
        DB::connection()->getPdo();
        $dbConnected = true;
        if ($dbDriver === 'mysql') {
            $ver = DB::selectOne('SELECT VERSION() AS v');
            $dbVersion = $ver?->v ?? 'MariaDB/MySQL';
        } else {
            $dbVersion = $dbDriver;
        }
        foreach ($trackedTables as $t) {
            $tableCounts[$t] = Schema::hasTable($t) ? DB::table($t)->count() : 0;
        }
    } catch (Throwable) {
        $dbConnected = false;
    }

    $apiRouteCount = collect(Route::getRoutes())
        ->filter(fn ($r) => str_starts_with($r->uri(), 'api/'))
        ->count();

    $endpointGroups = [
        [
            'title' => 'Authentication & Profile',
            'auth' => 'Public / Sanctum',
            'routes' => [
                ['method' => 'POST', 'path' => '/api/auth/register', 'desc' => 'Register account'],
                ['method' => 'POST', 'path' => '/api/auth/login', 'desc' => 'SPA cookie login'],
                ['method' => 'POST', 'path' => '/api/auth/logout', 'desc' => 'End session'],
                ['method' => 'GET', 'path' => '/api/auth/me', 'desc' => 'Active user profile'],
                ['method' => 'PUT', 'path' => '/api/settings', 'desc' => 'Theme, TZ & Pomodoro'],
                ['method' => 'GET', 'path' => '/api/export', 'desc' => 'Full JSON archive'],
            ],
        ],
        [
            'title' => 'Subjects & Topics',
            'auth' => 'auth:sanctum',
            'routes' => [
                ['method' => 'GET', 'path' => '/api/subjects', 'desc' => 'List + progress'],
                ['method' => 'POST', 'path' => '/api/subjects', 'desc' => 'Create subject'],
                ['method' => 'DELETE', 'path' => '/api/subjects/{id}', 'desc' => 'Soft delete'],
                ['method' => 'POST', 'path' => '/api/subjects/{id}/restore', 'desc' => 'Restore subject'],
                ['method' => 'GET', 'path' => '/api/topics', 'desc' => 'Filter topics'],
                ['method' => 'PUT', 'path' => '/api/topics/{id}', 'desc' => 'Update status/%'],
            ],
        ],
        [
            'title' => 'Planner & Reliable Timer',
            'auth' => 'auth:sanctum',
            'routes' => [
                ['method' => 'GET', 'path' => '/api/schedules', 'desc' => 'Date range plans'],
                ['method' => 'POST', 'path' => '/api/schedules', 'desc' => 'Schedule block'],
                ['method' => 'GET', 'path' => '/api/study-sessions/active', 'desc' => 'Live timer sync'],
                ['method' => 'POST', 'path' => '/api/study-sessions', 'desc' => 'Start (409 lock)'],
                ['method' => 'POST', 'path' => '/api/study-sessions/{id}/pause', 'desc' => 'Log pause'],
                ['method' => 'POST', 'path' => '/api/study-sessions/{id}/stop', 'desc' => 'Finalize duration'],
            ],
        ],
        [
            'title' => 'Tasks, Goals & Analytics',
            'auth' => 'auth:sanctum',
            'routes' => [
                ['method' => 'GET', 'path' => '/api/dashboard', 'desc' => 'All KPIs + charts'],
                ['method' => 'GET', 'path' => '/api/analytics', 'desc' => '14D–1Y metrics'],
                ['method' => 'GET', 'path' => '/api/tasks', 'desc' => 'Search & overdue'],
                ['method' => 'POST', 'path' => '/api/tasks/{id}/toggle', 'desc' => 'Complete toggle'],
                ['method' => 'PUT', 'path' => '/api/goals', 'desc' => 'Versioned targets'],
                ['method' => 'GET', 'path' => '/api/consistency', 'desc' => 'Streaks & heatmap'],
            ],
        ],
        [
            'title' => 'Journal, Calendar & Engagement',
            'auth' => 'auth:sanctum',
            'routes' => [
                ['method' => 'GET', 'path' => '/api/notes', 'desc' => 'Pinned & tagged'],
                ['method' => 'POST', 'path' => '/api/notes/{id}/pin', 'desc' => 'Toggle pin'],
                ['method' => 'GET', 'path' => '/api/calendar', 'desc' => 'Unified activity'],
                ['method' => 'GET', 'path' => '/api/notifications', 'desc' => 'In-app reminders'],
                ['method' => 'PUT', 'path' => '/api/notification-preferences', 'desc' => 'Reminder rules'],
                ['method' => 'GET', 'path' => '/api/achievements', 'desc' => 'Milestone badges'],
            ],
        ],
    ];

    return view('status', [
        'frontendUrl' => config('app.frontend_url', 'http://localhost:5173'),
        'dbConnected' => $dbConnected,
        'dbDriver' => strtoupper($dbDriver),
        'dbVersion' => $dbVersion,
        'dbName' => $dbName,
        'phpVersion' => PHP_VERSION,
        'laravelVersion' => app()->version(),
        'appEnv' => config('app.env'),
        'appTimezone' => config('app.timezone'),
        'apiRouteCount' => $apiRouteCount,
        'tableCounts' => $tableCounts,
        'endpointGroups' => $endpointGroups,
    ]);
});
