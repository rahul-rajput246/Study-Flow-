<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subjects', function (Blueprint $table) {
            $table->string('icon', 50)->nullable()->default('bi-book')->after('color');
            $table->string('status', 20)->default('active')->after('icon');

            $table->index(['user_id', 'deleted_at'], 'subjects_user_deleted_idx');
            $table->index(['user_id', 'status'], 'subjects_user_status_idx');
        });
    }

    public function down(): void
    {
        Schema::table('subjects', function (Blueprint $table) {
            $table->dropIndex('subjects_user_deleted_idx');
            $table->dropIndex('subjects_user_status_idx');
            $table->dropColumn(['icon', 'status']);
        });
    }
};
