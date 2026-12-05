import '../core/api_client.dart';
import '../models/user_model.dart';

class AuthRepository {
  final ApiClient apiClient;

  AuthRepository({required this.apiClient});

  // LOGIN
  Future<UserModel> login({
    required String email,
    required String password,
  }) async {
    final response = await apiClient.post(
      '/login',
      body: {'email': email, 'password': password},
    );

    final data = _getData(response);

    final token = data['token']?.toString();
    if (token == null || token.isEmpty) {
      throw Exception('Token login tidak ditemukan.');
    }

    await apiClient.saveToken(token);

    return UserModel.fromJson(Map<String, dynamic>.from(data['user'] as Map));
  }

  // REGISTER
  Future<UserModel> register({
    required String name,
    required String email,
    String? phone,
    required String password,
    required String passwordConfirmation,
  }) async {
    final body = <String, dynamic>{
      'name': name,
      'email': email,
      'password': password,
      'password_confirmation': passwordConfirmation,
    };

    if (phone != null && phone.trim().isNotEmpty) {
      body['phone'] = phone.trim();
    }

    final response = await apiClient.post('/register', body: body);

    final data = _getData(response);

    final token = data['token']?.toString();
    if (token == null || token.isEmpty) {
      throw Exception('Token registrasi tidak ditemukan.');
    }

    await apiClient.saveToken(token);

    return UserModel.fromJson(Map<String, dynamic>.from(data['user'] as Map));
  }

  // LOGOUT
  Future<void> logout() async {
    try {
      await apiClient.post('/logout');
    } finally {
      await apiClient.clearAllTokens();
    }
  }

  // MENGAMBIL DATA PENGGUNA YANG SEDANG LOGIN
  Future<UserModel> getMe() async {
    final response = await apiClient.get('/me');

    final data = _getData(response);

    return UserModel.fromJson(Map<String, dynamic>.from(data as Map));
  }

  // MEMULIHKAN SESI LOGIN
  Future<UserModel?> restoreSession() async {
    await apiClient.restoreToken();

    if (apiClient.token == null || apiClient.token!.isEmpty) {
      return null;
    }

    return getMe();
  }

  // MEMBACA BAGIAN DATA DARI RESPONS API
  Map<String, dynamic> _getData(dynamic response) {
    if (response is! Map || response['data'] is! Map) {
      throw Exception('Format respons API tidak sesuai.');
    }

    return Map<String, dynamic>.from(response['data'] as Map);
  }
}
