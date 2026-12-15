<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('topic_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('study_session_id')->nullable()->constrained('study_sessions')->nullOnDelete();
            $table->string('title', 200);
            $table->longText('content');
            $table->boolean('is_pinned')->default(false);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'is_pinned', 'updated_at'], 'notes_user_pinned_updated_idx');
            $table->index(['user_id', 'subject_id', 'deleted_at'], 'notes_user_subject_deleted_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notes');
    }
};
