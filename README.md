# StudyFlow

**Plan Smarter. Study Consistently. Grow Every Day.**

StudyFlow is a multi-user study management and productivity SaaS platform built with **React 19 + Vite 8 + Bootstrap 5.3.3** on the frontend and **Laravel 12 + Sanctum + MariaDB 10.4** on the backend.

## Architecture Overview

- `backend/` — Laravel 12 REST API using **Sanctum cookie-based SPA authentication**, Eloquent ORM, Authorization Policies (`app/Policies`), Service Layer (`app/Services`), and API Resources (`app/Http/Resources`).
- `frontend/` — React 19 SPA with lazy-loaded React Router routes, Bootstrap 5.3.3 + custom CSS light/dark theme tokens (`src/styles/theme.css`), Axios CSRF-aware API client (`src/api/client.js`), Chart.js visualizations, and XSS-safe Markdown notes via `react-markdown`.
- Dev proxy in `frontend/vite.config.js` forwards `/api`, `/sanctum`, and `/storage` to `http://127.0.0.1:8000` so cookies stay same-origin during local development.

## Implemented Modules (15/15)

1. **Authentication & User Management** — Register, login, logout, remember me, forgot/reset password, email verification, profile editing, avatar upload, password change, account deletion.
2. **Dashboard** — Real database KPIs, weekly hours bar chart, subject distribution doughnut chart, active subjects progress, today's schedule, pending tasks.
3. **Subjects** — CRUD, colors, icons, status, soft-delete & restore, active-name uniqueness per user, study time totals.
4. **Topics** — CRUD, priorities, statuses (`not_started`, `in_progress`, `completed`), completion %, estimated vs actual minutes, soft-delete & restore.
5. **Study Planner** — Daily/weekly/monthly schedule views, reschedule/cancel/complete actions, reminder lead time, launch timer directly from a scheduled block.
6. **Study Timer & Sessions** — Server-authoritative UTC timestamps with `study_session_pauses` ledger, single-active-session DB transaction lock (`409` on conflict), stopwatch/countdown/Pomodoro modes, refresh & multi-tab sync.
7. **Tasks** — CRUD, subject/topic association, priorities, due dates, overdue detection, search & filters, completion toggle.
8. **Daily & Weekly Goals** — Effective-dated `daily_goals` table preserves historical goal targets whenever targets change.
9. **Consistency & Streaks** — Current/longest streak, weekly/monthly %, missed days, weighted consistency score, 91-day heatmap, consistent vs cramming comparison.
10. **Analytics & Reports** — Daily/weekly/monthly/yearly totals, daily trend, planned vs actual, subject distribution, weekday & hourly productivity charts.
11. **Notes & Learning Journal** — Markdown editor with XSS-safe `react-markdown` preview, pinning, custom tags, search & filtering, subject/topic/session links.
12. **Calendar & Activity History** — Interactive monthly grid with day-level inspector for sessions, schedules, task deadlines, and daily goal status.
13. **Notifications & Reminders** — In-app notification center, unread badge, mark read/all read, schedule & task deadline reminder generation, preferences.
14. **Achievements & Gamification** — Seeded milestone catalog (`AchievementSeeder`) evaluated idempotently on sessions/topics/tasks with unlock notifications.
15. **Settings & Data Export** — Light/dark theme, timezone, week start, preferred study days, Pomodoro intervals, qualifying streak minutes, JSON data export, account deletion.

## Local Setup (Windows + XAMPP)

1. **Start MySQL** in XAMPP Control Panel (`127.0.0.1:3306`, database `studyflow_db`).
2. **Backend** (`C:\studyFlow\backend`):
   ```powershell
   composer install
   php artisan migrate
   php artisan db:seed
   php artisan storage:link
   php artisan serve --port=8000
   ```
   > Local dev keeps `MAIL_MAILER=log`, so password reset and email verification links are written to `backend/storage/logs/laravel.log`.
3. **Frontend** (`C:\studyFlow\frontend`):
   ```powershell
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

## API Endpoint Summary

All routes under `/api` (except public auth endpoints) require `auth:sanctum` SPA session authentication.

- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/email/verify/{id}/{hash}`, `POST /auth/email/verification-notification`
- **Profile & Settings**: `PUT /profile`, `POST /profile/avatar`, `PUT /profile/password`, `DELETE /profile`, `PUT /settings`, `GET /export`
- **Insights**: `GET /dashboard`, `GET /analytics?days=30`, `GET /calendar?from=YYYY-MM-DD&to=YYYY-MM-DD`
- **Subjects & Topics**: `GET/POST /subjects`, `GET/PUT/DELETE /subjects/{subject}`, `POST /subjects/{id}/restore`, `GET /subjects/{subject}/topics`, `GET/POST /topics`, `GET/PUT/DELETE /topics/{topic}`, `POST /topics/{id}/restore`
- **Planner & Timer**: `apiResource /schedules`, `GET/POST /study-sessions`, `GET /study-sessions/active`, `GET /study-sessions/{id}`, `POST /study-sessions/{id}/{pause|resume|stop}`, `PUT /study-sessions/{id}/notes`
- **Productivity**: `apiResource /tasks`, `POST /tasks/{task}/toggle`, `GET/PUT /goals`, `GET /consistency?days=91`
- **Journal & Engagement**: `apiResource /notes`, `POST /notes/{note}/pin`, `GET/POST /tags`, `DELETE /tags/{tag}`, `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all`, `DELETE /notifications/{id}`, `GET/PUT /notification-preferences`, `GET /achievements`

## Security Highlights

- All user-owned resources enforce Laravel Policies (`$user->id === $record->user_id`) and `OwnershipService` checks so cross-user ID spoofing returns `403`/`422`.
- Auth routes are rate-limited (`throttle:10,1` / `throttle:6,1`).
- Study timer concurrency is locked inside `DB::transaction()` with `lockForUpdate()`.
- Historical study records are preserved via `nullOnDelete()` foreign keys on `study_sessions`, `study_schedules`, `tasks`, and `notes`.
- Markdown notes render safely through `react-markdown` with no raw HTML injection.

## Running Tests & Production Build

```powershell
# Backend tests (SQLite :memory:)
cd C:\studyFlow\backend
php artisan test

# Frontend lint & production build
cd C:\studyFlow\frontend
npm.cmd run lint
npm.cmd run build
```

## Production Deployment Checklist

- Set `APP_ENV=production`, `APP_DEBUG=false`, strong `APP_KEY`, real SMTP `MAIL_*` credentials, and HTTPS `APP_URL` / `FRONTEND_URL` / `SANCTUM_STATEFUL_DOMAINS` / `SESSION_DOMAIN`.
- Set `SESSION_SECURE_COOKIE=true` over HTTPS.
- Run `composer install --no-dev --optimize-autoloader`, `php artisan migrate --force`, `php artisan db:seed --force`, `php artisan config:cache`, `php artisan route:cache`, and `npm run build` (serve `frontend/dist` behind Nginx/Apache with reverse proxy to Laravel).
- Schedule `php artisan queue:work` if switching `MAIL_MAILER` / reminders to queued jobs.
