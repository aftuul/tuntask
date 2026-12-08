import 'package:flutter/foundation.dart';

class ApiConfig {
  static const int port = 8000;
  static const String apiPrefix = '/api/v1';
  static const Duration timeout = Duration(seconds: 15);

  static String get _host {
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return '10.0.2.2';
    }
    return '127.0.0.1';
  }

  static String get baseUrl => 'http://$_host:$port$apiPrefix';
}