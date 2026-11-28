<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\User;

class CoursePolicy
{
    /**
     * Hanya pemilik yang dapat melihat detail mata kuliah.
     */
    public function view(User $user, Course $course): bool
    {
        return $course->user_id === $user->id;
    }

    /**
     * Hanya pemilik yang dapat memperbarui mata kuliah.
     */
    public function update(User $user, Course $course): bool
    {
        return $course->user_id === $user->id;
    }

    /**
     * Hanya pemilik yang dapat menghapus mata kuliah.
     */
    public function delete(User $user, Course $course): bool
    {
        return $course->user_id === $user->id;
    }
}
