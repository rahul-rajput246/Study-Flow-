<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->boolean('in_app_enabled')->default(true);
            $table->boolean('email_enabled')->default(false);
            $table->boolean('schedule_reminders')->default(true);
            $table->boolean('task_due_reminders')->default(true);
            $table->boolean('daily_goal_reminders')->default(true);
            $table->unsignedSmallInteger('reminder_lead_minutes')->default(15);
            $table->string('daily_reminder_time', 5)->default('20:00');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_preferences');
    }
};
