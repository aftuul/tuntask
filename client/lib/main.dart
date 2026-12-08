import 'package:flutter/material.dart';

import 'core/api_client.dart';
import 'core/api_exception.dart';
import 'models/course_model.dart';
import 'models/task_model.dart';
import 'models/user_model.dart';
import 'repositories/auth_repository.dart';
import 'repositories/course_repository.dart';
import 'repositories/task_repository.dart';
import 'screens/auth_screen.dart';
import 'screens/main_shell_screen.dart';
import 'state/frontend_audit_report.dart';
import 'state/screen_ui_state.dart';
import 'widgets/audit_checklist_sheet.dart';
import 'widgets/course_form_dialog.dart';
import 'widgets/task_form_dialogs.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const TunTaskApp());
}

class TunTaskApp extends StatelessWidget {
  const TunTaskApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'TunTask',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo),
        useMaterial3: true,
      ),
      home: const TunTaskRootPage(),
    );
  }
}

class TunTaskRootPage extends StatefulWidget {
  const TunTaskRootPage({super.key});

  @override
  State<TunTaskRootPage> createState() => _TunTaskRootPageState();
}

class _TunTaskRootPageState extends State<TunTaskRootPage> {
  late final ApiClient _apiClient;
  late final AuthRepository _authRepo;
  late final TaskRepository _taskRepo;
  late final CourseRepository _courseRepo;

  final List<AuditItem> _auditItems = createDefaultFrontendAuditItems();

  bool _checkingSession = true;
  bool _isAuthenticated = false;
  UserModel? _currentUser;

  ScreenUiState<void> _authState = const ScreenUiState<void>();
  ScreenUiState<List<TaskModel>> _taskState =
      const ScreenUiState<List<TaskModel>>(status: ScreenStatus.loading);
  ScreenUiState<List<CourseModel>> _courseState =
      const ScreenUiState<List<CourseModel>>(status: ScreenStatus.loading);

  @override
  void initState() {
    super.initState();
    _apiClient = ApiClient();
    _authRepo = AuthRepository(apiClient: _apiClient);
    _taskRepo = TaskRepository(apiClient: _apiClient);
    _courseRepo = CourseRepository(apiClient: _apiClient);
    _restoreSession();
  }

  int? _extractStatusCode(Object error) {
    if (error is ApiException) return error.statusCode;
    return null;
  }

  String _extractErrorMessage(Object error) {
    if (error is ApiException && error.message.isNotEmpty) {
      return error.message;
    }
    final text = error.toString();
    return text.isNotEmpty ? text : 'Terjadi kesalahan saat memproses permintaan.';
  }

  Map<String, List<String>> _extractFieldErrors(Object error) {
    if (error is ApiException && error.errors != null) {
      final result = <String, List<String>>{};
      error.errors!.forEach((key, value) {
        if (value is List) {
          result[key.toString()] = value.map((e) => e.toString()).toList();
        } else if (value != null) {
          result[key.toString()] = [value.toString()];
        }
      });
      return result;
    }
    return const {};
  }

  Future<void> _handleUnauthorizedIfNeeded(Object error) async {
    if (error is UnauthorizedException || _extractStatusCode(error) == 401) {
      await _apiClient.clearAllTokens();
      if (!mounted) return;
      setState(() {
        _isAuthenticated = false;
        _currentUser = null;
        _authState = const ScreenUiState<void>(
          status: ScreenStatus.error,
          message: 'Sesi berakhir. Silakan masuk kembali.',
        );
      });
    }
  }

  void _showSnack(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  Future<void> _restoreSession() async {
    setState(() => _checkingSession = true);
    try {
      final user = await _authRepo.restoreSession();
      if (!mounted) return;

      if (user != null) {
        setState(() {
          _currentUser = user;
          _isAuthenticated = true;
          _checkingSession = false;
        });
        await _refreshAll();
      } else {
        setState(() {
          _currentUser = null;
          _isAuthenticated = false;
          _checkingSession = false;
        });
      }
    } catch (e) {
      await _handleUnauthorizedIfNeeded(e);
      if (!mounted) return;
      setState(() {
        _currentUser = null;
        _isAuthenticated = false;
        _checkingSession = false;
      });
    }
  }

  Future<void> _handleLogin({
    required String email,
    required String password,
  }) async {
    setState(() {
      _authState = _authState.copyWith(
        status: ScreenStatus.loading,
        clearMessage: true,
        clearFieldErrors: true,
      );
    });

    try {
      final user = await _authRepo.login(email: email, password: password);
      if (!mounted) return;
      setState(() {
        _currentUser = user;
        _isAuthenticated = true;
        _authState = const ScreenUiState<void>(status: ScreenStatus.success);
      });
      await _refreshAll();
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _authState = _authState.copyWith(
          status: ScreenStatus.error,
          message: _extractErrorMessage(e),
          fieldErrors: _extractFieldErrors(e),
        );
      });
    }
  }

  Future<void> _handleRegister({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
    String? phone,
  }) async {
    setState(() {
      _authState = _authState.copyWith(
        status: ScreenStatus.loading,
        clearMessage: true,
        clearFieldErrors: true,
      );
    });

    try {
      final user = await _authRepo.register(
        name: name,
        email: email,
        password: password,
        passwordConfirmation: passwordConfirmation,
        phone: phone,
      );
      if (!mounted) return;
      setState(() {
        _currentUser = user;
        _isAuthenticated = true;
        _authState = const ScreenUiState<void>(status: ScreenStatus.success);
      });
      await _refreshAll();
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _authState = _authState.copyWith(
          status: ScreenStatus.error,
          message: _extractErrorMessage(e),
          fieldErrors: _extractFieldErrors(e),
        );
      });
    }
  }

  Future<void> _handleLogout() async {
    try {
      await _authRepo.logout();
    } catch (_) {
      await _apiClient.clearAllTokens();
    }

    if (!mounted) return;
    setState(() {
      _isAuthenticated = false;
      _currentUser = null;
      _authState = const ScreenUiState<void>();
      _taskState = const ScreenUiState<List<TaskModel>>(
        status: ScreenStatus.initial,
        data: [],
      );
      _courseState = const ScreenUiState<List<CourseModel>>(
        status: ScreenStatus.initial,
        data: [],
      );
    });
  }

  Future<void> _refreshAll() async {
    await Future.wait([
      _loadTasks(),
      _loadCourses(),
    ]);
  }

  Future<void> _loadTasks() async {
    final existing = _taskState.data ?? const <TaskModel>[];
    setState(() {
      _taskState = _taskState.copyWith(
        status: existing.isEmpty ? ScreenStatus.loading : ScreenStatus.success,
        clearMessage: true,
      );
    });

    try {
      final tasks = await _taskRepo.getTasks();
      if (!mounted) return;
      setState(() {
        _taskState = _taskState.copyWith(
          status: tasks.isEmpty ? ScreenStatus.empty : ScreenStatus.success,
          data: tasks,
          isFromCache: false,
          clearMessage: true,
        );
      });
    } catch (e) {
      await _handleUnauthorizedIfNeeded(e);
      if (!mounted) return;
      setState(() {
        _taskState = _taskState.copyWith(
          status: existing.isEmpty ? ScreenStatus.error : ScreenStatus.success,
          data: existing,
          message: _extractErrorMessage(e),
        );
      });
    }
  }

  Future<void> _loadCourses() async {
    final existing = _courseState.data ?? const <CourseModel>[];
    setState(() {
      _courseState = _courseState.copyWith(
        status: existing.isEmpty ? ScreenStatus.loading : ScreenStatus.success,
        clearMessage: true,
      );
    });

    try {
      final courses = await _courseRepo.getCourses();
      if (!mounted) return;
      setState(() {
        _courseState = _courseState.copyWith(
          status: courses.isEmpty ? ScreenStatus.empty : ScreenStatus.success,
          data: courses,
          isFromCache: false,
          clearMessage: true,
        );
      });
    } catch (e) {
      await _handleUnauthorizedIfNeeded(e);
      if (!mounted) return;
      setState(() {
        _courseState = _courseState.copyWith(
          status: existing.isEmpty ? ScreenStatus.error : ScreenStatus.success,
          data: existing,
          message: _extractErrorMessage(e),
        );
      });
    }
  }

  Future<void> _onAddTask() async {
    final courses = _courseState.data ?? const <CourseModel>[];
    await showTaskFormDialog(
      context: context,
      courses: courses,
      onSubmit: (result) async {
        try {
          final resolvedCourseId =
              result.courseId ?? (courses.isNotEmpty ? courses.first.id : 0);
          await _taskRepo.createTask(
            courseId: resolvedCourseId,
            title: result.title,
            deadline: result.deadline ?? '',
            priority: result.priority,
            description: result.description,
          );
          await _refreshAll();
          _showSnack('Tugas berhasil ditambahkan.');
          return null;
        } catch (e) {
          await _handleUnauthorizedIfNeeded(e);
          final fieldErrors = _extractFieldErrors(e);
          if (fieldErrors.isNotEmpty) return fieldErrors;
          return {
            '_general': [_extractErrorMessage(e)],
          };
        }
      },
    );
  }

  Future<void> _onEditTask(TaskModel task) async {
    final courses = _courseState.data ?? const <CourseModel>[];
    await showTaskFormDialog(
      context: context,
      courses: courses,
      initialTask: task,
      onSubmit: (result) async {
        try {
          final resolvedCourseId = result.courseId ??
              task.courseId ??
              (courses.isNotEmpty ? courses.first.id : 0);
          await _taskRepo.updateTask(
            id: task.id,
            courseId: resolvedCourseId,
            title: result.title,
            deadline: result.deadline ?? task.deadline ?? '',
            priority: result.priority,
            description: result.description,
          );
          await _refreshAll();
          _showSnack('Tugas berhasil diperbarui.');
          return null;
        } catch (e) {
          await _handleUnauthorizedIfNeeded(e);
          final fieldErrors = _extractFieldErrors(e);
          if (fieldErrors.isNotEmpty) return fieldErrors;
          return {
            '_general': [_extractErrorMessage(e)],
          };
        }
      },
    );
  }

  Future<void> _onUpdateProgress(TaskModel task) async {
    await showProgressDialog(
      context: context,
      task: task,
      onSubmit: (progress, status) async {
        try {
          await _taskRepo.updateProgress(
            id: task.id,
            status: status,
            progress: progress,
          );
          await _refreshAll();
          _showSnack('Progres tugas diperbarui.');
          return null;
        } catch (e) {
          await _handleUnauthorizedIfNeeded(e);
          final fieldErrors = _extractFieldErrors(e);
          if (fieldErrors.isNotEmpty) return fieldErrors;
          return {
            '_general': [_extractErrorMessage(e)],
          };
        }
      },
    );
  }

  Future<void> _onDeleteTask(TaskModel task) async {
    final confirmed = await showDeleteTaskConfirmDialog(
      context: context,
      task: task,
    );
    if (!confirmed) return;

    try {
      await _taskRepo.deleteTask(task.id);
      await _refreshAll();
      _showSnack('Tugas dihapus.');
    } catch (e) {
      await _handleUnauthorizedIfNeeded(e);
      _showSnack(_extractErrorMessage(e));
    }
  }

  Future<void> _onAddCourse() async {
    await showAddCourseDialog(
      context: context,
      onSubmit: (name) async {
        try {
          await _courseRepo.createCourse(name: name);
          await _refreshAll();
          _showSnack('Mata kuliah berhasil ditambahkan.');
          return null;
        } catch (e) {
          await _handleUnauthorizedIfNeeded(e);
          final fieldErrors = _extractFieldErrors(e);
          if (fieldErrors.isNotEmpty) return fieldErrors;
          return {
            '_general': [_extractErrorMessage(e)],
          };
        }
      },
    );
  }

  Future<void> _openAuditSheet() async {
    await showAuditChecklistSheet(
      context: context,
      items: _auditItems,
      onChanged: () => setState(() {}),
    );
  }

  void _copyMarkdownAuditToSnack() {
    final md = buildFrontendAuditMarkdown(_auditItems);
    debugPrint(md);
    _showSnack('Ringkasan markdown audit dicetak ke debug console.');
  }

  @override
  Widget build(BuildContext context) {
    if (_checkingSession) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    if (!_isAuthenticated) {
      return AuthScreen(
        state: _authState,
        onLogin: _handleLogin,
        onRegister: _handleRegister,
        onClearErrors: () {
          setState(() {
            _authState = _authState.copyWith(
              clearMessage: true,
              clearFieldErrors: true,
            );
          });
        },
      );
    }

    return Scaffold(
      body: MainShellScreen(
        currentUser: _currentUser,
        taskState: _taskState,
        courseState: _courseState,
        onRefreshAll: _refreshAll,
        onAddTask: _onAddTask,
        onEditTask: _onEditTask,
        onUpdateProgress: _onUpdateProgress,
        onDeleteTask: _onDeleteTask,
        onAddCourse: _onAddCourse,
        onLogout: _handleLogout,
      ),
      persistentFooterButtons: [
        TextButton.icon(
          onPressed: _openAuditSheet,
          icon: const Icon(Icons.fact_check_outlined, size: 18),
          label: Text(
            'Audit (${_auditItems.where((e) => e.verified).length}/${_auditItems.length})',
          ),
        ),
        TextButton.icon(
          onPressed: _copyMarkdownAuditToSnack,
          icon: const Icon(Icons.description_outlined, size: 18),
          label: const Text('Rekap'),
        ),
      ],
    );
  }
}
```[cite: 8, 9, 11, 13]