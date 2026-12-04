<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Atribut yang dapat diisi secara massal.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'password',
        'xp',
        'current_streak',
        'longest_streak',
        'last_productive_date',
    ];

    /**
     * Atribut yang disembunyikan saat serialisasi.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Casting tipe atribut.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'xp' => 'integer',
            'current_streak' => 'integer',
            'longest_streak' => 'integer',
            'last_productive_date' => 'date:Y-m-d',
        ];
    }

    /**
     * Log XP milik pengguna.
     */
    public function xpLogs(): HasMany
    {
        return $this->hasMany(XpLog::class);
    }

    /**
     * Keanggotaan tugas kelompok.
     */
    public function taskMemberships(): HasMany
    {
        return $this->hasMany(TaskMember::class);
    }

    /**
     * Pengingat masuk yang diterima pengguna.
     */
    public function receivedReminders(): HasMany
    {
        return $this->hasMany(Reminder::class, 'recipient_id');
    }

    /**
     * Mengonversi nomor HP lokal (0812...) ke format internasional WhatsApp (62812...).
     */
    public function normalizedWhatsappNumber(): ?string
    {
        if (! $this->phone) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $this->phone);
        if (! $digits) {
            return null;
        }

        if (str_starts_with($digits, '0')) {
            return '62' . substr($digits, 1);
        }

        return $digits;
    }

    /**
     * Relasi satu-ke-banyak ke mata kuliah milik pengguna.
     */
    public function courses(): HasMany
    {
        return $this->hasMany(Course::class);
    }

    /**
     * Relasi satu-ke-banyak ke tugas milik pengguna.
     */
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }
}
