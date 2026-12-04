<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSubtaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'assignee_id' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'progress' => ['sometimes', 'required', 'integer', 'min:0', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Judul sub-tugas wajib diisi.',
            'progress.integer' => 'Progres sub-tugas harus berupa bilangan bulat.',
            'progress.min' => 'Progres sub-tugas minimal 0%.',
            'progress.max' => 'Progres sub-tugas maksimal 100%.',
        ];
    }
}
