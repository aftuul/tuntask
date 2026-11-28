<?php

namespace Database\Factories;

use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    protected $model = Task::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $status = fake()->randomElement(Task::STATUSES);
        $progress = match ($status) {
            'belum_dimulai' => 0,
            'sedang_dikerjakan' => fake()->numberBetween(10, 90),
            'selesai' => 100,
        };

        return [
            'user_id' => User::factory(),
            'course_id' => Course::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->optional()->paragraph(),
            'deadline' => Carbon::now('Asia/Jakarta')->addDays(fake()->numberBetween(-5, 14))->setTime(23, 59, 0),
            'priority' => fake()->randomElement(Task::PRIORITIES),
            'status' => $status,
            'progress' => $progress,
        ];
    }
}
