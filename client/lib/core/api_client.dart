import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import 'api_config.dart';
import 'api_exception.dart';
import 'token_storage.dart';

class ApiClient {
  final http.Client _client;
  final TokenStorage _tokenStorage;

  String? _token;

  ApiClient({http.Client? client, TokenStorage? tokenStorage})
    : _client = client ?? http.Client(),
      _tokenStorage = tokenStorage ?? TokenStorage();

  // Mengatur token di memori.
  void setToken(String token) {
    _token = token;
  }

  // Mengambil token yang sedang digunakan.
  String? get token => _token;

  // Menghapus token dari memori.
  void clearToken() {
    _token = null;
  }

  // Menyimpan token ke memori dan secure storage.
  Future<void> saveToken(String token) async {
    setToken(token);
    await _tokenStorage.saveToken(token);
  }

  // Memulihkan token ketika aplikasi dibuka kembali.
  Future<void> restoreToken() async {
    final savedToken = await _tokenStorage.getToken();

    if (savedToken != null && savedToken.isNotEmpty) {
      setToken(savedToken);
    }
  }

  // Menghapus token dari memori dan secure storage.
  Future<void> clearAllTokens() async {
    clearToken();
    await _tokenStorage.deleteToken();
  }

  // Header untuk setiap request API.
  Map<String, String> get _headers {
    final headers = <String, String>{
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    };

    if (_token != null && _token!.isNotEmpty) {
      headers['Authorization'] = 'Bearer $_token';
    }

    return headers;
  }

  // GET
  Future<dynamic> get(String endpoint) async {
    return _sendRequest('GET', endpoint);
  }

  // POST
  Future<dynamic> post(String endpoint, {Map<String, dynamic>? body}) async {
    return _sendRequest('POST', endpoint, body: body);
  }

  // PUT
  Future<dynamic> put(String endpoint, {Map<String, dynamic>? body}) async {
    return _sendRequest('PUT', endpoint, body: body);
  }

  // PATCH
  Future<dynamic> patch(String endpoint, {Map<String, dynamic>? body}) async {
    return _sendRequest('PATCH', endpoint, body: body);
  }

  // DELETE
  Future<dynamic> delete(String endpoint) async {
    return _sendRequest('DELETE', endpoint);
  }

  // Mengirim request ke Laravel API.
  Future<dynamic> _sendRequest(
    String method,
    String endpoint, {
    Map<String, dynamic>? body,
  }) async {
    final uri = Uri.parse('${ApiConfig.baseUrl}$endpoint');

    try {
      late http.Response response;

      switch (method) {
        case 'GET':
          response = await _client
              .get(uri, headers: _headers)
              .timeout(ApiConfig.timeout);
          break;

        case 'POST':
          response = await _client
              .post(
                uri,
                headers: _headers,
                body: body == null ? null : jsonEncode(body),
              )
              .timeout(ApiConfig.timeout);
          break;

        case 'PUT':
          response = await _client
              .put(
                uri,
                headers: _headers,
                body: body == null ? null : jsonEncode(body),
              )
              .timeout(ApiConfig.timeout);
          break;

        case 'PATCH':
          response = await _client
              .patch(
                uri,
                headers: _headers,
                body: body == null ? null : jsonEncode(body),
              )
              .timeout(ApiConfig.timeout);
          break;

        case 'DELETE':
          response = await _client
              .delete(uri, headers: _headers)
              .timeout(ApiConfig.timeout);
          break;

        default:
          throw ApiException('HTTP method tidak didukung: $method');
      }

      return await _handleResponse(response);
    } on TimeoutException {
      throw ApiException('Koneksi ke server timeout. Coba lagi.');
    } on http.ClientException {
      throw ApiException('Tidak dapat terhubung ke server.');
    } on FormatException {
      throw ApiException('Format respons server tidak valid.');
    }
  }

  // Memproses respons dari Laravel.
  Future<dynamic> _handleResponse(http.Response response) async {
    dynamic responseData;

    if (response.body.isNotEmpty) {
      try {
        responseData = jsonDecode(response.body);
      } on FormatException {
        if (response.statusCode >= 200 && response.statusCode < 300) {
          return response.body;
        }

        throw ApiException(
          'Respons server tidak valid.',
          statusCode: response.statusCode,
        );
      }
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return responseData;
    }

    final message = responseData is Map
        ? responseData['message']?.toString() ??
              'Terjadi kesalahan pada server.'
        : 'Terjadi kesalahan pada server.';

    final errors = responseData is Map && responseData['errors'] is Map
        ? Map<String, dynamic>.from(responseData['errors'])
        : null;

    switch (response.statusCode) {
      case 401:
        await clearAllTokens();
        throw UnauthorizedException(message);

      case 403:
        throw ForbiddenException(message);

      case 404:
        throw NotFoundException(message);

      case 409:
        throw ConflictException(message);

      case 422:
        throw ValidationException(message, errors);

      case 429:
        throw RateLimitException(message);

      default:
        if (response.statusCode >= 500) {
          throw ServerException(message);
        }

        throw ApiException(
          message,
          statusCode: response.statusCode,
          errors: errors,
        );
    }
  }

  // Menutup HTTP client.
  void dispose() {
    _client.close();
  }
}
```[cite: 4]