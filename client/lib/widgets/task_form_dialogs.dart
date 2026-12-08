import 'package:flutter/material.dart';
import '../models/course_model.dart';
import '../models/task_model.dart';

class TaskFormResult {
  final String title;
  final String? description;
  final int? courseId;
  final String priority;
  final String status;
  final int progress;
  final String? deadline;

  const TaskFormResult({
    required this.title,
    this.description,
    this.courseId,
    required this.priority,
    required this.status,
    required this.progress,
    this.deadline,
  });

  Map<String, dynamic> toPayload() {
    return {
      'title': title,
      'description': (description == null || description!.isEmpty) ? null : description,
      'course_id': courseId,
      'priority': priority,
      'status': status,
      'progress': progress,
      'deadline': (deadline == null || deadline!.isEmpty) ? null : deadline,
    };
  }
}

Future<TaskFormResult?> showTaskFormDialog({
  required BuildContext context,
  required List<CourseModel> courses,
  TaskModel? initialTask,
  Future>?> Function(TaskFormResult result)? onSubmit,
}) {
  return showDialog<TaskFormResult>(
    context: context,
    barrierDismissible: false,
    builder: (ctx) => _TaskFormDialogBody(
      courses: courses,
      initialTask: initialTask,
      onSubmit: onSubmit,
    ),
  );
}

class _TaskFormDialogBody extends StatefulWidget {
  final List<CourseModel> courses;
  final TaskModel? initialTask;
  final Future>?> Function(TaskFormResult result)?
      onSubmit;

  const _TaskFormDialogBody({
    required this.courses,
    this.initialTask,
    this.onSubmit,
  });

  @override
  State<_TaskFormDialogBody> createState() => _TaskFormDialogBodyState();
}

class _TaskFormDialogBodyState extends State<_TaskFormDialogBody> {
  late final TextEditingController _titleController;
  late final TextEditingController _descController;
  late final TextEditingController _progressController;
  late final TextEditingController _deadlineController;

  int? _selectedCourseId;
  late String _priority;
  late String _status;
  bool _submitting = false;
  String? _generalError;
  Map<String, List<String>> _fieldErrors = const {};

  @override
  void initState() {
    super.initState();
    final t = widget.initialTask;
    _titleController = TextEditingController(text: t?.title ?? '');
    _descController = TextEditingController(text: t?.description ?? '');
    _progressController = TextEditingController(text: '${t?.progress ?? 0}');
    _deadlineController = TextEditingController(text: t?.deadline ?? '');
    _selectedCourseId = t?.courseId;
    _priority = t?.priority.isNotEmpty == true ? t!.priority : 'sedang';
    _status = t?.status.isNotEmpty == true ? t!.status : 'belum_dimulai';
  }

  @override
  void dispose() {
    _titleController.dispose();
    _descController.dispose();
    _progressController.dispose();
    _deadlineController.dispose();
    super.dispose();
  }

  String? _fieldError(String key) {
    final list = _fieldErrors[key];
    if (list == null || list.isEmpty) return null;
    return list.first;
  }

  void _clearFieldError(String key) {
    if (!_fieldErrors.containsKey(key) && _generalError == null) return;
    setState(() {
      if (_fieldErrors.containsKey(key)) {
        final next = Map<String, List<String>>.from(_fieldErrors)..remove(key);
        _fieldErrors = next;
      }
      _generalError = null;
    });
  }

  Future<void> _handleSave() async {
    final progressValue = int.tryParse(_progressController.text.trim()) ?? 0;
    final result = TaskFormResult(
      title: _titleController.text.trim(),
      description: _descController.text.trim().isEmpty
          ? null
          : _descController.text.trim(),
      courseId: _selectedCourseId,
      priority: _priority,
      status: _status,
      progress: progressValue,
      deadline: _deadlineController.text.trim().isEmpty
          ? null
          : _deadlineController.text.trim(),
    );

    if (widget.onSubmit == null) {
      Navigator.of(context).pop(result);
      return;
    }

    setState(() {
      _submitting = true;
      _generalError = null;
      _fieldErrors = const {};
    });

    final errors = await widget.onSubmit!(result);
    if (!mounted) return;

    if (errors == null || errors.isEmpty) {
      Navigator.of(context).pop(result);
      return;
    }

    setState(() {
      _submitting = false;
      _fieldErrors = errors;
      if (errors['_general']?.isNotEmpty == true) {
        _generalError = errors['_general']!.first;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final isEdit = widget.initialTask != null;

    return AlertDialog(
      title: Text(isEdit ? 'Edit Tugas' : 'Tambah Tugas'),
      content: SizedBox(
        width: 440,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_generalError != null) ...[
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.red.shade50,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: Colors.red.shade200),
                  ),
                  child: Text(
                    _generalError!,
                    style: TextStyle(color: Colors.red.shade800),
                  ),
                ),
                const SizedBox(height: 12),
              ],
              TextField(
                controller: _titleController,
                onChanged: (_) => _clearFieldError('title'),
                decoration: InputDecoration(
                  labelText: 'Judul Tugas',
                  border: const OutlineInputBorder(),
                  errorText: _fieldError('title'),
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<int?>(
                value: _selectedCourseId,
                decoration: InputDecoration(
                  labelText: 'Mata Kuliah',
                  border: const OutlineInputBorder(),
                  errorText: _fieldError('course_id'),
                ),
                items: [
                  const DropdownMenuItem<int?>(
                    value: null,
                    child: Text('Tanpa Mata Kuliah'),
                  ),
                  ...widget.courses.map(
                    (c) => DropdownMenuItem<int?>(
                      value: c.id,
                      child: Text(
                        c.name.isNotEmpty ? c.name : 'Mata Kuliah #${c.id}',
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ),
                ],
                onChanged: _submitting
                    ? null
                    : (val) {
                        setState(() => _selectedCourseId = val);
                        _clearFieldError('course_id');
                      },
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: _priority,
                decoration: InputDecoration(
                  labelText: 'Prioritas',
                  border: const OutlineInputBorder(),
                  errorText: _fieldError('priority'),
                ),
                items: const [
                  DropdownMenuItem(value: 'rendah', child: Text('Rendah')),
                  DropdownMenuItem(value: 'sedang', child: Text('Sedang')),
                  DropdownMenuItem(value: 'tinggi', child: Text('Tinggi')),
                ],
                onChanged: _submitting
                    ? null
                    : (val) {
                        if (val != null) setState(() => _priority = val);
                        _clearFieldError('priority');
                      },
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: _status,
                decoration: InputDecoration(
                  labelText: 'Status',
                  border: const OutlineInputBorder(),
                  errorText: _fieldError('status'),
                ),
                items: const [
                  DropdownMenuItem(
                    value: 'belum_dimulai',
                    child: Text('Belum Dimulai'),
                  ),
                  DropdownMenuItem(
                    value: 'sedang_dikerjakan',
                    child: Text('Sedang Dikerjakan'),
                  ),
                  DropdownMenuItem(value: 'selesai', child: Text('Selesai')),
                ],
                onChanged: _submitting
                    ? null
                    : (val) {
                        if (val != null) setState(() => _status = val);
                        _clearFieldError('status');
                      },
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _progressController,
                keyboardType: TextInputType.number,
                onChanged: (_) => _clearFieldError('progress'),
                decoration: InputDecoration(
                  labelText: 'Progres (0 - 100)',
                  border: const OutlineInputBorder(),
                  errorText: _fieldError('progress'),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _deadlineController,
                onChanged: (_) => _clearFieldError('deadline'),
                decoration: InputDecoration(
                  labelText: 'Tenggat (YYYY-MM-DD atau ISO)',
                  border: const OutlineInputBorder(),
                  errorText: _fieldError('deadline'),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _descController,
                maxLines: 3,
                onChanged: (_) => _clearFieldError('description'),
                decoration: InputDecoration(
                  labelText: 'Deskripsi (Opsional)',
                  border: const OutlineInputBorder(),
                  errorText: _fieldError('description'),
                ),
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: _submitting ? null : () => Navigator.of(context).pop(),
          child: const Text('Batal'),
        ),
        FilledButton(
          onPressed: _submitting ? null : _handleSave,
          child: _submitting
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('Simpan'),
        ),
      ],
    );
  }
}

Future<({int progress, String status})?> showProgressDialog({
  required BuildContext context,
  required TaskModel task,
  Future>?> Function(int progress, String status)?
      onSubmit,
}) {
  return showDialog<({int progress, String status})>(
    context: context,
    barrierDismissible: false,
    builder: (ctx) => _ProgressDialogBody(task: task, onSubmit: onSubmit),
  );
}

class _ProgressDialogBody extends StatefulWidget {
  final TaskModel task;
  final Future>?> Function(int progress, String status)?
      onSubmit;

  const _ProgressDialogBody({required this.task, this.onSubmit});

  @override
  State<_ProgressDialogBody> createState() => _ProgressDialogBodyState();
}

class _ProgressDialogBodyState extends State<_ProgressDialogBody> {
  late double _progressValue;
  late String _status;
  bool _submitting = false;
  String? _generalError;
  Map<String, List<String>> _fieldErrors = const {};

  @override
  void initState() {
    super.initState();
    _progressValue = widget.task.progress.clamp(0, 100).toDouble();
    _status = widget.task.status.isNotEmpty
        ? widget.task.status
        : 'sedang_dikerjakan';
  }

  String? _fieldError(String key) {
    final list = _fieldErrors[key];
    if (list == null || list.isEmpty) return null;
    return list.first;
  }

  Future<void> _save() async {
    final intProgress = _progressValue.round();
    if (widget.onSubmit == null) {
      Navigator.of(context).pop((progress: intProgress, status: _status));
      return;
    }

    setState(() {
      _submitting = true;
      _generalError = null;
      _fieldErrors = const {};
    });

    final errors = await widget.onSubmit!(intProgress, _status);
    if (!mounted) return;

    if (errors == null || errors.isEmpty) {
      Navigator.of(context).pop((progress: intProgress, status: _status));
      return;
    }

    setState(() {
      _submitting = false;
      _fieldErrors = errors;
      if (errors['_general']?.isNotEmpty == true) {
        _generalError = errors['_general']!.first;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Ubah Progres Tugas'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (_generalError != null) ...[
            Text(
              _generalError!,
              style: TextStyle(color: Colors.red.shade800),
            ),
            const SizedBox(height: 8),
          ],
          DropdownButtonFormField<String>(
            value: _status,
            decoration: InputDecoration(
              labelText: 'Status',
              border: const OutlineInputBorder(),
              errorText: _fieldError('status'),
            ),
            items: const [
              DropdownMenuItem(
                value: 'belum_dimulai',
                child: Text('Belum Dimulai'),
              ),
              DropdownMenuItem(
                value: 'sedang_dikerjakan',
                child: Text('Sedang Dikerjakan'),
              ),
              DropdownMenuItem(value: 'selesai', child: Text('Selesai')),
            ],
            onChanged: _submitting
                ? null
                : (val) {
                    if (val != null) setState(() => _status = val);
                  },
          ),
          const SizedBox(height: 14),
          Text('Progres: ${_progressValue.round()}%'),
          Slider(
            value: _progressValue,
            min: 0,
            max: 100,
            divisions: 20,
            label: '${_progressValue.round()}%',
            onChanged: _submitting
                ? null
                : (val) => setState(() => _progressValue = val),
          ),
          if (_fieldError('progress') != null)
            Text(
              _fieldError('progress')!,
              style: TextStyle(fontSize: 12, color: Colors.red.shade700),
            ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: _submitting ? null : () => Navigator.of(context).pop(),
          child: const Text('Batal'),
        ),
        FilledButton(
          onPressed: _submitting ? null : _save,
          child: const Text('Perbarui'),
        ),
      ],
    );
  }
}

Future<bool> showDeleteTaskConfirmDialog({
  required BuildContext context,
  required TaskModel task,
}) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: const Text('Hapus Tugas'),
      content: Text('Yakin ingin menghapus tugas "${task.title}"?'),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(ctx).pop(false),
          child: const Text('Batal'),
        ),
        FilledButton(
          onPressed: () => Navigator.of(ctx).pop(true),
          child: const Text('Hapus'),
        ),
      ],
    ),
  );
  return confirmed ?? false;
}