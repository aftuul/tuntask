import 'package:flutter/material.dart';
import '../state/screen_ui_state.dart';

class UiStatusView extends StatelessWidget {
  final ScreenStatus status;
  final bool hasData;
  final String? errorMessage;
  final String emptyMessage;
  final Future<void> Function() onRetry;
  final Widget child;

  const UiStatusView({
    super.key,
    required this.status,
    required this.hasData,
    required this.errorMessage,
    required this.emptyMessage,
    required this.onRetry,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    if (status == ScreenStatus.loading && !hasData) {
      return const Center(child: CircularProgressIndicator());
    }

    if (status == ScreenStatus.error && !hasData) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          const SizedBox(height: 120),
          Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                children: [
                  const Icon(Icons.error_outline, size: 42),
                  const SizedBox(height: 12),
                  Text(
                    errorMessage ?? 'Gagal memuat data dari server.',
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton(
                    onPressed: () => onRetry(),
                    child: const Text('Coba Lagi'),
                  ),
                ],
              ),
            ),
          ),
        ],
      );
    }

    if (!hasData) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          const SizedBox(height: 140),
          Center(child: Text(emptyMessage)),
        ],
      );
    }

    return child;
  }
}