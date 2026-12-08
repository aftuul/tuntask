import 'package:flutter/material.dart';
import '../models/task_model.dart';
import '../state/screen_ui_state.dart';
import '../widgets/sync_banner.dart';
import '../widgets/ui_status_view.dart';

class TaskListScreen extends StatefulWidget {
  final ScreenUiState<List<TaskModel>> state;
  final Future<void> Function() onRefresh;
  final Future<void> Function()? onSyncNow;
  final Future<void> Function() onAddTask;
  final Future<void> Function(TaskModel task) onEditTask;
  final Future<void> Function(TaskModel task) onUpdateProgress;
  final Future<void> Function(TaskModel task) onDeleteTask;

  const TaskListScreen({
    super.key,
    required this.state,
    required this.onRefresh,
    this.onSyncNow,
    required this.onAddTask,
    required this.onEditTask,
    required this.onUpdateProgress,
    required this.onDeleteTask,
  });

  @override
  State<TaskListScreen> createState() => _TaskListScreenState();
}

class _TaskListScreenState extends State<TaskListScreen> {
  String _statusFilter = 'semua';

  @override
  Widget build(BuildContext context) {
    final allTasks = widget.state.data ?? const <TaskModel>[];
    final filteredTasks = _statusFilter == 'semua'
        ? allTasks
        : allTasks.where((t) => t.status == _statusFilter).toList();

    return Scaffold(
      appBar: AppBar(title: const Text('Daftar Tugas')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: widget.onAddTask,
        icon: const Icon(Icons.add),
        label: const Text('Tambah Tugas'),
      ),
      body: Column(
        children: [
          SyncBanner(
            isFromCache: widget.state.isFromCache,
            isSyncing: widget.state.isSyncing,
            pendingQueueCount: widget.state.pendingQueueCount,
            onSyncNow: widget.onSyncNow,
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
            child: Row(
              children: [
                _filterChip('semua', 'Semua (${allTasks.length})'),
                const SizedBox(width: 8),
                _filterChip('belum_dimulai', 'Belum Dimulai'),
                const SizedBox(width: 8),
                _filterChip('sedang_dikerjakan', 'Sedang Dikerjakan'),
                const SizedBox(width: 8),
                _filterChip('selesai', 'Selesai'),
              ],
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: widget.onRefresh,
              child: UiStatusView(
                status: widget.state.status,
                hasData: filteredTasks.isNotEmpty,
                errorMessage: widget.state.message,
                emptyMessage: _statusFilter == 'semua'
                    ? 'Belum ada tugas. Tekan "Tambah Tugas" untuk memulai.'
                    : 'Tidak ada tugas pada filter status ini.',
                onRetry: widget.onRefresh,
                child: ListView.separated(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 88),
                  itemCount: filteredTasks.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (context, index) {
                    final task = filteredTasks[index];
                    final courseLabel =
                        task.courseTitle.isNotEmpty ? task.courseTitle : 'Tanpa MK';

                    return Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(
                                  child: Text(
                                    task.title,
                                    style: const TextStyle(
                                      fontSize: 15.5,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                                PopupMenuButton<String>(
                                  onSelected: (value) async {
                                    if (value == 'progress') {
                                      await widget.onUpdateProgress(task);
                                    } else if (value == 'edit') {
                                      await widget.onEditTask(task);
                                    } else if (value == 'delete') {
                                      await widget.onDeleteTask(task);
                                    }
                                  },
                                  itemBuilder: (_) => const [
                                    PopupMenuItem(
                                      value: 'progress',
                                      child: Text('Ubah Progres'),
                                    ),
                                    PopupMenuItem(
                                      value: 'edit',
                                      child: Text('Edit Tugas'),
                                    ),
                                    PopupMenuItem(
                                      value: 'delete',
                                      child: Text('Hapus Tugas'),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Wrap(
                              spacing: 8,
                              runSpacing: 4,
                              children: [
                                Text(
                                  courseLabel,
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                                Text(
                                  '· Prioritas: ${task.priority}',
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                                Text(
                                  '· Status: ${task.status}',
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                                if (task.isOverdue)
                                  Text(
                                    '· Terlambat',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.red.shade700,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                              ],
                            ),
                            if (task.deadline != null && task.deadline!.isNotEmpty) ...[
                              const SizedBox(height: 4),
                              Text(
                                'Tenggat: ${task.deadline}',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                            ],
                            const SizedBox(height: 10),
                            LinearProgressIndicator(value: task.progressFraction),
                            const SizedBox(height: 4),
                            Text(
                              'Progres: ${task.progress}%',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                          ],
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

  Widget _filterChip(String value, String label) {
    return ChoiceChip(
      label: Text(label),
      selected: _statusFilter == value,
      onSelected: (_) => setState(() => _statusFilter = value),
    );
  }
}