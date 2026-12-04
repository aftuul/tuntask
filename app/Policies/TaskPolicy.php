<?php

namespace App\Policies;

use App\Models\Task;
use App\Models\User;

class TaskPolicy
{
    /**
     * Pemilik maupun anggota kelompok dapat melihat detail tugas.
     */
    public function view(User $user, Task $task): bool
    {
        return $this->isParticipant($user, $task);
    }

    /**
     * Hanya pemilik/ketua yang dapat mengubah detail utama tugas (judul, deadline, prioritas, dll).
     */
    public function update(User $user, Task $task): bool
    {
        return $task->user_id === $user->id;
    }

    /**
     * Pemilik maupun anggota dapat memperbarui progres (atau sub-tugas miliknya).
     */
    public function updateProgress(User $user, Task $task): bool
    {
        return $this->isParticipant($user, $task);
    }

    /**
     * Hanya pemilik/ketua yang dapat menghapus tugas.
     */
    public function delete(User $user, Task $task): bool
    {
        return $task->user_id === $user->id;
    }

    /**
     * Hanya pemilik/ketua yang dapat mengelola anggota kelompok & kode undangan.
     */
    public function manageMembers(User $user, Task $task): bool
    {
        return $task->user_id === $user->id;
    }

    /**
     * Pemilik atau anggota kelompok dapat mengirim pengingat ke rekan satu tugas.
     */
    public function remind(User $user, Task $task): bool
    {
        return $this->isParticipant($user, $task);
    }

    private function isParticipant(User $user, Task $task): bool
    {
        if ($task->user_id === $user->id) {
            return true;
        }

        return $task->members()->where('user_id', $user->id)->exists();
    }
}
