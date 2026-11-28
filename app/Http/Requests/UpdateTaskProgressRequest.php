<?php

namespace App\Http\Requests;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateTaskProgressRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in(Task::STATUSES)],
            'progress' => ['required', 'integer', 'min:0', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'status.required' => 'Status tugas wajib diisi.',
            'status.in' => 'Status tugas harus bernilai belum_dimulai, sedang_dikerjakan, atau selesai.',
            'progress.required' => 'Persentase progres wajib diisi.',
            'progress.integer' => 'Persentase progres harus berupa bilangan bulat.',
            'progress.min' => 'Persentase progres minimal 0.',
            'progress.max' => 'Persentase progres maksimal 100.',
        ];
    }

    /**
     * Validasi konsistensi aturan bisnis antara status dan progres.
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $status = $this->input('status');
                $progress = (int) $this->input('progress');

                if ($status === 'belum_dimulai' && $progress !== 0) {
                    $validator->errors()->add('progress', 'Progres harus tepat 0% untuk status belum_dimulai.');
                }

                if ($status === 'sedang_dikerjakan' && ($progress < 1 || $progress > 99)) {
                    $validator->errors()->add('progress', 'Progres harus antara 1% hingga 99% untuk status sedang_dikerjakan.');
                }

                if ($status === 'selesai' && $progress !== 100) {
                    $validator->errors()->add('progress', 'Progres harus tepat 100% untuk status selesai.');
                }
            },
        ];
    }
}
