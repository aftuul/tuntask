import 'package:flutter/material.dart';
import '../models/course_model.dart';
import '../models/task_model.dart';
import '../state/screen_ui_state.dart';
import '../widgets/sync_banner.dart';
import '../widgets/ui_status_view.dart';

class DashboardScreen extends StatelessWidget {
  final ScreenUiState<List<TaskModel>> taskState;
  final ScreenUiState<List<CourseModel>> courseState;
  final Future<void> Function() onRefresh;
  final Future<void> Function()? onSyncNow;
  final VoidCallback? onOpenTasksTab;

  const DashboardScreen({
    super.key,
    required this.taskState,
    required this.courseState,
    required this.onRefresh,
    this.onSyncNow,
    this.onOpenTasksTab,
  });

  @override
  Widget build(BuildContext context) {
    final tasks = taskState.data ?? const <TaskModel>[];
    final courses = courseState.data ?? const <CourseModel>[];

    final totalTasks = tasks.length;
    final completedTasks =
        tasks.where((t) => t.status == 'selesai' || t.progress >= 100).length;
    final overdueTasks = tasks.where((t) => t.isOverdue).length;
    final avgProgress = totalTasks == 0
        ? 0
        : (tasks.fold<int>(0, (sum, t) => sum + t.progress.clamp(0, 100)) /
                totalTasks)
            .round();

    final isLoading =
        taskState.status == ScreenStatus.loading ||
        courseState.status == ScreenStatus.loading;
    final isError =
        taskState.status == ScreenStatus.error && tasks.isEmpty && courses.isEmpty;
    final hasAnyData = tasks.isNotEmpty || courses.isNotEmpty;

    return Scaffold(
      appBar: AppBar(title: const Text('Dashboard & Statistik')),
      body: Column(
        children: [
          SyncBanner(
            isFromCache: taskState.isFromCache || courseState.isFromCache,
            isSyncing: taskState.isSyncing || courseState.isSyncing,
            pendingQueueCount: taskState.pendingQueueCount,
            onSyncNow: onSyncNow,
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: onRefresh,
              child: UiStatusView(
                status: isError
                    ? ScreenStatus.error
                    : (isLoading && !hasAnyData
                        ? ScreenStatus.loading
                        : (hasAnyData ? ScreenStatus.success : ScreenStatus.empty)),
                hasData: hasAnyData,
                errorMessage: taskState.message ?? courseState.message,
                emptyMessage: 'Belum ada data tugas atau mata kuliah untuk dirangkum.',
                onRetry: onRefresh,
                child: ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(16),
                  children: [
                    LayoutBuilder(
                      builder: (context, constraints) {
                        final isWide = constraints.maxWidth >= 600;
                        final cardWidth = isWide
                            ? (constraints.maxWidth - 24) / 3
                            : (constraints.maxWidth - 12) / 2;

                        return Wrap(
                          spacing: 12,
                          runSpacing: 12,
                          children: [
                            _StatCard(
                              width: cardWidth,
                              title: 'Total Tugas',
                              value: '$totalTasks',
                              icon: Icons.assignment_outlined,
                            ),
                            _StatCard(
                              width: cardWidth,
                              title: 'Selesai',
                              value: '$completedTasks',
                              icon: Icons.check_circle_outline,
                            ),
                            _StatCard(
                              width: cardWidth,
                              title: 'Terlambat',
                              value: '$overdueTasks',
                              icon: Icons.warning_amber_outlined,
                            ),
                            _StatCard(
                              width: cardWidth,
                              title: 'Rata-rata Progres',
                              value: '$avgProgress%',
                              icon: Icons.trending_up,
                            ),
                            _StatCard(
                              width: cardWidth,
                              title: 'Mata Kuliah',
                              value: '${courses.length}',
                              icon: Icons.menu_book_outlined,
                            ),
                          ],
                        );
                      },
                    ),
                    const SizedBox(height: 20),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                const Text(
                                  'Progres Keseluruhan',
                                  style: TextStyle(
                                    fontWeight: FontWeight.w600,
                                    fontSize: 15,
                                  ),
                                ),
                                Text('$avgProgress%'),
                              ],
                            ),
                            const SizedBox(height: 10),
                            LinearProgressIndicator(value: avgProgress / 100.0),
                            if (onOpenTasksTab != null) ...[
                              const SizedBox(height: 12),
                              Align(
                                alignment: Alignment.centerRight,
                                child: TextButton.icon(
                                  onPressed: onOpenTasksTab,
                                  icon: const Icon(Icons.arrow_forward, size: 18),
                                  label: const Text('Lihat Semua Tugas'),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final double width;
  final String title;
  final String value;
  final IconData icon;

  const _StatCard({
    required this.width,
    required this.title,
    required this.value,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width.clamp(140, 400),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      title,
                      style: Theme.of(context).textTheme.bodySmall,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  Icon(icon, size: 20),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                value,
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}