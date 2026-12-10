import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/dfc_provider.dart';
import '../services/l10n.dart';
import '../theme/apple_theme.dart';
import '../widgets/motion.dart';
import 'account_screen.dart';
import 'cart_screen.dart';
import 'home_screen.dart';
import 'rider_dashboard_screen.dart';
import 'track_order_screen.dart';

class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> with SingleTickerProviderStateMixin {
  late final AnimationController _fade = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 220),
    value: 1,
  );
  late final Animation<double> _fadeCurve = CurvedAnimation(parent: _fade, curve: Curves.easeOut);
  int _lastIndex = 0;

  @override
  void dispose() {
    _fade.dispose();
    super.dispose();
  }

  static const _pages = [
    HomeScreen(),
    CartScreen(),
    TrackOrderScreen(),
    AccountScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<DfcProvider>();
    final p = context.apple;

    // Riders get a dedicated focused console (with Sign Out back to the Customer app).
    if (provider.isRiderLoggedIn) {
      return const RiderDashboardScreen();
    }

    if (provider.activeTabIndex != _lastIndex) {
      _lastIndex = provider.activeTabIndex;
      _fade.forward(from: 0.0);
    }

    return Scaffold(
      body: FadeTransition(
        opacity: Tween<double>(begin: 0.72, end: 1).animate(_fadeCurve),
        child: IndexedStack(index: provider.activeTabIndex, children: _pages),
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: p.surface,
          border: Border(top: BorderSide(color: p.hairline, width: 0.6)),
        ),
        child: NavigationBar(
          height: 64,
          elevation: 0,
          backgroundColor: p.surface,
          surfaceTintColor: Colors.transparent,
          indicatorColor: p.subtle,
          selectedIndex: provider.activeTabIndex,
          onDestinationSelected: (i) {
            if (i != provider.activeTabIndex) Haptics.tap();
            provider.setTab(i);
          },
          destinations: [
            NavigationDestination(
              icon: const Icon(CupertinoIcons.flame),
              selectedIcon: const Icon(CupertinoIcons.flame_fill, color: AppleColors.dfcRed),
              label: context.tr('menu'),
            ),
            NavigationDestination(
              icon: Badge(
                isLabelVisible: provider.itemCount > 0,
                backgroundColor: AppleColors.dfcRed,
                label: Text('${provider.itemCount}'),
                child: const Icon(CupertinoIcons.bag),
              ),
              selectedIcon: Badge(
                isLabelVisible: provider.itemCount > 0,
                backgroundColor: AppleColors.dfcRed,
                label: Text('${provider.itemCount}'),
                child: Icon(CupertinoIcons.bag_fill, color: p.inkPrimary),
              ),
              label: context.tr('bag'),
            ),
            NavigationDestination(
              icon: const Icon(CupertinoIcons.location),
              selectedIcon: Icon(CupertinoIcons.location_fill, color: p.inkPrimary),
              label: context.tr('track'),
            ),
            NavigationDestination(
              icon: const Icon(CupertinoIcons.person_circle),
              selectedIcon: Icon(CupertinoIcons.person_circle_fill, color: p.inkPrimary),
              label: context.tr('account'),
            ),
          ],
        ),
      ),
    );
  }
}
