import 'dart:async';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/dfc_models.dart';
import '../providers/dfc_provider.dart';
import '../services/l10n.dart';
import '../theme/apple_theme.dart';

class TrackOrderScreen extends StatefulWidget {
  const TrackOrderScreen({super.key});

  @override
  State<TrackOrderScreen> createState() => _TrackOrderScreenState();
}

class _TrackOrderScreenState extends State<TrackOrderScreen> {
  final TextEditingController _inputCtrl = TextEditingController();
  final TextEditingController _reviewCtrl = TextEditingController();
  OrderModel? order;
  bool loading = false;
  String? error;
  Timer? _pollTimer;
  String? _loadedNumber;

  int _selectedStars = 5;
  bool _submittingRating = false;
  String? _ratingError;

  @override
  void dispose() {
    _pollTimer?.cancel();
    _inputCtrl.dispose();
    _reviewCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetch(String orderNumber, {bool silent = false}) async {
    final cleaned = orderNumber.trim().toUpperCase();
    if (cleaned.isEmpty) return;
    if (!silent) {
      setState(() {
        loading = true;
        error = null;
        _ratingError = null;
      });
    }
    try {
      final fetched = await context.read<DfcProvider>().api.fetchOrderByNumber(cleaned);
      if (!mounted) return;
      setState(() {
        order = fetched;
        _loadedNumber = cleaned;
        error = null;
      });
      _pollTimer?.cancel();
      if (fetched.status != 'DELIVERED' && fetched.status != 'CANCELLED') {
        _pollTimer = Timer.periodic(const Duration(seconds: 8), (_) {
          _fetch(cleaned, silent: true);
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        error = e.toString().replaceFirst('Exception: ', '');
        if (!silent) order = null;
      });
    } finally {
      if (mounted && !silent) setState(() => loading = false);
    }
  }

  Future<void> _submitRating() async {
    if (order == null) return;
    setState(() {
      _submittingRating = true;
      _ratingError = null;
    });
    try {
      final updated = await context.read<DfcProvider>().api.submitOrderRating(
            orderNumber: order!.orderNumber,
            rating: _selectedStars,
            comment: _reviewCtrl.text.trim().isEmpty ? null : _reviewCtrl.text.trim(),
          );
      if (!mounted) return;
      setState(() => order = updated);
    } catch (e) {
      if (!mounted) return;
      setState(() => _ratingError = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _submittingRating = false);
    }
  }

  String _formatCollectedMethod(String method) {
    switch (method.toUpperCase()) {
      case 'CASH':
      case 'COD':
        return 'Cash';
      case 'CARD':
        return 'Card';
      case 'JAZZCASH':
        return 'JazzCash';
      case 'EASYPAISA':
        return 'EasyPaisa';
      default:
        return method;
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<DfcProvider>();
    final target = provider.activeTrackOrderNumber;

    if (target != null && target != _loadedNumber && !loading) {
      _loadedNumber = target;
      _inputCtrl.text = target;
      WidgetsBinding.instance.addPostFrameCallback((_) => _fetch(target));
    }

    final steps = [
      ('PENDING', context.tr('step_placed')),
      ('CONFIRMED', context.tr('step_confirmed')),
      ('PREPARING', context.tr('step_preparing')),
      if (order?.orderType != 'PICKUP') ('OUT_FOR_DELIVERY', context.tr('step_onway')),
      ('DELIVERED', context.tr('step_delivered')),
    ];
    final currentIdx = order == null
        ? -1
        : steps.indexWhere((s) => s.$1 == order!.status);

    final activePhone =
        provider.selectedBranch?.phonePrimary ?? provider.store?.phonePrimary ?? '03103377882';
    final activeWa =
        provider.selectedBranch?.whatsappNumber ?? provider.store?.whatsappNumber ?? '923103377882';

    return Scaffold(
      appBar: AppBar(
        title: Text(context.tr('track_order'), style: const TextStyle(fontWeight: FontWeight.w700)),
        actions: [
          if (order != null)
            IconButton(
              onPressed: () => _fetch(order!.orderNumber),
              icon: const Icon(CupertinoIcons.refresh, size: 20),
            ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 40),
        children: [
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _inputCtrl,
                  textCapitalization: TextCapitalization.characters,
                  decoration: const InputDecoration(
                    hintText: 'Order number (e.g. DFC-1002)',
                    prefixIcon: Icon(CupertinoIcons.search, size: 18),
                  ),
                  onSubmitted: _fetch,
                ),
              ),
              const SizedBox(width: 8),
              ElevatedButton(
                onPressed: () => _fetch(_inputCtrl.text),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 15),
                ),
                child: const Text('Track'),
              ),
            ],
          ),

          if (provider.recentOrderNumbers.isNotEmpty) ...[
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              children: provider.recentOrderNumbers
                  .take(5)
                  .map(
                    (orderNum) => ActionChip(
                      label: Text(orderNum,
                          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12)),
                      backgroundColor: context.apple.subtle,
                      side: BorderSide.none,
                      onPressed: () {
                        _inputCtrl.text = orderNum;
                        _fetch(orderNum);
                      },
                    ),
                  )
                  .toList(),
            ),
          ],

          const SizedBox(height: 18),
          if (loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 48),
              child: Center(child: CupertinoActivityIndicator(radius: 14)),
            )
          else if (error != null)
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: context.apple.surface,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: context.apple.hairline),
              ),
              child: Text(error!, style: const TextStyle(color: AppleColors.dfcRed)),
            )
          else if (order != null) ...[
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: context.apple.surface,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: context.apple.hairline),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              order!.orderNumber,
                              style: const TextStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w700,
                                letterSpacing: -0.5,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '${order!.orderType}${order!.branchCity != null ? ' · DFC ${order!.branchCity}' : ''} · ~${order!.estimatedMins} mins',
                              style: TextStyle(fontSize: 12, color: context.apple.inkSecondary),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(
                          color: order!.status == 'CANCELLED'
                              ? AppleColors.dfcRed.withValues(alpha: 0.14)
                              : order!.status == 'DELIVERED'
                                  ? AppleColors.emerald
                                  : AppleColors.obsidian,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          order!.status.replaceAll('_', ' '),
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: order!.status == 'CANCELLED' ? AppleColors.dfcRed : Colors.white,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),

                  // 5-Step Progress Timeline
                  if (order!.status != 'CANCELLED')
                    ...List.generate(steps.length, (idx) {
                      final done = currentIdx >= idx;
                      final current = currentIdx == idx;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: Row(
                          children: [
                            Container(
                              width: 26,
                              height: 26,
                              decoration: BoxDecoration(
                                color: current
                                    ? AppleColors.dfcRed
                                    : done
                                        ? AppleColors.emerald
                                        : context.apple.subtle,
                                shape: BoxShape.circle,
                              ),
                              child: Icon(
                                done ? CupertinoIcons.checkmark : CupertinoIcons.clock,
                                size: 14,
                                color: done ? Colors.white : context.apple.inkTertiary,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Text(
                              steps[idx].$2,
                              style: TextStyle(
                                fontSize: 14,
                                fontWeight: current ? FontWeight.w700 : FontWeight.w500,
                                color: done ? context.apple.inkPrimary : context.apple.inkTertiary,
                              ),
                            ),
                          ],
                        ),
                      );
                    }),

                  // Pinned Location Row (if GPS captured)
                  if (order!.customerLat != null && order!.customerLng != null) ...[
                    Divider(height: 22, color: context.apple.hairline),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Pinned Drop-off',
                                style: TextStyle(fontSize: 11, color: context.apple.inkSecondary),
                              ),
                              Text(
                                '${order!.deliveryArea ?? ''}${order!.distanceKm != null ? ' · ${order!.distanceKm} km from DFC' : ''}',
                                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                              ),
                            ],
                          ),
                        ),
                        TextButton.icon(
                          onPressed: () {
                            launchUrl(
                              Uri.parse(
                                'https://www.google.com/maps/search/?api=1&query=${order!.customerLat},${order!.customerLng}',
                              ),
                              mode: LaunchMode.externalApplication,
                            );
                          },
                          icon: const Icon(CupertinoIcons.map_pin_ellipse, size: 15),
                          label: const Text('Map'),
                        ),
                      ],
                    ),
                  ],

                  // Assigned Rider Card
                  if (order!.riderName != null) ...[
                    Divider(height: 22, color: context.apple.hairline),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Assigned DFC Rider',
                              style: TextStyle(fontSize: 11, color: context.apple.inkSecondary),
                            ),
                            Text(
                              order!.riderName!,
                              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
                            ),
                          ],
                        ),
                        if (order!.riderPhone != null)
                          TextButton.icon(
                            onPressed: () => launchUrl(Uri.parse('tel:${order!.riderPhone}')),
                            icon: const Icon(CupertinoIcons.phone_fill, size: 16),
                            label: Text(order!.riderPhone!),
                          ),
                      ],
                    ),
                  ],

                  // Order Items & Payment Settlement
                  Divider(height: 22, color: context.apple.hairline),
                  ...order!.items.map(
                    (i) => Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              '${i.quantity}× ${i.productName}${i.variantName != null ? ' (${i.variantName})' : ''}',
                              style: const TextStyle(fontSize: 13),
                            ),
                          ),
                          Text(
                            formatPkr(i.lineTotal),
                            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                          ),
                        ],
                      ),
                    ),
                  ),
                  Divider(height: 20, color: context.apple.hairline),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Total', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                          Text(
                            order!.collectedPaymentMethod != null
                                ? 'Paid via ${_formatCollectedMethod(order!.collectedPaymentMethod!)}'
                                : '${_formatCollectedMethod(order!.paymentMethod)} · ${order!.paymentStatus}',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: order!.paymentStatus == 'PAID'
                                  ? AppleColors.emerald
                                  : context.apple.inkSecondary,
                            ),
                          ),
                        ],
                      ),
                      Text(
                        formatPkr(order!.total),
                        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => launchUrl(Uri.parse('tel:$activePhone')),
                          icon: const Icon(CupertinoIcons.phone, size: 16),
                          label: const Text('Call DFC'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(backgroundColor: AppleColors.emerald),
                          onPressed: () {
                            final text = Uri.encodeComponent(
                              'Assalam-o-Alaikum DFC! Checking order #${order!.orderNumber} (${formatPkr(order!.total)}).',
                            );
                            launchUrl(
                              Uri.parse('https://wa.me/$activeWa?text=$text'),
                              mode: LaunchMode.externalApplication,
                            );
                          },
                          icon: const Icon(CupertinoIcons.chat_bubble_fill, size: 16),
                          label: const Text('WhatsApp'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            // Post-Delivery 1-5 Star Experience Rating Card
            if (order!.status == 'DELIVERED') ...[
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: context.apple.surface,
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: context.apple.hairline),
                ),
                child: order!.rating != null
                    ? Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Your DFC Experience Rating',
                            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: List.generate(
                              5,
                              (i) => Icon(
                                i < order!.rating!
                                    ? CupertinoIcons.star_fill
                                    : CupertinoIcons.star,
                                size: 22,
                                color: i < order!.rating!
                                    ? AppleColors.amber
                                    : context.apple.hairline,
                              ),
                            ),
                          ),
                          if (order!.ratingComment != null &&
                              order!.ratingComment!.isNotEmpty) ...[
                            const SizedBox(height: 8),
                            Text(
                              '"${order!.ratingComment!}"',
                              style: TextStyle(
                                fontSize: 13,
                                color: context.apple.inkSecondary,
                                fontStyle: FontStyle.italic,
                              ),
                            ),
                          ],
                          const SizedBox(height: 6),
                          const Text(
                            'Thank you for helping DFC keep every meal hot and crisp!',
                            style: TextStyle(fontSize: 12, color: AppleColors.emerald),
                          ),
                        ],
                      )
                    : Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Rate Your Delivery',
                            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'How was the food quality & delivery speed?',
                            style: TextStyle(fontSize: 12, color: context.apple.inkSecondary),
                          ),
                          const SizedBox(height: 12),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                            children: List.generate(5, (idx) {
                              final star = idx + 1;
                              final active = star <= _selectedStars;
                              return GestureDetector(
                                onTap: () => setState(() => _selectedStars = star),
                                child: Padding(
                                  padding: const EdgeInsets.all(6),
                                  child: Icon(
                                    active ? CupertinoIcons.star_fill : CupertinoIcons.star,
                                    size: 32,
                                    color: active ? AppleColors.amber : context.apple.hairline,
                                  ),
                                ),
                              );
                            }),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _reviewCtrl,
                            maxLines: 2,
                            decoration: const InputDecoration(
                              hintText: 'Share a quick comment (optional)...',
                            ),
                          ),
                          if (_ratingError != null) ...[
                            const SizedBox(height: 8),
                            Text(
                              _ratingError!,
                              style: const TextStyle(color: AppleColors.dfcRed, fontSize: 12),
                            ),
                          ],
                          const SizedBox(height: 12),
                          SizedBox(
                            width: double.infinity,
                            child: ElevatedButton(
                              onPressed: _submittingRating ? null : _submitRating,
                              child: Text(
                                _submittingRating
                                    ? 'Submitting...'
                                    : 'Submit $_selectedStars-Star Rating',
                              ),
                            ),
                          ),
                        ],
                      ),
              ),
            ],
          ] else
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 48),
              child: Center(
                child: Text(
                  'Enter an order ID above (e.g. DFC-1002) to see live status.',
                  style: TextStyle(color: context.apple.inkSecondary),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
