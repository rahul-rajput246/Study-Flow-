<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_goals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('effective_from');
            $table->unsignedSmallInteger('daily_minutes_target')->default(120);
            $table->unsignedSmallInteger('weekly_minutes_target')->default(840);
            $table->unsignedTinyInteger('daily_sessions_target')->default(2);
            $table->unsignedTinyInteger('daily_topics_target')->default(1);
            $table->unsignedTinyInteger('daily_tasks_target')->default(3);
            $table->unsignedSmallInteger('qualifying_day_minutes')->default(20);
            $table->timestamps();

            $table->unique(['user_id', 'effective_from'], 'daily_goals_user_effective_uq');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_goals');
    }
};
