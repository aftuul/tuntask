import 'package:flutter/material.dart';

Future<String?> showAddCourseDialog({
  required BuildContext context,
  Future>?> Function(String name)? onSubmit,
}) {
  return showDialog<String>(
    context: context,
    barrierDismissible: false,
    builder: (ctx) => _AddCourseDialogBody(onSubmit: onSubmit),
  );
}

class _AddCourseDialogBody extends StatefulWidget {
  final Future>?> Function(String name)? onSubmit;

  const _AddCourseDialogBody({this.onSubmit});

  @override
  State<_AddCourseDialogBody> createState() => _AddCourseDialogBodyState();
}

class _AddCourseDialogBodyState extends State<_AddCourseDialogBody> {
  final _nameController = TextEditingController();
  bool _submitting = false;
  String? _generalError;
  Map<String, List<String>> _fieldErrors = const {};

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final name = _nameController.text.trim();
    if (widget.onSubmit == null) {
      Navigator.of(context).pop(name);
      return;
    }

    setState(() {
      _submitting = true;
      _generalError = null;
      _fieldErrors = const {};
    });

    final errors = await widget.onSubmit!(name);
    if (!mounted) return;

    if (errors == null || errors.isEmpty) {
      Navigator.of(context).pop(name);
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
    final nameError = _fieldErrors['name']?.first;

    return AlertDialog(
      title: const Text('Tambah Mata Kuliah'),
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
          TextField(
            controller: _nameController,
            onChanged: (_) {
              if (_fieldErrors.containsKey('name') || _generalError != null) {
                setState(() {
                  _fieldErrors = const {};
                  _generalError = null;
                });
              }
            },
            decoration: InputDecoration(
              labelText: 'Nama Mata Kuliah',
              border: const OutlineInputBorder(),
              errorText: nameError,
            ),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: _submitting ? null : () => Navigator.of(context).pop(),
          child: const Text('Batal'),
        ),
        FilledButton(
          onPressed: _submitting ? null : _submit,
          child: const Text('Simpan'),
        ),
      ],
    );
  }
}