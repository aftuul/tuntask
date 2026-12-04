<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class JoinTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'invite_code' => ['required', 'string', 'size:6'],
        ];
    }

    public function messages(): array
    {
        return [
            'invite_code.required' => 'Kode undangan wajib diisi.',
            'invite_code.size' => 'Kode undangan harus terdiri dari 6 karakter.',
        ];
    }
}
