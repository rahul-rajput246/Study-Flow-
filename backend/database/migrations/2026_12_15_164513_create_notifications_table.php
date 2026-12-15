<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 50);
            $table->string('title', 180);
            $table->text('body')->nullable();
            $table->string('related_type', 60)->nullable();
            $table->unsignedBigInteger('related_id')->nullable();
            $table->dateTime('read_at')->nullable();
            $table->string('sent_via', 20)->default('in_app');
            $table->timestamps();

            $table->index(['user_id', 'read_at', 'created_at'], 'notifications_user_read_idx');
            $table->index(['related_type', 'related_id'], 'notifications_related_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
