import 'package:flutter_test/flutter_test.dart';
import 'package:dfc_app/main.dart';

void main() {
  testWidgets('DFC app boots cleanly with splash branding', (WidgetTester tester) async {
    await tester.pumpWidget(const DfcApp(detectedRefreshHz: 120));
    expect(find.text('DFC'), findsOneWidget);
    // Advance past the 1050ms splash timer so no pending timers remain
    await tester.pump(const Duration(milliseconds: 1200));
    await tester.pump(const Duration(milliseconds: 400));
  });
}
