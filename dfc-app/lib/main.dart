import 'dart:io' show Platform;
import 'dart:ui' show PlatformDispatcher;
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'providers/dfc_provider.dart';
import 'screens/splash_screen.dart';
import 'services/api_service.dart';
import 'services/toast.dart';
import 'theme/apple_theme.dart';

/// Locks Android displays to the panel's highest native refresh rate (90 / 120 / 144 Hz)
/// via our built-in native Kotlin channel (`pk.dfc/display` in `MainActivity.kt`).
/// On iOS ProMotion devices, 120 Hz is unlocked natively via
/// `CADisableMinimumFrameDurationOnPhone = true` in `ios/Runner/Info.plist`.
Future<int?> _enableMaxRefreshRate() async {
  if (kIsWeb) return null;
  if (Platform.isIOS) return 120;
  if (!Platform.isAndroid) return null;
  try {
    const channel = MethodChannel('pk.dfc/display');
    final hz = await channel.invokeMethod<int>('setHighRefreshRate');
    return hz;
  } catch (_) {
    return null;
  }
}

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Resample touch events to display frame rate (eliminates micro-stutter on 90/120 Hz screens).
  GestureBinding.instance.resamplingEnabled = true;

  // Enable highest display refresh rate (90/120/144 Hz) on Android; iOS uses Info.plist ProMotion key.
  final detectedHz = await _enableMaxRefreshRate();

  // Portrait-first like a native food-delivery app.
  await SystemChrome.setPreferredOrientations(const [
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  // Edge-to-edge transparent system bars on Android 10+ and iPhone.
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);

  // Crash / error reporting to the DFC backend log.
  final reporter = DfcApiService();
  FlutterError.onError = (details) {
    FlutterError.presentError(details);
    reporter.reportError(details.exceptionAsString(), '${details.stack}');
  };
  PlatformDispatcher.instance.onError = (error, stack) {
    reporter.reportError(error.toString(), stack.toString());
    return true;
  };

  runApp(DfcApp(detectedRefreshHz: detectedHz));
}

class DfcApp extends StatelessWidget {
  final int? detectedRefreshHz;
  const DfcApp({super.key, this.detectedRefreshHz});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => DfcProvider(detectedRefreshHz: detectedRefreshHz),
      child: Consumer<DfcProvider>(
        builder: (context, provider, _) {
          return MaterialApp(
            title: 'DFC',
            scaffoldMessengerKey: dfcMessengerKey,
            debugShowCheckedModeBanner: false,
            theme: buildAppleTheme(),
            darkTheme: buildAppleDarkTheme(),
            themeMode: provider.themeMode,
            scrollBehavior: const DfcScrollBehavior(),
            builder: (context, child) {
              final mq = MediaQuery.of(context);
              final isDark = Theme.of(context).brightness == Brightness.dark;
              final isUrdu = provider.lang == 'ur';

              final overlayStyle = SystemUiOverlayStyle(
                statusBarColor: Colors.transparent,
                statusBarIconBrightness: isDark ? Brightness.light : Brightness.dark,
                statusBarBrightness: isDark ? Brightness.dark : Brightness.light,
                systemNavigationBarColor: Colors.transparent,
                systemNavigationBarIconBrightness: isDark ? Brightness.light : Brightness.dark,
                systemNavigationBarContrastEnforced: false,
              );

              return AnnotatedRegion<SystemUiOverlayStyle>(
                value: overlayStyle,
                child: Directionality(
                  textDirection: isUrdu ? TextDirection.rtl : TextDirection.ltr,
                  child: MediaQuery(
                    data: mq.copyWith(
                      textScaler: mq.textScaler.clamp(minScaleFactor: 0.9, maxScaleFactor: 1.2),
                    ),
                    child: child ?? const SizedBox.shrink(),
                  ),
                ),
              );
            },
            home: const SplashScreen(),
          );
        },
      ),
    );
  }
}
