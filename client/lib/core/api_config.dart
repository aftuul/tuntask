class ApiConfig {
  // Alamat utama Laravel API
  static const String baseUrl = 'http://127.0.0.1:8000/api/v1';

  // Batas waktu request
  static const Duration timeout = Duration(seconds: 10);
}
