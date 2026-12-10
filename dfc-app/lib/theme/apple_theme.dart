import 'package:flutter/cupertino.dart' show CupertinoPageTransitionsBuilder;
import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

class AppleColors {
  static const Color canvas = Color(0xFFFBFBFD);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color subtle = Color(0xFFF5F5F7);
  static const Color hairline = Color(0xFFE5E5EA);
  static const Color inkPrimary = Color(0xFF1D1D1F);
  static const Color inkSecondary = Color(0xFF6E6E73);
  static const Color inkTertiary = Color(0xFF86868B);
  static const Color obsidian = Color(0xFF111113);
  static const Color dfcRed = Color(0xFFD71920);
  static const Color dfcRedDark = Color(0xFFB8141A);
  static const Color emerald = Color(0xFF059669);
  static const Color amber = Color(0xFFD97706);

  // Apple OLED Dark palette
  static const Color darkCanvas = Color(0xFF000000);
  static const Color darkSurface = Color(0xFF1C1C1E);
  static const Color darkSubtle = Color(0xFF2C2C2E);
  static const Color darkHairline = Color(0xFF38383A);
  static const Color darkInkPrimary = Color(0xFFF5F5F7);
  static const Color darkInkSecondary = Color(0xFF98989D);
  static const Color darkInkTertiary = Color(0xFF636366);
}

/// Adaptive light/dark Apple color tokens accessible via `context.apple`.
class ApplePalette {
  final bool isDark;
  const ApplePalette(this.isDark);

  Color get canvas => isDark ? AppleColors.darkCanvas : AppleColors.canvas;
  Color get surface => isDark ? AppleColors.darkSurface : AppleColors.surface;
  Color get subtle => isDark ? AppleColors.darkSubtle : AppleColors.subtle;
  Color get hairline => isDark ? AppleColors.darkHairline : AppleColors.hairline;
  Color get inkPrimary => isDark ? AppleColors.darkInkPrimary : AppleColors.inkPrimary;
  Color get inkSecondary => isDark ? AppleColors.darkInkSecondary : AppleColors.inkSecondary;
  Color get inkTertiary => isDark ? AppleColors.darkInkTertiary : AppleColors.inkTertiary;
  Color get primaryPill => isDark ? AppleColors.darkInkPrimary : AppleColors.obsidian;
  Color get primaryPillInk => isDark ? AppleColors.obsidian : Colors.white;
}

extension ApplePaletteContext on BuildContext {
  ApplePalette get apple => ApplePalette(Theme.of(this).brightness == Brightness.dark);
}

String formatPkr(int amount) {
  final str = amount.toString();
  final buffer = StringBuffer();
  for (int i = 0; i < str.length; i++) {
    final posFromRight = str.length - i;
    buffer.write(str[i]);
    if (posFromRight > 1 && posFromRight % 3 == 1) {
      buffer.write(',');
    }
  }
  return 'Rs. ${buffer.toString()}';
}

/// Same silky 120Hz bounce-scroll feel on iPhone AND Android, with drag on mouse/touch.
class DfcScrollBehavior extends MaterialScrollBehavior {
  const DfcScrollBehavior();

  @override
  ScrollPhysics getScrollPhysics(BuildContext context) =>
      const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics());

  @override
  Widget buildOverscrollIndicator(BuildContext context, Widget child, ScrollableDetails details) => child;

  @override
  Set<PointerDeviceKind> get dragDevices => {
        PointerDeviceKind.touch,
        PointerDeviceKind.mouse,
        PointerDeviceKind.trackpad,
        PointerDeviceKind.stylus,
      };
}

ThemeData _buildTheme({required bool dark}) {
  final isIOS = defaultTargetPlatform == TargetPlatform.iOS;
  final canvas = dark ? AppleColors.darkCanvas : AppleColors.canvas;
  final surface = dark ? AppleColors.darkSurface : AppleColors.surface;
  final subtle = dark ? AppleColors.darkSubtle : AppleColors.subtle;
  final hairline = dark ? AppleColors.darkHairline : AppleColors.hairline;
  final inkPrimary = dark ? AppleColors.darkInkPrimary : AppleColors.inkPrimary;
  final inkTertiary = dark ? AppleColors.darkInkTertiary : AppleColors.inkTertiary;
  final primaryBtnBg = dark ? AppleColors.darkInkPrimary : AppleColors.obsidian;
  final primaryBtnFg = dark ? AppleColors.obsidian : Colors.white;

  return ThemeData(
    useMaterial3: true,
    brightness: dark ? Brightness.dark : Brightness.light,
    scaffoldBackgroundColor: canvas,
    // iOS-style 120Hz slide + edge-swipe-back on every platform (Android included).
    pageTransitionsTheme: const PageTransitionsTheme(
      builders: {
        TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
        TargetPlatform.android: CupertinoPageTransitionsBuilder(),
        TargetPlatform.macOS: CupertinoPageTransitionsBuilder(),
        TargetPlatform.linux: CupertinoPageTransitionsBuilder(),
        TargetPlatform.windows: CupertinoPageTransitionsBuilder(),
      },
    ),
    splashFactory: isIOS ? NoSplash.splashFactory : InkSparkle.splashFactory,
    highlightColor: Colors.transparent,
    materialTapTargetSize: MaterialTapTargetSize.padded,
    colorScheme: ColorScheme.fromSeed(
      seedColor: AppleColors.dfcRed,
      brightness: dark ? Brightness.dark : Brightness.light,
      primary: primaryBtnBg,
      secondary: AppleColors.dfcRed,
      surface: surface,
      onSurface: inkPrimary,
    ),
    appBarTheme: AppBarTheme(
      backgroundColor: Colors.transparent,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      foregroundColor: inkPrimary,
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: dark ? AppleColors.darkSurface : AppleColors.obsidian,
      contentTextStyle: const TextStyle(color: Colors.white, fontSize: 13.5),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
    ),
    navigationBarTheme: NavigationBarThemeData(
      labelTextStyle: WidgetStateProperty.resolveWith(
        (states) => TextStyle(
          fontSize: 11,
          fontWeight: states.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w500,
          color: states.contains(WidgetState.selected) ? inkPrimary : inkTertiary,
        ),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: subtle,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: hairline),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: hairline),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: primaryBtnBg, width: 1.4),
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: primaryBtnBg,
        foregroundColor: primaryBtnFg,
        elevation: 0,
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 15),
        shape: const StadiumBorder(),
        textStyle: const TextStyle(
          fontSize: 15,
          fontWeight: FontWeight.w600,
          letterSpacing: -0.2,
        ),
      ),
    ),
  );
}

ThemeData buildAppleTheme() => _buildTheme(dark: false);
ThemeData buildAppleDarkTheme() => _buildTheme(dark: true);
