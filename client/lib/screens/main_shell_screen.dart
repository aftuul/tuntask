import 'package:flutter/material.dart';
import '../models/course_model.dart';
import '../models/task_model.dart';
import '../models/user_model.dart';
import '../state/screen_ui_state.dart';
import 'course_list_screen.dart';
import 'dashboard_screen.dart';
import 'task_list_screen.dart';

class MainShellScreen extends StatefulWidget {
  final UserModel? currentUser;
  final ScreenUiState<List<TaskModel>> taskState;
  final ScreenUiState<List<CourseModel>> courseState;
  final Future<void> Function() onRefreshAll;
  final Future<void> Function()? onSyncNow;
  final Future<void> Function() onAddTask;
  final Future<void> Function(TaskModel task) onEditTask;
  final Future<void> Function(TaskModel task) onUpdateProgress;
  final Future<void> Function(TaskModel task) onDeleteTask;
  final Future<void> Function()? onAddCourse;
  final Future<void> Function() onLogout;

  const MainShellScreen({
    super.key,
    required this.currentUser,
    required this.taskState,
    required this.courseState,
    required this.onRefreshAll,
    this.onSyncNow,
    required this.onAddTask,
    required this.onEditTask,
    required this.onUpdateProgress,
    required this.onDeleteTask,
    this.onAddCourse,
    required this.onLogout,
  });

  @override
  State<MainShellScreen> createState() => _MainShellScreenState();
}

class _MainShellScreenState extends State<MainShellScreen> {
  int _selectedIndex = 0;

  @override
  Widget build(BuildContext context) {
    final pages = [
      DashboardScreen(
        taskState: widget.taskState,
        courseState: widget.courseState,
        onRefresh: widget.onRefreshAll,
        onSyncNow: widget.onSyncNow,
        onOpenTasksTab: () => setState(() => _selectedIndex = 1),
      ),
      TaskListScreen(
        state: widget.taskState,
        onRefresh: widget.onRefreshAll,
        onSyncNow: widget.onSyncNow,
        onAddTask: widget.onAddTask,
        onEditTask: widget.onEditTask,
        onUpdateProgress: widget.onUpdateProgress,
        onDeleteTask: widget.onDeleteTask,
      ),
      CourseListScreen(
        state: widget.courseState,
        onRefresh: widget.onRefreshAll,
        onSyncNow: widget.onSyncNow,
        onAddCourse: widget.onAddCourse,
      ),
    ];

    final userName =
        (widget.currentUser?.name.isNotEmpty ?? false)
            ? widget.currentUser!.name
            : (widget.currentUser?.email ?? 'Pengguna');

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              color: Theme.of(context).colorScheme.surfaceContainerLow,
              child: Row(
                children: [
                  const Icon(Icons.person_outline, size: 18),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      userName,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w500),
                    ),
                  ),
                  TextButton.icon(
                    onPressed: widget.onLogout,
                    icon: const Icon(Icons.logout, size: 18),
                    label: const Text('Keluar'),
                  ),
                ],
              ),
            ),
            Expanded(child: pages[_selectedIndex]),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) => setState(() => _selectedIndex = index),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.dashboard_outlined),
            selectedIcon: Icon(Icons.dashboard),
            label: 'Dashboard',
          ),
          NavigationDestination(
            icon: Icon(Icons.checklist_outlined),
            selectedIcon: Icon(Icons.checklist),
            label: 'Tugas',
          ),
          NavigationDestination(
            icon: Icon(Icons.menu_book_outlined),
            selectedIcon: Icon(Icons.menu_book),
            label: 'Mata Kuliah',
          ),
        ],
      ),
    );
  }
}