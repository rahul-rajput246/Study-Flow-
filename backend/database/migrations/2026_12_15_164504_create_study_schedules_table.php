<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('study_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('topic_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 180);
            $table->date('scheduled_date');
            $table->dateTime('start_at');
            $table->dateTime('end_at');
            $table->unsignedSmallInteger('planned_minutes');
            $table->string('priority', 15)->default('medium');
            $table->string('status', 20)->default('planned');
            $table->unsignedSmallInteger('reminder_minutes_before')->nullable()->default(15);
            $table->dateTime('reminder_sent_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'scheduled_date', 'status'], 'schedules_user_date_status_idx');
            $table->index(['status', 'reminder_sent_at', 'start_at'], 'schedules_reminder_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('study_schedules');
    }
};
