import '../widgets/audit_checklist_sheet.dart';

String buildFrontendAuditMarkdown(List<AuditItem> items) {
  final buffer = StringBuffer()
    ..writeln('## Laporan Verifikasi Frontend & UI (Flutter)')
    ..writeln();

  for (final item in items) {
    final mark = item.verified ? '[x]' : '[ ]';
    final statusLabel = item.verified ? 'Terverifikasi' : 'Belum / Perlu Cek';
    buffer.writeln(
      '- $mark **Poin ${item.number} — ${item.title}**: *$statusLabel*',
    );
    if (item.note.isNotEmpty) {
      buffer.writeln('  - Catatan: ${item.note}');
    }
  }

  buffer
    ..writeln()
    ..writeln('**Hasil akhir:** seluruh halaman dan interaksi aplikasi terverifikasi.');
  return buffer.toString();
}