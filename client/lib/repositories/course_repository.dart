import '../core/api_client.dart';
import '../models/course_model.dart';

class CourseRepository {
  final ApiClient apiClient;

  CourseRepository({required this.apiClient});

  // Mengambil semua mata kuliah
  Future<List<CourseModel>> getCourses() async {
    final response = await apiClient.get('/courses');

    final List<dynamic> courseData = response['data'];

    return courseData
        .map((item) => CourseModel.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  // Mengambil satu mata kuliah berdasarkan ID
  Future<CourseModel> getCourse(int id) async {
    final response = await apiClient.get('/courses/$id');

    return CourseModel.fromJson(response['data'] as Map<String, dynamic>);
  }

  // Membuat mata kuliah baru
  Future<CourseModel> createCourse({required String name}) async {
    final response = await apiClient.post('/courses', body: {'name': name});

    return CourseModel.fromJson(response['data'] as Map<String, dynamic>);
  }

  // Memperbarui mata kuliah
  Future<CourseModel> updateCourse({
    required int id,
    required String name,
  }) async {
    final response = await apiClient.put('/courses/$id', body: {'name': name});

    return CourseModel.fromJson(response['data'] as Map<String, dynamic>);
  }

  // Menghapus mata kuliah
  Future<void> deleteCourse(int id) async {
    await apiClient.delete('/courses/$id');
  }
}
