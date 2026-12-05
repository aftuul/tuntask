import '../core/api_client.dart';
import '../models/subtask_model.dart';

class SubtaskRepository {
  final ApiClient apiClient;

  SubtaskRepository({required this.apiClient});

  // MENGAMBIL DAFTAR SUB-TUGAS
  Future<List<SubtaskModel>> getSubtasks(int taskId) async {
    final response = await apiClient.get('/tasks/$taskId/subtasks');

    final List<dynamic> subtaskData = response['data'] ?? [];

    return subtaskData
        .map(
          (item) =>
              SubtaskModel.fromJson(Map<String, dynamic>.from(item as Map)),
        )
        .toList();
  }

  // MENAMBAHKAN SUB-TUGAS
  Future<SubtaskModel> createSubtask({
    required int taskId,
    required String title,
    int? assigneeId,
  }) async {
    final body = <String, dynamic>{'title': title};

    if (assigneeId != null) {
      body['assignee_id'] = assigneeId;
    }

    final response = await apiClient.post(
      '/tasks/$taskId/subtasks',
      body: body,
    );

    return SubtaskModel.fromJson(
      Map<String, dynamic>.from(response['data'] as Map),
    );
  }

  // MEMPERBARUI PROGRES SUB-TUGAS
  Future<SubtaskModel> updateProgress({
    required int subtaskId,
    required int progress,
  }) async {
    final response = await apiClient.patch(
      '/subtasks/$subtaskId',
      body: {'progress': progress},
    );

    final data = response['data'] as Map;

    return SubtaskModel.fromJson(
      Map<String, dynamic>.from(data['subtask'] as Map),
    );
  }

  // MEMPERBARUI JUDUL DAN/ATAU PIC SUB-TUGAS
  Future<SubtaskModel> updateDetails({
    required int subtaskId,
    String? title,
    int? assigneeId,
    bool clearAssignee = false,
  }) async {
    final body = <String, dynamic>{};

    if (title != null) {
      body['title'] = title;
    }

    if (assigneeId != null) {
      body['assignee_id'] = assigneeId;
    } else if (clearAssignee) {
      body['assignee_id'] = null;
    }

    if (body.isEmpty) {
      throw ArgumentError('Tidak ada data yang akan diperbarui.');
    }

    final response = await apiClient.patch('/subtasks/$subtaskId', body: body);

    final data = response['data'] as Map;

    return SubtaskModel.fromJson(
      Map<String, dynamic>.from(data['subtask'] as Map),
    );
  }

  // MENGHAPUS SUB-TUGAS
  Future<void> deleteSubtask(int subtaskId) async {
    await apiClient.delete('/subtasks/$subtaskId');
  }
}
