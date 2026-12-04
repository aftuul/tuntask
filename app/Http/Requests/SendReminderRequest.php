<?php

namespace App\Http\Requests;

use App\Models\Reminder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SendReminderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'recipient_id' => ['required', 'integer', 'exists:users,id'],
            'channel' => ['required', Rule::in(Reminder::CHANNELS)],
            'message' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'recipient_id.required' => 'Penerima pengingat wajib dipilih.',
            'recipient_id.exists' => 'Penerima pengingat tidak ditemukan.',
            'channel.required' => 'Saluran pengingat wajib dipilih.',
            'channel.in' => 'Saluran pengingat harus bernilai in_app, email, atau whatsapp.',
        ];
    }
}
