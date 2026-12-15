<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:180', Rule::unique('users', 'email')->ignore($user->id)],
        ]);

        $emailChanged = strtolower($data['email']) !== $user->email;
        $user->name = $data['name'];
        $user->email = strtolower($data['email']);
        if ($emailChanged) {
            $user->email_verified_at = null;
        }
        $user->save();

        return response()->json([
            'message' => 'Profile updated.',
            'data' => new UserResource($user),
        ]);
    }

    public function uploadAvatar(Request $request): JsonResponse
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $user = $request->user();
        if ($user->avatar_path) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars', 'public');
        $user->update(['avatar_path' => $path]);

        return response()->json([
            'message' => 'Profile photo updated.',
            'data' => new UserResource($user),
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', PasswordRule::min(8)],
        ]);

        if (!Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Current password is incorrect.'],
            ]);
        }

        $user->update(['password' => $data['password']]);

        return response()->json(['message' => 'Password changed successfully.']);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $data = $request->validate([
            'theme' => ['sometimes', Rule::in(['light', 'dark'])],
            'timezone' => ['sometimes', 'string', 'timezone:all'],
            'week_starts_on' => ['sometimes', 'integer', Rule::in([0, 1])],
            'preferred_study_days' => ['sometimes', 'array'],
            'preferred_study_days.*' => ['integer', 'between:0,6'],
            'qualifying_day_minutes' => ['sometimes', 'integer', 'between:5,240'],
            'pomodoro_focus_minutes' => ['sometimes', 'integer', 'between:10,120'],
            'pomodoro_short_break_minutes' => ['sometimes', 'integer', 'between:1,30'],
            'pomodoro_long_break_minutes' => ['sometimes', 'integer', 'between:5,60'],
            'pomodoro_cycles_before_long' => ['sometimes', 'integer', 'between:2,8'],
        ]);

        $user = $request->user();
        $user->update($data);

        return response()->json([
            'message' => 'Settings saved.',
            'data' => new UserResource($user->fresh()),
        ]);
    }

    public function deleteAccount(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'password' => ['required', 'string'],
        ]);

        if (!Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'password' => ['Password is incorrect.'],
            ]);
        }

        if ($user->avatar_path) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        Auth::guard('web')->logout();
        $user->delete();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => 'Account permanently deleted.']);
    }

    public function exportData(Request $request): JsonResponse
    {
        $user = $request->user();
        $payload = [
            'exported_at' => now('UTC')->toISOString(),
            'user' => new UserResource($user),
            'subjects' => $user->subjects()->withTrashed()->get(),
            'topics' => $user->topics()->withTrashed()->get(),
            'study_schedules' => $user->studySchedules()->withTrashed()->get(),
            'study_sessions' => $user->studySessions()->with('pauses')->get(),
            'tasks' => $user->tasks()->withTrashed()->get(),
            'daily_goals' => $user->dailyGoals()->orderByDesc('effective_from')->get(),
            'notes' => $user->notes()->with('tags')->withTrashed()->get(),
            'achievements' => $user->userAchievements()->with('achievement')->get(),
        ];

        return response()->json(['data' => $payload]);
    }
}
