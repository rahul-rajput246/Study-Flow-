<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('topic_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->dateTime('due_at')->nullable();
            $table->date('due_date')->nullable();
            $table->string('priority', 15)->default('medium');
            $table->string('status', 20)->default('pending');
            $table->dateTime('completed_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'status', 'due_date', 'deleted_at'], 'tasks_user_status_due_idx');
            $table->index(['user_id', 'priority', 'status'], 'tasks_user_priority_status_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
