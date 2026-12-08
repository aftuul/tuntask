import 'package:flutter/material.dart';

class AuditItem {
  final int number;
  final String title;
  final String checkHint;
  bool verified;
  String note;

  AuditItem({
    required this.number,
    required this.title,
    required this.checkHint,
    this.verified = false,
    this.note = '',
  });
}

List<AuditItem> createDefaultFrontendAuditItems() {
  return [
    AuditItem(
      number: 1,
      title: 'Audit halaman login dan registrasi',
      checkHint: 'Cek login, register, pemulihan sesi, dan pesan error 401/422/429.',
    ),
    AuditItem(
      number: 2,
      title: 'Audit Dashboard dan Statistik',
      checkHint: 'Cek ringkasan tugas, selesai, terlambat, progres, dan sinkronisasi angka.',
    ),
    AuditItem(
      number: 3,
      title: 'Audit halaman Mata Kuliah dan Tugas',
      checkHint: 'Cek daftar mata kuliah, filter status tugas, progres, dan tenggat.',
    ),
    AuditItem(
      number: 4,
      title: 'Memeriksa fitur tambah, edit, dan hapus',
      checkHint: 'Cek create, edit detail, ubah progres, tambah MK, dan hapus + konfirmasi.',
    ),
    AuditItem(
      number: 5,
      title: 'Memeriksa tampilan loading, empty, data, dan error',
      checkHint: 'Cek spinner loading, pesan data kosong, daftar data, error + retry, & offline cache.',
    ),
    AuditItem(
      number: 6,
      title: 'Memastikan pesan validasi dari server muncul di form',
      checkHint: 'Cek errorText pada field form saat server mengembalikan validasi (422).',
    ),
    AuditItem(
      number: 7,
      title: 'Memeriksa responsive design',
      checkHint: 'Cek layar sempit (mobile) dan lebar (desktop) tanpa overflow/terpotong.',
    ),
    AuditItem(
      number: 8,
      title: 'Memeriksa interaksi pull-to-refresh',
      checkHint: 'Cek RefreshIndicator saat tarik ke bawah di Dashboard, Tugas, dan Mata Kuliah.',
    ),
  ];
}

Future<void> showAuditChecklistSheet({
  required BuildContext context,
  required List<AuditItem> items,
  required VoidCallback onChanged,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    builder: (ctx) => _AuditChecklistSheetBody(
      items: items,
      onChanged: onChanged,
    ),
  );
}

class _AuditChecklistSheetBody extends StatefulWidget {
  final List<AuditItem> items;
  final VoidCallback onChanged;

  const _AuditChecklistSheetBody({
    required this.items,
    required this.onChanged,
  });

  @override
  State<_AuditChecklistSheetBody> createState() =>
      _AuditChecklistSheetBodyState();
}

class _AuditChecklistSheetBodyState extends State<_AuditChecklistSheetBody> {
  Future<void> _editNote(AuditItem item) async {
    final controller = TextEditingController(text: item.note);
    final saved = await showDialog<bool>(
      context: context,
      builder: (dialogCtx) => AlertDialog(
        title: Text('Catatan Poin ${item.number}'),
        content: TextField(
          controller: controller,
          maxLines: 3,
          decoration: const InputDecoration(
            labelText: 'Catatan hasil uji / temuan',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(false),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogCtx).pop(true),
            child: const Text('Simpan'),
          ),
        ],
      ),
    );

    if (saved == true) {
      setState(() {
        item.note = controller.text.trim();
      });
      widget.onChanged();
    }
    controller.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final verifiedCount = widget.items.where((e) => e.verified).length;

    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.75,
      minChildSize: 0.45,
      maxChildSize: 0.92,
      builder: (context, scrollController) {
        return Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Checklist Audit Frontend & UI ($verifiedCount/${widget.items.length})',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Tandai setiap poin yang sudah diverifikasi beserta catatan pengujiannya.',
              ),
              const SizedBox(height: 12),
              Expanded(
                child: ListView.separated(
                  controller: scrollController,
                  itemCount: widget.items.length,
                  separatorBuilder: (_, __) => const Divider(height: 1),
                  itemBuilder: (context, index) {
                    final item = widget.items[index];
                    return CheckboxListTile(
                      value: item.verified,
                      onChanged: (val) {
                        setState(() {
                          item.verified = val ?? false;
                        });
                        widget.onChanged();
                      },
                      title: Text('${item.number}. ${item.title}'),
                      subtitle: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(item.checkHint),
                          if (item.note.isNotEmpty) ...[
                            const SizedBox(height: 4),
                            Text(
                              'Catatan: ${item.note}',
                              style: TextStyle(
                                fontWeight: FontWeight.w600,
                                color: Theme.of(context).colorScheme.primary,
                              ),
                            ),
                          ],
                        ],
                      ),
                      secondary: IconButton(
                        icon: const Icon(Icons.edit_note),
                        tooltip: 'Isi Catatan',
                        onPressed: () => _editNote(item),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}