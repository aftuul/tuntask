<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreSubtaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'assignee_id' => ['nullable', 'integer', 'exists:users,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Judul sub-tugas wajib diisi.',
            'title.max' => 'Judul sub-tugas maksimal 255 karakter.',
            'assignee_id.exists' => 'Anggota yang dipilih tidak ditemukan.',
        ];
    }
}
