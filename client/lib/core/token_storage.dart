import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class TokenStorage {
  static const FlutterSecureStorage _storage = FlutterSecureStorage();

  static const String _tokenKey = 'auth_token';

  // Menyimpan token setelah login.
  Future<void> saveToken(String token) async {
    await _storage.write(key: _tokenKey, value: token);
  }

  // Mengambil token yang tersimpan.
  Future<String?> getToken() async {
    return await _storage.read(key: _tokenKey);
  }

  // Menghapus token saat logout.
  Future<void> deleteToken() async {
    await _storage.delete(key: _tokenKey);
  }

  // Memeriksa apakah token tersedia.
  Future<bool> hasToken() async {
    final token = await getToken();

    return token != null && token.isNotEmpty;
  }
}
