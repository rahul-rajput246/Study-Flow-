<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('avatar_path', 255)->nullable()->after('password');
            $table->string('timezone', 64)->default('UTC')->after('avatar_path');
            $table->string('theme', 10)->default('light')->after('timezone');
            $table->unsignedTinyInteger('week_starts_on')->default(1)->after('theme');
            $table->json('preferred_study_days')->nullable()->after('week_starts_on');
            $table->unsignedSmallInteger('qualifying_day_minutes')->default(20)->after('preferred_study_days');
            $table->unsignedSmallInteger('pomodoro_focus_minutes')->default(25)->after('qualifying_day_minutes');
            $table->unsignedSmallInteger('pomodoro_short_break_minutes')->default(5)->after('pomodoro_focus_minutes');
            $table->unsignedSmallInteger('pomodoro_long_break_minutes')->default(15)->after('pomodoro_short_break_minutes');
            $table->unsignedTinyInteger('pomodoro_cycles_before_long')->default(4)->after('pomodoro_long_break_minutes');
            $table->unsignedBigInteger('active_study_session_id')->nullable()->after('pomodoro_cycles_before_long');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'avatar_path',
                'timezone',
                'theme',
                'week_starts_on',
                'preferred_study_days',
                'qualifying_day_minutes',
                'pomodoro_focus_minutes',
                'pomodoro_short_break_minutes',
                'pomodoro_long_break_minutes',
                'pomodoro_cycles_before_long',
                'active_study_session_id',
            ]);
        });
    }
};
