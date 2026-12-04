<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('xp_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();
            $table->foreignId('task_id')
                ->nullable()
                ->constrained('tasks')
                ->cascadeOnUpdate()
                ->nullOnDelete();
            $table->enum('action_type', ['task_completed', 'progress_update', 'task_created']);
            $table->unsignedInteger('xp_amount')->default(0);
            $table->date('logged_date');
            $table->timestamps();

            $table->index(['user_id', 'action_type', 'logged_date']);
            $table->index(['user_id', 'task_id', 'action_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('xp_logs');
    }
};
