import 'package:flutter/material.dart';

class SyncBanner extends StatelessWidget {
  final bool isFromCache;
  final bool isSyncing;
  final int pendingQueueCount;
  final Future<void> Function()? onSyncNow;

  const SyncBanner({
    super.key,
    required this.isFromCache,
    required this.isSyncing,
    required this.pendingQueueCount,
    this.onSyncNow,
  });

  @override
  Widget build(BuildContext context) {
    if (!isFromCache && !isSyncing && pendingQueueCount == 0) {
      return const SizedBox.shrink();
    }

    final String label;
    if (isSyncing) {
      label = 'Menyinkronkan antrean data ke server...';
    } else if (isFromCache && pendingQueueCount > 0) {
      label =
          'Mode Offline: Menampilkan data terakhir · $pendingQueueCount antrean tertunda';
    } else if (isFromCache) {
      label = 'Mode Offline: Menampilkan data terakhir';
    } else {
      label = '$pendingQueueCount perubahan offline menunggu sinkronisasi';
    }

    final Color bgColor =
        isFromCache ? Colors.amber.shade100 : Colors.blue.shade50;
    final Color fgColor =
        isFromCache ? Colors.amber.shade900 : Colors.blue.shade900;
    final IconData iconData = isSyncing
        ? Icons.sync
        : (isFromCache ? Icons.cloud_off : Icons.cloud_queue);

    return Container(
      width: double.infinity,
      color: bgColor,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      child: Row(
        children: [
          Icon(iconData, size: 18, color: fgColor),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w500,
                color: fgColor,
              ),
            ),
          ),
          if (!isSyncing && pendingQueueCount > 0 && onSyncNow != null)
            TextButton(
              onPressed: () => onSyncNow!(),
              child: const Text('Sinkronkan'),
            ),
        ],
      ),
    );
  }
}