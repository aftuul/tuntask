<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class Task extends Model
{
    use HasFactory;

    public const PRIORITIES = ['rendah', 'sedang', 'tinggi'];

    public const STATUSES = ['belum_dimulai', 'sedang_dikerjakan', 'selesai'];

    /**
     * Atribut yang dapat diisi secara massal.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'user_id',
        'course_id',
        'title',
        'description',
        'deadline',
        'priority',
        'status',
        'progress',
    ];

    /**
     * Casting tipe atribut.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'deadline' => 'datetime',
            'progress' => 'integer',
        ];
    }

    /**
     * Pemilik tugas.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Mata kuliah terkait tugas ini.
     */
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    /**
     * Menghitung status keterlambatan secara dinamis berdasarkan waktu WIB (Asia/Jakarta).
     */
    public function getIsOverdueAttribute(): bool
    {
        if ($this->status === 'selesai' || $this->deadline === null) {
            return false;
        }

        $nowWib = Carbon::now('Asia/Jakarta');
        $deadlineWib = $this->deadline->copy()->setTimezone('Asia/Jakarta');

        return $nowWib->gt($deadlineWib);
    }

    /**
     * Scope untuk membatasi query berdasarkan pemilik tugas.
     */
    public function scopeOwnedBy(Builder $query, int $userId): Builder
    {
        return $query->where('user_id', $userId);
    }

    /**
     * Scope untuk tugas yang terlambat menurut waktu WIB.
     */
    public function scopeOverdue(Builder $query): Builder
    {
        return $query
            ->where('status', '!=', 'selesai')
            ->where('deadline', '<', Carbon::now('Asia/Jakarta'));
    }
}
