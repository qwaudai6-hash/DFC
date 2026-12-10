import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/dfc_models.dart';
import '../providers/dfc_provider.dart';
import '../theme/apple_theme.dart';

Future<void> showAreaPickerSheet(BuildContext context) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => const _AreaPickerSheet(),
  );
}

class _AreaPickerSheet extends StatefulWidget {
  const _AreaPickerSheet();

  @override
  State<_AreaPickerSheet> createState() => _AreaPickerSheetState();
}

class _AreaPickerSheetState extends State<_AreaPickerSheet> {
  String areaSearch = '';
  String selectedCity = 'ALL';
  String? gpsMessage;

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<DfcProvider>();
    final isDelivery = provider.orderType == 'DELIVERY';
    final cities = provider.branches.map((b) => b.city).toSet().toList();

    // Smart cross-city Area -> Auto-Branch Search!
    final query = areaSearch.trim().toLowerCase();
    final matchedPairs = <(BranchModel, DeliveryArea)>[];
    if (query.isNotEmpty) {
      for (final b in provider.branches) {
        for (final a in b.deliveryAreas) {
          if (a.name.toLowerCase().contains(query) || b.city.toLowerCase().contains(query)) {
            matchedPairs.add((b, a));
          }
        }
      }
    }

    final visibleBranches = selectedCity == 'ALL'
        ? provider.branches
        : provider.branches.where((b) => b.city == selectedCity).toList();

    return Container(
      constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.88),
      decoration: BoxDecoration(
        color: context.apple.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(height: 10),
            Container(
              width: 38,
              height: 4,
              decoration: BoxDecoration(
                color: context.apple.hairline,
                borderRadius: BorderRadius.circular(10),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 14, 16, 10),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Your Location',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w700,
                            letterSpacing: -0.4,
                            color: context.apple.inkPrimary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Pick your area or GPS — auto-connects to your nearest DFC kitchen',
                          style: TextStyle(fontSize: 12, color: context.apple.inkSecondary),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.pop(context),
                    icon: Icon(CupertinoIcons.xmark_circle_fill, color: context.apple.inkTertiary),
                  ),
                ],
              ),
            ),

            // Segmented Delivery / Pickup + Auto GPS Button
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Column(
                children: [
                  SizedBox(
                    width: double.infinity,
                    child: CupertinoSlidingSegmentedControl<String>(
                      backgroundColor: context.apple.subtle,
                      thumbColor: context.apple.surface,
                      groupValue: provider.orderType,
                      children: const {
                        'DELIVERY': Padding(
                          padding: EdgeInsets.symmetric(vertical: 9),
                          child: Text('Delivery', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                        ),
                        'PICKUP': Padding(
                          padding: EdgeInsets.symmetric(vertical: 9),
                          child: Text('Self Pickup', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                        ),
                      },
                      onValueChanged: (val) {
                        if (val != null) provider.setOrderType(val);
                      },
                    ),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppleColors.obsidian,
                        padding: const EdgeInsets.symmetric(vertical: 13),
                      ),
                      onPressed: provider.locatingGps
                          ? null
                          : () async {
                              try {
                                final msg = await provider.detectGpsAndConnectNearestBranch();
                                if (mounted) setState(() => gpsMessage = msg);
                              } catch (e) {
                                if (mounted) {
                                  setState(
                                    () => gpsMessage = e.toString().replaceFirst('Exception: ', ''),
                                  );
                                }
                              }
                            },
                      icon: provider.locatingGps
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                            )
                          : const Icon(CupertinoIcons.location_fill, size: 17),
                      label: Text(
                        provider.locatingGps
                            ? 'Detecting Nearest DFC...'
                            : 'Use My Current Location (GPS)',
                      ),
                    ),
                  ),
                  if (gpsMessage != null) ...[
                    const SizedBox(height: 8),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(
                        color: context.apple.subtle,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        gpsMessage!,
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),
                  CupertinoSearchTextField(
                    placeholder: 'Search any area or city (e.g. Pakpattan Chowk, Okara)...',
                    backgroundColor: context.apple.subtle,
                    borderRadius: BorderRadius.circular(14),
                    onChanged: (v) => setState(() => areaSearch = v),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 12),

            // Results List
            Expanded(
              child: query.isNotEmpty
                  ? ListView.separated(
                      padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
                      itemCount: matchedPairs.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 8),
                      itemBuilder: (context, idx) {
                        final pair = matchedPairs[idx];
                        final br = pair.$1;
                        final area = pair.$2;
                        return InkWell(
                          borderRadius: BorderRadius.circular(16),
                          onTap: () async {
                            await provider.selectBranch(br, area: area);
                            if (context.mounted) Navigator.pop(context);
                          },
                          child: Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: context.apple.surface,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: context.apple.hairline),
                            ),
                            child: Row(
                              children: [
                                const Icon(CupertinoIcons.placemark_fill, color: AppleColors.dfcRed, size: 20),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(area.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                                      Text(
                                        'Auto-connects to DFC ${br.city} · ${formatPkr(area.deliveryFee)} · ~${area.estimatedMins}m',
                                        style: const TextStyle(fontSize: 11, color: AppleColors.emerald, fontWeight: FontWeight.w600),
                                      ),
                                    ],
                                  ),
                                ),
                                Icon(CupertinoIcons.chevron_right, size: 16, color: context.apple.inkTertiary),
                              ],
                            ),
                          ),
                        );
                      },
                    )
                  : ListView(
                      padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
                      children: [
                        // City Pills
                        SizedBox(
                          height: 36,
                          child: ListView(
                            scrollDirection: Axis.horizontal,
                            children: [
                              _CityChip(
                                label: 'All Cities',
                                active: selectedCity == 'ALL',
                                onTap: () => setState(() => selectedCity = 'ALL'),
                              ),
                              ...cities.map(
                                (c) => _CityChip(
                                  label: c,
                                  active: selectedCity == c,
                                  onTap: () => setState(() => selectedCity = c),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          '1. Select City / Kitchen',
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: context.apple.inkSecondary),
                        ),
                        const SizedBox(height: 8),
                        ...visibleBranches.map((br) {
                          final active = provider.selectedBranch?.id == br.id;
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: InkWell(
                              borderRadius: BorderRadius.circular(16),
                              onTap: () => provider.selectBranch(br),
                              child: Container(
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  color: active ? context.apple.subtle : context.apple.surface,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: active ? AppleColors.obsidian : context.apple.hairline,
                                    width: active ? 1.5 : 1,
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            'DFC · ${br.city}${br.distanceKm != null ? ' (${br.distanceKm} km)' : ''}',
                                            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            br.address,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: TextStyle(fontSize: 12, color: context.apple.inkSecondary),
                                          ),
                                        ],
                                      ),
                                    ),
                                    Icon(
                                      active
                                          ? CupertinoIcons.checkmark_circle_fill
                                          : CupertinoIcons.circle,
                                      color: active ? AppleColors.obsidian : context.apple.hairline,
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        }),

                        if (isDelivery && provider.deliveryAreas.isNotEmpty) ...[
                          const SizedBox(height: 14),
                          Text(
                            '2. Select Area in ${provider.selectedBranch?.city ?? ""}',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: context.apple.inkSecondary),
                          ),
                          const SizedBox(height: 8),
                          ...provider.deliveryAreas.map((area) {
                            final selected = provider.selectedArea?.id == area.id;
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: InkWell(
                                borderRadius: BorderRadius.circular(16),
                                onTap: () {
                                  provider.setSelectedArea(area);
                                  Navigator.pop(context);
                                },
                                child: Container(
                                  padding: const EdgeInsets.all(13),
                                  decoration: BoxDecoration(
                                    color: selected ? context.apple.subtle : context.apple.surface,
                                    borderRadius: BorderRadius.circular(16),
                                    border: Border.all(
                                      color: selected ? AppleColors.obsidian : context.apple.hairline,
                                    ),
                                  ),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(area.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                                            Text(
                                              '${formatPkr(area.deliveryFee)} · Est. ${area.estimatedMins} mins',
                                              style: TextStyle(fontSize: 12, color: context.apple.inkSecondary),
                                            ),
                                          ],
                                        ),
                                      ),
                                      if (selected)
                                        const Icon(CupertinoIcons.checkmark_circle_fill, color: AppleColors.obsidian, size: 20),
                                    ],
                                  ),
                                ),
                              ),
                            );
                          }),
                        ],
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CityChip extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _CityChip({required this.label, required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
          decoration: BoxDecoration(
            color: active ? AppleColors.obsidian : context.apple.subtle,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: active ? Colors.white : context.apple.inkPrimary,
            ),
          ),
        ),
      ),
    );
  }
}
