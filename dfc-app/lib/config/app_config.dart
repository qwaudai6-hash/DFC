import 'dart:io' show Platform;
import 'package:flutter/foundation.dart' show kIsWeb;

class AppConfig {
  /// Override at build/run time:
  /// flutter run --dart-define=API_BASE_URL=https://your-dfc-domain.com
  /// Or for physical Android phone on same Wi-Fi:
  /// flutter run --dart-define=API_BASE_URL=http://192.168.1.X:3000
  static const String _envBaseUrl = String.fromEnvironment('API_BASE_URL');

  static String get apiBaseUrl {
    if (_envBaseUrl.isNotEmpty) {
      return _envBaseUrl.endsWith('/')
          ? _envBaseUrl.substring(0, _envBaseUrl.length - 1)
          : _envBaseUrl;
    }
    if (kIsWeb) return 'http://localhost:3000';
    if (Platform.isAndroid) return 'http://10.0.2.2:3000';
    return 'http://localhost:3000';
  }

  /// Resolves relative backend paths like `/images/pizza-crown.jpg` or `/uploads/...`
  static String resolveRemoteImageUrl(String path) {
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    final clean = path.startsWith('/') ? path : '/$path';
    return '$apiBaseUrl$clean';
  }

  /// Returns local bundled asset path when matching our built-in studio imagery
  static String? localAssetFor(String path) {
    if (path.startsWith('/images/')) {
      return 'assets$path';
    }
    return null;
  }
}
