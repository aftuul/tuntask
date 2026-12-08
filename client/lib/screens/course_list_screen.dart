import 'package:flutter/material.dart';
import '../models/course_model.dart';
import '../state/screen_ui_state.dart';
import '../widgets/sync_banner.dart';
import '../widgets/ui_status_view.dart';

class CourseListScreen extends StatelessWidget {
  final ScreenUiState<List<CourseModel>> state;
  final Future<void> Function() onRefresh;
  final Future<void> Function()? onSyncNow;
  final Future<void> Function()? onAddCourse;

  const CourseListScreen({
    super.key,
    required this.state,
    required this.onRefresh,
    this.onSyncNow,
    this.onAddCourse,
  });

  @override
  Widget build(BuildContext context) {
    final courses = state.data ?? const <CourseModel>[];

    return Scaffold(
      appBar: AppBar(title: const Text('Mata Kuliah')),
      floatingActionButton: onAddCourse == null
          ? null
          : FloatingActionButton(
              onPressed: onAddCourse,
              tooltip: 'Tambah Mata Kuliah',
              child: const Icon(Icons.add),
            ),
      body: Column(
        children: [
          SyncBanner(
            isFromCache: state.isFromCache,
            isSyncing: state.isSyncing,
            pendingQueueCount: state.pendingQueueCount,
            onSyncNow: onSyncNow,
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: onRefresh,
              child: UiStatusView(
                status: state.status,
                hasData: courses.isNotEmpty,
                errorMessage: state.message,
                emptyMessage: 'Belum ada mata kuliah terdaftar.',
                onRetry: onRefresh,
                child: ListView.separated(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 80),
                  itemCount: courses.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (context, index) {
                    final course = courses[index];
                    return Card(
                      child: ListTile(
                        leading: const Icon(Icons.menu_book_outlined),
                        title: Text(
                          course.name.isNotEmpty
                              ? course.name
                              : 'Mata Kuliah #${course.id}',
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text(
                          'Tugas: ${course.tasksCount} · Selesai: ${course.completedTasksCount} · Terlambat: ${course.overdueTasksCount}',
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}