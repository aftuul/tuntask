import '../core/api_client.dart';
import '../models/task_member_model.dart';
import '../models/task_model.dart';

class CollaborationRepository {
  final ApiClient apiClient;

  CollaborationRepository({required this.apiClient});

  // MEMBUAT ATAU MENGAMBIL KODE UNDANGAN
  Future<String> generateInviteCode(int taskId) async {
    final response = await apiClient.post('/tasks/$taskId/invite-code');

    final data = response['data'] as Map;

    return data['invite_code']?.toString() ?? '';
  }

  // MENGUNDANG ANGGOTA MENGGUNAKAN EMAIL
  Future<TaskMemberModel> inviteMember({
    required int taskId,
    required String email,
  }) async {
    final response = await apiClient.post(
      '/tasks/$taskId/members',
      body: {'email': email},
    );

    return TaskMemberModel.fromJson(
      Map<String, dynamic>.from(response['data'] as Map),
    );
  }

  // MENGHAPUS ANGGOTA DARI TUGAS
  Future<void> removeMember({required int taskId, required int userId}) async {
    await apiClient.delete('/tasks/$taskId/members/$userId');
  }

  // BERGABUNG KE TUGAS MENGGUNAKAN KODE UNDANGAN
  Future<TaskModel> joinTask({required String inviteCode}) async {
    final response = await apiClient.post(
      '/tasks/join',
      body: {'invite_code': inviteCode},
    );

    return TaskModel.fromJson(
      Map<String, dynamic>.from(response['data'] as Map),
    );
  }
}
