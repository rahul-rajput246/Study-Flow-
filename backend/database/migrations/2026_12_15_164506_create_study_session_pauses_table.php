<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('study_session_pauses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('session_id')->constrained('study_sessions')->cascadeOnDelete();
            $table->dateTime('paused_at');
            $table->dateTime('resumed_at')->nullable();
            $table->unsignedInteger('duration_seconds')->default(0);
            $table->timestamps();

            $table->index(['session_id', 'resumed_at'], 'session_pauses_open_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('study_session_pauses');
    }
};
