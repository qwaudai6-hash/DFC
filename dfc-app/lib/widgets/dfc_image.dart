import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../theme/apple_theme.dart';

/// Displays bundled studio assets cleanly and falls back to backend network URLs
/// for custom photos uploaded via the DFC Admin Panel.
///
/// Optimised: decodes images at display size (saves RAM on low-end Android),
/// fades them in, and shows a soft placeholder while loading.
class DfcFoodImage extends StatelessWidget {
  final String imageUrl;
  final BoxFit fit;
  final double? width;
  final double? height;

  /// Logical width hint used to decode at the right resolution. Defaults to 700.
  final int decodeWidth;

  const DfcFoodImage({
    super.key,
    required this.imageUrl,
    this.fit = BoxFit.cover,
    this.width,
    this.height,
    this.decodeWidth = 700,
  });

  Widget _frame(BuildContext context, Widget child, int? frame, bool sync) {
    if (sync) return child;
    return AnimatedOpacity(
      opacity: frame == null ? 0 : 1,
      duration: const Duration(milliseconds: 320),
      curve: Curves.easeOut,
      child: child,
    );
  }

  Widget _placeholder() => Container(
        width: width,
        height: height,
        color: AppleColors.subtle,
        child: const Icon(Icons.local_pizza_rounded, color: AppleColors.inkTertiary, size: 32),
      );

  @override
  Widget build(BuildContext context) {
    final dpr = MediaQuery.devicePixelRatioOf(context).clamp(1.0, 3.0);
    final cacheW = ((width ?? decodeWidth) * dpr).round();
    final localAsset = AppConfig.localAssetFor(imageUrl);

    return Container(
      width: width,
      height: height,
      color: AppleColors.subtle,
      child: localAsset != null
          ? Image.asset(
              localAsset,
              width: width,
              height: height,
              fit: fit,
              cacheWidth: cacheW,
              gaplessPlayback: true,
              frameBuilder: _frame,
              errorBuilder: (_, __, ___) => _network(cacheW),
            )
          : _network(cacheW),
    );
  }

  Widget _network(int cacheW) {
    return Image.network(
      AppConfig.resolveRemoteImageUrl(imageUrl),
      width: width,
      height: height,
      fit: fit,
      cacheWidth: cacheW,
      gaplessPlayback: true,
      frameBuilder: _frame,
      errorBuilder: (_, __, ___) => _placeholder(),
    );
  }
}
