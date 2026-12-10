import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/dfc_models.dart';
import '../providers/dfc_provider.dart';
import '../services/l10n.dart';
import '../theme/apple_theme.dart';
import '../widgets/area_picker_sheet.dart';
import '../widgets/dfc_image.dart';
import '../widgets/motion.dart';
import '../widgets/product_customize_sheet.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  String activeCategorySlug = 'all'; // 'all' | 'favourites' | category.slug
  String searchQuery = '';
  int bannerIndex = 0;
  final PageController _bannerController = PageController(viewportFraction: 0.92);

  @override
  void dispose() {
    _bannerController.dispose();
    super.dispose();
  }

  Future<void> _handleQuickGps(DfcProvider provider) async {
    Haptics.tap();
    try {
      final msg = await provider.detectGpsAndConnectNearestBranch();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString().replaceFirst('Exception: ', '')),
          backgroundColor: AppleColors.dfcRed,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<DfcProvider>();
    final p = context.apple;

    if (provider.loading) {
      return const Scaffold(body: MenuSkeleton());
    }

    if (provider.error != null) {
      return Scaffold(
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(CupertinoIcons.wifi_slash, size: 42, color: AppleColors.dfcRed),
                const SizedBox(height: 14),
                Text(
                  'Unable to connect to DFC Server',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600, color: p.inkPrimary),
                ),
                const SizedBox(height: 6),
                Text(
                  provider.error!,
                  textAlign: TextAlign.center,
                  style: TextStyle(color: p.inkSecondary, fontSize: 13),
                ),
                const SizedBox(height: 20),
                ElevatedButton(
                  onPressed: () => provider.loadInitialData(),
                  child: const Text('Retry Connection'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final store = provider.store;
    final activeBranch = provider.selectedBranch;
    final activePhone = activeBranch?.phonePrimary ?? store?.phonePrimary ?? '03103377882';
    final activeAddress = activeBranch?.address ?? store?.address ?? 'Delhi Mall, Pakpattan Chowk';
    final activeCity = activeBranch?.city ?? 'Depalpur';
    final activeHours = activeBranch != null
        ? '${activeBranch.openingTime} – ${activeBranch.closingTime}'
        : '${store?.openingTime ?? '10:00 AM'} – ${store?.closingTime ?? '01:00 AM'}';

    final effectiveSlug = (activeCategorySlug == 'all' ||
            activeCategorySlug == 'favourites' ||
            provider.categories.any((c) => c.slug == activeCategorySlug))
        ? activeCategorySlug
        : 'all';

    final List<MenuCategory> filteredCategories;
    if (effectiveSlug == 'favourites') {
      final q = searchQuery.trim().toLowerCase();
      final favs = provider.favouriteProducts
          .where((prod) =>
              q.isEmpty ||
              prod.name.toLowerCase().contains(q) ||
              prod.description.toLowerCase().contains(q))
          .toList();
      filteredCategories = favs.isEmpty
          ? []
          : [
              MenuCategory(
                id: 'favourites',
                name: context.tr('favourites'),
                slug: 'favourites',
                description: 'Your saved DFC favourites for instant ordering',
                products: favs,
              ),
            ];
    } else {
      filteredCategories = provider.categories
          .where((c) => effectiveSlug == 'all' || c.slug == effectiveSlug)
          .map((c) {
            if (searchQuery.trim().isEmpty) return c;
            final q = searchQuery.toLowerCase();
            return MenuCategory(
              id: c.id,
              name: c.name,
              slug: c.slug,
              description: c.description,
              products: c.products
                  .where((prod) =>
                      prod.name.toLowerCase().contains(q) ||
                      prod.description.toLowerCase().contains(q) ||
                      (prod.badge?.toLowerCase().contains(q) ?? false))
                  .toList(),
            );
          })
          .where((c) => c.products.isNotEmpty)
          .toList();
    }

    return Scaffold(
      body: RefreshIndicator(
        color: p.primaryPill,
        onRefresh: provider.loadInitialData,
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
          slivers: [
            // Apple-clean Unified "DFC" Top App Bar
            SliverAppBar(
              pinned: true,
              backgroundColor: p.canvas.withValues(alpha: 0.94),
              toolbarHeight: 72,
              titleSpacing: 16,
              title: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: AppleColors.obsidian,
                      borderRadius: BorderRadius.circular(13),
                      border: p.isDark ? Border.all(color: p.hairline) : null,
                    ),
                    alignment: Alignment.center,
                    child: const Text(
                      'DFC',
                      style: TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w800,
                        fontSize: 13,
                        letterSpacing: -0.5,
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: GestureDetector(
                      onTap: () {
                        Haptics.tap();
                        showAreaPickerSheet(context);
                      },
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(
                                provider.orderType == 'PICKUP'
                                    ? '${context.tr('pickup')} · $activeCity'
                                    : '${context.tr('deliver_to')} · $activeCity',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: AppleColors.dfcRed,
                                ),
                              ),
                              const SizedBox(width: 2),
                              const Icon(
                                CupertinoIcons.chevron_down,
                                size: 12,
                                color: AppleColors.dfcRed,
                              ),
                            ],
                          ),
                          Text(
                            provider.orderType == 'PICKUP'
                                ? activeAddress
                                : (provider.selectedArea?.name ?? 'Select Delivery Area'),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              color: p.inkPrimary,
                              letterSpacing: -0.2,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Detect Nearest DFC via GPS',
                    onPressed: provider.locatingGps ? null : () => _handleQuickGps(provider),
                    icon: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: provider.userLat != null
                            ? AppleColors.emerald.withValues(alpha: 0.16)
                            : p.subtle,
                        shape: BoxShape.circle,
                      ),
                      child: provider.locatingGps
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CupertinoActivityIndicator(radius: 8),
                            )
                          : Icon(
                              CupertinoIcons.location_fill,
                              size: 16,
                              color: provider.userLat != null ? AppleColors.emerald : p.inkPrimary,
                            ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Call DFC',
                    onPressed: () => launchUrl(Uri.parse('tel:$activePhone')),
                    icon: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: p.subtle,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        CupertinoIcons.phone_fill,
                        size: 16,
                        color: p.inkPrimary,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Spotlight Search Bar
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
                child: CupertinoSearchTextField(
                  placeholder: context.tr('search_hint'),
                  style: TextStyle(color: p.inkPrimary, fontSize: 14),
                  placeholderStyle: TextStyle(color: p.inkTertiary, fontSize: 14),
                  itemColor: p.inkSecondary,
                  backgroundColor: p.subtle,
                  borderRadius: BorderRadius.circular(16),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                  onChanged: (v) => setState(() => searchQuery = v),
                ),
              ),
            ),

            // Editorial Hero Carousel
            if (provider.banners.isNotEmpty && searchQuery.isEmpty)
              SliverToBoxAdapter(
                child: Column(
                  children: [
                    SizedBox(
                      height: 205,
                      child: PageView.builder(
                        controller: _bannerController,
                        onPageChanged: (i) => setState(() => bannerIndex = i),
                        itemCount: provider.banners.length,
                        itemBuilder: (_, idx) {
                          final b = provider.banners[idx];
                          return Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 5),
                            child: PressableScale(
                              haptic: true,
                              pressedScale: 0.985,
                              onTap: () => setState(() => activeCategorySlug = b.ctaCategorySlug),
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(26),
                                child: Stack(
                                  fit: StackFit.expand,
                                  children: [
                                    DfcFoodImage(imageUrl: b.imageUrl),
                                    DecoratedBox(
                                      decoration: BoxDecoration(
                                        gradient: LinearGradient(
                                          begin: Alignment.centerLeft,
                                          end: Alignment.centerRight,
                                          colors: [
                                            const Color(0xFF0E0E10).withValues(alpha: 0.92),
                                            const Color(0xFF0E0E10).withValues(alpha: 0.55),
                                            Colors.transparent,
                                          ],
                                        ),
                                      ),
                                    ),
                                    Padding(
                                      padding: const EdgeInsets.all(20),
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        mainAxisAlignment: MainAxisAlignment.end,
                                        children: [
                                          Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 10,
                                              vertical: 4,
                                            ),
                                            decoration: BoxDecoration(
                                              color: AppleColors.dfcRed,
                                              borderRadius: BorderRadius.circular(20),
                                            ),
                                            child: Text(
                                              b.badge,
                                              style: const TextStyle(
                                                color: Colors.white,
                                                fontSize: 11,
                                                fontWeight: FontWeight.w600,
                                              ),
                                            ),
                                          ),
                                          const SizedBox(height: 8),
                                          Text(
                                            b.title,
                                            maxLines: 2,
                                            style: const TextStyle(
                                              color: Colors.white,
                                              fontSize: 22,
                                              fontWeight: FontWeight.w700,
                                              height: 1.1,
                                              letterSpacing: -0.5,
                                            ),
                                          ),
                                          const SizedBox(height: 6),
                                          Text(
                                            b.subtitle,
                                            maxLines: 2,
                                            overflow: TextOverflow.ellipsis,
                                            style: TextStyle(
                                              color: Colors.white.withValues(alpha: 0.78),
                                              fontSize: 12,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(
                        provider.banners.length,
                        (i) => AnimatedContainer(
                          duration: const Duration(milliseconds: 220),
                          margin: const EdgeInsets.symmetric(horizontal: 3),
                          width: i == bannerIndex ? 22 : 6,
                          height: 6,
                          decoration: BoxDecoration(
                            color: i == bannerIndex ? p.primaryPill : p.hairline,
                            borderRadius: BorderRadius.circular(6),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),

            // Horizontal Category Pills (All Menu + Favourites + Categories)
            SliverToBoxAdapter(
              child: SizedBox(
                height: 54,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                  children: [
                    _CategoryPill(
                      label: context.tr('all_menu'),
                      active: activeCategorySlug == 'all',
                      onTap: () => setState(() => activeCategorySlug = 'all'),
                    ),
                    _CategoryPill(
                      label:
                          '♥ ${context.tr('favourites')}${provider.favouriteIds.isNotEmpty ? ' (${provider.favouriteIds.length})' : ''}',
                      active: activeCategorySlug == 'favourites',
                      accentRed: true,
                      onTap: () => setState(() => activeCategorySlug = 'favourites'),
                    ),
                    ...provider.categories.map(
                      (c) => _CategoryPill(
                        label: c.name,
                        active: activeCategorySlug == c.slug,
                        onTap: () => setState(() => activeCategorySlug = c.slug),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Empty Favourites helper state
            if (activeCategorySlug == 'favourites' && filteredCategories.isEmpty)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 20, 16, 24),
                  child: Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: p.surface,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: p.hairline),
                    ),
                    child: Column(
                      children: [
                        const Icon(CupertinoIcons.heart, size: 34, color: AppleColors.dfcRed),
                        const SizedBox(height: 10),
                        Text(
                          'No favourites saved yet',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: p.inkPrimary),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Tap the heart icon on any pizza, burger, or deal to save it here.',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 12.5, color: p.inkSecondary),
                        ),
                        const SizedBox(height: 14),
                        ElevatedButton(
                          onPressed: () => setState(() => activeCategorySlug = 'all'),
                          child: Text(context.tr('browse_menu')),
                        ),
                      ],
                    ),
                  ),
                ),
              ),

            // Categorized Product Sections
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, index) {
                    final cat = filteredCategories[index];
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 24),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            cat.name,
                            style: TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -0.6,
                              color: p.inkPrimary,
                            ),
                          ),
                          if (cat.description.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.only(top: 2),
                              child: Text(
                                cat.description,
                                style: TextStyle(fontSize: 13, color: p.inkSecondary),
                              ),
                            ),
                          const SizedBox(height: 12),
                          ...cat.products.asMap().entries.map(
                            (e) => FadeSlideIn(
                              index: e.key,
                              child: _AppleProductRowCard(
                                product: e.value,
                                isFavourite: provider.isFavourite(e.value.id),
                                addLabel: context.tr('add'),
                                onToggleFavourite: () => provider.toggleFavourite(e.value.id),
                                onTap: () => showProductCustomizeSheet(context, e.value),
                              ),
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                  childCount: filteredCategories.length,
                ),
              ),
            ),

            // Unified "DFC" Pinned Location Footer Card
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 115),
                child: Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: p.surface,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: p.hairline),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              Container(
                                width: 34,
                                height: 34,
                                decoration: BoxDecoration(
                                  color: AppleColors.obsidian,
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                alignment: Alignment.center,
                                child: const Text(
                                  'DFC',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w800,
                                    fontSize: 11,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'DFC',
                                    style: TextStyle(
                                      fontSize: 17,
                                      fontWeight: FontWeight.w700,
                                      letterSpacing: -0.4,
                                      color: p.inkPrimary,
                                    ),
                                  ),
                                  Text(
                                    'Delhi Fried Chicken · $activeCity',
                                    style: TextStyle(fontSize: 12, color: p.inkSecondary),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: (activeBranch?.isOpen ?? true)
                                  ? AppleColors.emerald.withValues(alpha: 0.14)
                                  : AppleColors.dfcRed.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              (activeBranch?.isOpen ?? true) ? 'Open Now' : 'Closed',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: (activeBranch?.isOpen ?? true)
                                    ? AppleColors.emerald
                                    : AppleColors.dfcRed,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          const Icon(CupertinoIcons.map_pin_ellipse,
                              size: 16, color: AppleColors.dfcRed),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              activeAddress,
                              style: TextStyle(
                                fontSize: 13,
                                color: p.inkPrimary,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          Icon(CupertinoIcons.clock, size: 15, color: p.inkSecondary),
                          const SizedBox(width: 8),
                          Text(
                            '$activeHours · Est. ~${activeBranch?.deliveryTimeMins ?? 35} mins',
                            style: TextStyle(fontSize: 12, color: p.inkSecondary),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: () {
                                final lat = activeBranch?.latitude ?? 30.6736831;
                                final lng = activeBranch?.longitude ?? 73.6487707;
                                launchUrl(
                                  Uri.parse('https://www.google.com/maps/search/?api=1&query=$lat,$lng'),
                                  mode: LaunchMode.externalApplication,
                                );
                              },
                              icon: const Icon(CupertinoIcons.map, size: 15),
                              label: const Text('Pin on Maps', style: TextStyle(fontSize: 13)),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: ElevatedButton.icon(
                              onPressed: () => showAreaPickerSheet(context),
                              style: ElevatedButton.styleFrom(
                                padding: const EdgeInsets.symmetric(vertical: 11),
                              ),
                              icon: const Icon(CupertinoIcons.location, size: 15),
                              label: const Text('Change Area', style: TextStyle(fontSize: 13)),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),

      // Floating Apple View Bag Bar
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: AnimatedSwitcher(
        duration: const Duration(milliseconds: 280),
        switchInCurve: Curves.easeOutBack,
        transitionBuilder: (child, anim) => SlideTransition(
          position: Tween<Offset>(begin: const Offset(0, 1.2), end: Offset.zero).animate(anim),
          child: FadeTransition(opacity: anim, child: child),
        ),
        child: provider.itemCount > 0
            ? Padding(
                key: const ValueKey('bag-bar'),
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: PressableScale(
                  haptic: true,
                  pressedScale: 0.98,
                  onTap: () => provider.setTab(1),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 15),
                    decoration: BoxDecoration(
                      color: AppleColors.obsidian,
                      borderRadius: BorderRadius.circular(30),
                      border: p.isDark ? Border.all(color: p.hairline) : null,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.28),
                          blurRadius: 24,
                          offset: const Offset(0, 10),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                              decoration: BoxDecoration(
                                color: AppleColors.dfcRed,
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Text(
                                '${provider.itemCount}',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Text(
                              context.tr('view_bag'),
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w600,
                                fontSize: 15,
                              ),
                            ),
                          ],
                        ),
                        Text(
                          formatPkr(provider.total),
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                            fontSize: 15,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              )
            : const SizedBox.shrink(key: ValueKey('no-bag')),
      ),
    );
  }
}

class _CategoryPill extends StatelessWidget {
  final String label;
  final bool active;
  final bool accentRed;
  final VoidCallback onTap;

  const _CategoryPill({
    required this.label,
    required this.active,
    this.accentRed = false,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final p = context.apple;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: GestureDetector(
        onTap: () {
          Haptics.tap();
          onTap();
        },
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
          decoration: BoxDecoration(
            color: active ? (accentRed ? AppleColors.dfcRed : p.primaryPill) : p.subtle,
            borderRadius: BorderRadius.circular(24),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: active
                  ? (accentRed ? Colors.white : p.primaryPillInk)
                  : p.inkPrimary,
            ),
          ),
        ),
      ),
    );
  }
}

class _AppleProductRowCard extends StatelessWidget {
  final MenuProduct product;
  final bool isFavourite;
  final String addLabel;
  final VoidCallback onToggleFavourite;
  final VoidCallback onTap;

  const _AppleProductRowCard({
    required this.product,
    required this.isFavourite,
    required this.addLabel,
    required this.onToggleFavourite,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final p = context.apple;
    return RepaintBoundary(
      child: PressableScale(
        haptic: true,
        onTap: onTap,
        child: Container(
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: p.surface,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: p.hairline.withValues(alpha: 0.75)),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: p.isDark ? 0.22 : 0.03),
                blurRadius: 14,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Row(
            children: [
              Stack(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: SizedBox(
                      width: 96,
                      height: 96,
                      child: DfcFoodImage(imageUrl: product.imageUrl, decodeWidth: 260),
                    ),
                  ),
                  Positioned(
                    top: 6,
                    right: 6,
                    child: GestureDetector(
                      onTap: onToggleFavourite,
                      child: AnimatedScale(
                        scale: isFavourite ? 1.1 : 1.0,
                        duration: const Duration(milliseconds: 160),
                        curve: Curves.easeOutBack,
                        child: Container(
                          width: 28,
                          height: 28,
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: 0.55),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            isFavourite ? CupertinoIcons.heart_fill : CupertinoIcons.heart,
                            size: 14,
                            color: isFavourite ? AppleColors.dfcRed : Colors.white,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (product.badge != null)
                      Container(
                        margin: const EdgeInsets.only(bottom: 4),
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: p.subtle,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          product.badge!,
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w600,
                            color: AppleColors.dfcRed,
                          ),
                        ),
                      ),
                    Text(
                      product.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        letterSpacing: -0.3,
                        color: p.inkPrimary,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      product.description,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 12,
                        height: 1.35,
                        color: p.inkSecondary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Text(
                              product.variants.isNotEmpty
                                  ? 'From ${formatPkr(product.startingPrice)}'
                                  : formatPkr(product.basePrice),
                              style: TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w700,
                                color: p.inkPrimary,
                              ),
                            ),
                            if (product.compareAtPrice != null &&
                                product.compareAtPrice! > product.startingPrice) ...[
                              const SizedBox(width: 6),
                              Text(
                                formatPkr(product.compareAtPrice!),
                                style: TextStyle(
                                  fontSize: 11,
                                  color: p.inkTertiary,
                                  decoration: TextDecoration.lineThrough,
                                ),
                              ),
                            ],
                          ],
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: p.primaryPill,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            addLabel,
                            style: TextStyle(
                              color: p.primaryPillInk,
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
