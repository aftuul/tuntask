<?php

namespace App\Http\Requests;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TaskFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'course_id' => ['nullable', 'integer'],
            'priority' => ['nullable', Rule::in(Task::PRIORITIES)],
            'status' => ['nullable', Rule::in(Task::STATUSES)],
            'deadline_from' => ['nullable', 'date'],
            'deadline_to' => ['nullable', 'date'],
            'search' => ['nullable', 'string', 'max:255'],
            'overdue' => ['nullable', 'boolean'],
            'sort_by' => ['nullable', Rule::in(['deadline', 'priority'])],
            'sort_order' => ['nullable', Rule::in(['asc', 'desc'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'course_id.integer' => 'Parameter course_id harus berupa angka.',
            'priority.in' => 'Filter prioritas harus bernilai rendah, sedang, atau tinggi.',
            'status.in' => 'Filter status harus bernilai belum_dimulai, sedang_dikerjakan, atau selesai.',
            'deadline_from.date' => 'Format tanggal deadline_from tidak valid.',
            'deadline_to.date' => 'Format tanggal deadline_to tidak valid.',
            'sort_by.in' => 'Parameter sort_by hanya mendukung deadline atau priority.',
            'sort_order.in' => 'Parameter sort_order hanya mendukung asc atau desc.',
            'per_page.max' => 'Parameter per_page maksimal 100 data per halaman.',
        ];
    }
}
