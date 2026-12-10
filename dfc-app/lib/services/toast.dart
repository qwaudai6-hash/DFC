import 'package:flutter/material.dart';
import '../theme/apple_theme.dart';

/// Global messenger so background watchers (order status, new rider order)
/// can show an Apple-style banner from anywhere.
final GlobalKey<ScaffoldMessengerState> dfcMessengerKey = GlobalKey<ScaffoldMessengerState>();

void showDfcBanner(String title, String body, {Color color = AppleColors.obsidian}) {
  final m = dfcMessengerKey.currentState;
  if (m == null) return;
  m.hideCurrentSnackBar();
  m.showSnackBar(
    SnackBar(
      duration: const Duration(seconds: 5),
      backgroundColor: color,
      margin: const EdgeInsets.fromLTRB(14, 0, 14, 84),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
          const SizedBox(height: 2),
          Text(body, style: const TextStyle(fontSize: 12.5)),
        ],
      ),
    ),
  );
}
