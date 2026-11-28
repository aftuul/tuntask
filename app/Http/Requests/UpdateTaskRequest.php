<?php

namespace App\Http\Requests;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'course_id' => [
                'required',
                'integer',
                Rule::exists('courses', 'id')->where(function ($query) {
                    $query->where('user_id', $this->user()->id);
                }),
            ],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'deadline' => ['required', 'date'],
            'priority' => ['required', Rule::in(Task::PRIORITIES)],
        ];
    }

    public function messages(): array
    {
        return [
            'course_id.required' => 'Mata kuliah wajib dipilih.',
            'course_id.integer' => 'ID mata kuliah harus berupa angka.',
            'course_id.exists' => 'Mata kuliah tidak ditemukan atau bukan milik akun Anda.',
            'title.required' => 'Judul tugas wajib diisi.',
            'title.max' => 'Judul tugas maksimal 255 karakter.',
            'deadline.required' => 'Tenggat waktu wajib diisi.',
            'deadline.date' => 'Format tenggat waktu tidak valid.',
            'priority.required' => 'Tingkat prioritas wajib dipilih.',
            'priority.in' => 'Tingkat prioritas harus bernilai rendah, sedang, atau tinggi.',
        ];
    }
}
