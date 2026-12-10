import 'dart:convert';
import 'dart:io' show Platform;
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;
import '../config/app_config.dart';

/// Push notification registration bridge for Firebase Cloud Messaging (FCM).
///
/// In-app live status alerts run automatically via DfcProvider's order/rider watchers.
/// Once you add Firebase (`google-services.json` + `GoogleService-Info.plist`) and
/// `firebase_messaging`, pass the obtained FCM token to [registerDeviceToken] so the
/// DFC backend can push background alerts even when the app is closed.
class DfcNotificationService {
  static Future<void> registerDeviceToken({
    required String fcmToken,
    required String role, // CUSTOMER | RIDER
    String? phone,
    String? branchId,
  }) async {
    try {
      final platform = kIsWeb
          ? 'web'
          : Platform.isIOS
              ? 'ios'
              : 'android';
      await http
          .post(
            Uri.parse('${AppConfig.apiBaseUrl}/api/v1/devices/register'),
            headers: const {
              'Content-Type': 'application/json',
              'X-Client-Source': 'FLUTTER_APP',
            },
            body: jsonEncode({
              'token': fcmToken,
              'role': role,
              'platform': platform,
              if (phone != null && phone.isNotEmpty) 'phone': phone,
              if (branchId != null && branchId.isNotEmpty) 'branchId': branchId,
            }),
          )
          .timeout(const Duration(seconds: 6));
    } catch (_) {
      // Non-fatal
    }
  }
}
