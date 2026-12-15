<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('study_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('topic_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('schedule_id')->nullable()->constrained('study_schedules')->nullOnDelete();
            $table->string('mode', 20)->default('stopwatch');
            $table->string('status', 20)->default('running');
            $table->date('study_date');
            $table->dateTime('started_at');
            $table->dateTime('ended_at')->nullable();
            $table->unsignedInteger('planned_seconds')->nullable();
            $table->unsignedInteger('paused_seconds')->default(0);
            $table->unsignedInteger('actual_seconds')->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'study_date', 'status'], 'sessions_user_date_status_idx');
            $table->index(['user_id', 'subject_id', 'study_date'], 'sessions_user_subject_date_idx');
            $table->index(['user_id', 'started_at'], 'sessions_user_started_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('study_sessions');
    }
};
