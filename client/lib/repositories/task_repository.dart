import '../core/api_client.dart';
import '../models/task_model.dart';

// Menampung daftar tugas sekaligus informasi pagination.
class TaskPage {
  final List<TaskModel> tasks;
  final Map<String, dynamic> meta;

  TaskPage({required this.tasks, required this.meta});
}

class TaskRepository {
  final ApiClient apiClient;

  TaskRepository({required this.apiClient});

  // Mengambil daftar tugas beserta pagination.
  Future<TaskPage> getTasksPage({int page = 1}) async {
    final response = await apiClient.get('/tasks?page=$page');

    final List<dynamic> taskData = response['data'] ?? [];

    final metaData = response['meta'];

    return TaskPage(
      tasks: taskData
          .map((item) => TaskModel.fromJson(item as Map<String, dynamic>))
          .toList(),
      meta: metaData is Map ? Map<String, dynamic>.from(metaData) : {},
    );
  }

  // Mengambil daftar tugas saja.
  Future<List<TaskModel>> getTasks() async {
    final result = await getTasksPage();
    return result.tasks;
  }

  // Mengambil detail satu tugas.
  Future<TaskModel> getTask(int id) async {
    final response = await apiClient.get('/tasks/$id');

    return TaskModel.fromJson(response['data'] as Map<String, dynamic>);
  }

  // Membuat tugas baru.
  Future<TaskModel> createTask({
    required int courseId,
    required String title,
    required String deadline,
    required String priority,
    String? description,
  }) async {
    final response = await apiClient.post(
      '/tasks',
      body: {
        'course_id': courseId,
        'title': title,
        'deadline': deadline,
        'priority': priority,
        'description': description,
      },
    );

    return TaskModel.fromJson(response['data'] as Map<String, dynamic>);
  }

  // Memperbarui tugas.
  Future<TaskModel> updateTask({
    required int id,
    required int courseId,
    required String title,
    required String deadline,
    required String priority,
    String? description,
  }) async {
    final response = await apiClient.put(
      '/tasks/$id',
      body: {
        'course_id': courseId,
        'title': title,
        'deadline': deadline,
        'priority': priority,
        'description': description,
      },
    );

    return TaskModel.fromJson(response['data'] as Map<String, dynamic>);
  }

  // Memperbarui status dan progress tugas.
  Future<TaskModel> updateProgress({
    required int id,
    required String status,
    required int progress,
  }) async {
    final response = await apiClient.patch(
      '/tasks/$id/progress',
      body: {'status': status, 'progress': progress},
    );

    return TaskModel.fromJson(response['data'] as Map<String, dynamic>);
  }

  // Menghapus tugas.
  Future<void> deleteTask(int id) async {
    await apiClient.delete('/tasks/$id');
  }

  // Mengambil tugas yang sudah melewati deadline.
  Future<List<TaskModel>> getOverdueTasks() async {
    final response = await apiClient.get('/tasks/overdue');

    final List<dynamic> taskData = response['data'] ?? [];

    return taskData
        .map((item) => TaskModel.fromJson(item as Map<String, dynamic>))
        .toList();
  }
}
