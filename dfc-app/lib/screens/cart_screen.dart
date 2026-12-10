import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/dfc_provider.dart';
import '../services/l10n.dart';
import '../theme/apple_theme.dart';
import '../widgets/area_picker_sheet.dart';
import '../widgets/dfc_image.dart';
import '../widgets/motion.dart';
import 'checkout_screen.dart';

class CartScreen extends StatefulWidget {
  const CartScreen({super.key});

  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  final TextEditingController _promoCtrl = TextEditingController();
  bool _applyingPromo = false;
  String? _promoError;

  @override
  void dispose() {
    _promoCtrl.dispose();
    super.dispose();
  }

  Future<void> _applyCode(DfcProvider provider, [String? preset]) async {
    final code = (preset ?? _promoCtrl.text).trim().toUpperCase();
    if (code.isEmpty) return;
    setState(() {
      _applyingPromo = true;
      _promoError = null;
    });
    try {
      final applied = await provider.api.validateCoupon(code: code, subtotal: provider.subtotal);
      provider.setCoupon(applied);
      _promoCtrl.text = applied.code;
    } catch (e) {
      setState(() => _promoError = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _applyingPromo = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<DfcProvider>();

    if (provider.cart.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: Text(context.tr('your_bag'), style: const TextStyle(fontWeight: FontWeight.w700))),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 68,
                  height: 68,
                  decoration: BoxDecoration(
                    color: context.apple.subtle,
                    borderRadius: BorderRadius.circular(22),
                  ),
                  child: Icon(CupertinoIcons.bag, size: 32, color: context.apple.inkTertiary),
                ),
                const SizedBox(height: 16),
                Text(
                  context.tr('bag_empty'),
                  style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 6),
                Text(
                  'Explore Crown Crust pizzas, crispy Zinger burgers & DFC signature deals.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 13, color: context.apple.inkSecondary),
                ),
                const SizedBox(height: 22),
                ElevatedButton(
                  onPressed: () => provider.setTab(0),
                  child: Text(context.tr('browse_menu')),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final remainingForFree =
        (provider.freeDeliveryThreshold - provider.subtotal).clamp(0, provider.freeDeliveryThreshold);
    final progress = (provider.subtotal / provider.freeDeliveryThreshold).clamp(0.0, 1.0);

    return Scaffold(
      appBar: AppBar(
        title: Text(context.tr('your_bag'), style: const TextStyle(fontWeight: FontWeight.w700)),
        actions: [
          TextButton(
            onPressed: provider.clearCart,
            child: const Text('Clear', style: TextStyle(color: AppleColors.dfcRed)),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 130),
        children: [
          // Active Area / Branch Routing Pill
          GestureDetector(
            onTap: () => showAreaPickerSheet(context),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(
                color: context.apple.surface,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: context.apple.hairline),
              ),
              child: Row(
                children: [
                  const Icon(CupertinoIcons.location_solid, size: 17, color: AppleColors.dfcRed),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          provider.orderType == 'PICKUP'
                              ? 'Counter Pickup · ${provider.selectedBranch?.city ?? 'DFC'}'
                              : 'Delivering to ${provider.selectedArea?.name ?? 'Select Area'}',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                        ),
                        if (provider.selectedBranch != null)
                          Text(
                            'Auto-routed to nearest kitchen (${provider.selectedBranch!.city})',
                            style: TextStyle(fontSize: 11, color: context.apple.inkSecondary),
                          ),
                      ],
                    ),
                  ),
                  const Text(
                    'Change',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: AppleColors.dfcRed,
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Free Delivery Progress Card
          if (provider.orderType == 'DELIVERY')
            Container(
              padding: const EdgeInsets.all(14),
              margin: const EdgeInsets.only(bottom: 14),
              decoration: BoxDecoration(
                color: context.apple.surface,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: context.apple.hairline),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    remainingForFree == 0
                        ? 'Free Delivery unlocked in ${provider.selectedBranch?.city ?? 'your area'}!'
                        : 'Add ${formatPkr(remainingForFree)} more for Free Delivery',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: remainingForFree == 0 ? AppleColors.emerald : context.apple.inkPrimary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(10),
                    child: LinearProgressIndicator(
                      value: progress,
                      minHeight: 6,
                      backgroundColor: context.apple.subtle,
                      color: remainingForFree == 0 ? AppleColors.emerald : AppleColors.obsidian,
                    ),
                  ),
                ],
              ),
            ),

          // Cart Items
          ...provider.cart.asMap().entries.map((entry) {
            final item = entry.value;
            return FadeSlideIn(
              index: entry.key,
              child: Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: context.apple.surface,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: context.apple.hairline),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(14),
                    child: SizedBox(
                      width: 68,
                      height: 68,
                      child: DfcFoodImage(imageUrl: item.productImage),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.productName,
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                        ),
                        if (item.variantName != null)
                          Text(
                            item.variantName!,
                            style: TextStyle(fontSize: 12, color: context.apple.inkSecondary),
                          ),
                        if (item.selectedAddons.isNotEmpty)
                          Text(
                            item.selectedAddons.map((a) => a.optionName).join(' · '),
                            style: TextStyle(fontSize: 11, color: context.apple.inkSecondary),
                          ),
                        const SizedBox(height: 8),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              formatPkr(item.lineTotal),
                              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                            ),
                            Container(
                              decoration: BoxDecoration(
                                color: context.apple.subtle,
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Row(
                                children: [
                                  IconButton(
                                    constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
                                    padding: EdgeInsets.zero,
                                    onPressed: () {
                                      Haptics.tap();
                                      provider.updateQuantity(item.cartKey, -1);
                                    },
                                    icon: const Icon(CupertinoIcons.minus, size: 14),
                                  ),
                                  Text(
                                    '${item.quantity}',
                                    style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                                  ),
                                  IconButton(
                                    constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
                                    padding: EdgeInsets.zero,
                                    onPressed: () {
                                      Haptics.tap();
                                      provider.updateQuantity(item.cartKey, 1);
                                    },
                                    icon: const Icon(CupertinoIcons.plus, size: 14),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ));
          }),

          // Promo Code Box
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: context.apple.surface,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: context.apple.hairline),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _promoCtrl,
                        textCapitalization: TextCapitalization.characters,
                        decoration: const InputDecoration(
                          hintText: 'Promo code (e.g. DFC10)',
                          isDense: true,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton(
                      onPressed: _applyingPromo ? null : () => _applyCode(provider),
                      style: ElevatedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
                      ),
                      child: Text(_applyingPromo ? '...' : 'Apply'),
                    ),
                  ],
                ),
                if (provider.coupon != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '✓ ${provider.coupon!.code} applied (-${formatPkr(provider.discount)})',
                          style: const TextStyle(
                            color: AppleColors.emerald,
                            fontWeight: FontWeight.w600,
                            fontSize: 12,
                          ),
                        ),
                        GestureDetector(
                          onTap: () => provider.setCoupon(null),
                          child: const Text(
                            'Remove',
                            style: TextStyle(color: AppleColors.dfcRed, fontSize: 12, fontWeight: FontWeight.w600),
                          ),
                        ),
                      ],
                    ),
                  )
                else if (_promoError != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Text(_promoError!, style: const TextStyle(color: AppleColors.dfcRed, fontSize: 12)),
                  )
                else
                  Padding(
                    padding: const EdgeInsets.only(top: 10),
                    child: Wrap(
                      spacing: 8,
                      children: ['DFC10', 'WELCOME100', 'FAMILY250']
                          .map((code) => ActionChip(
                                label: Text(code, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                                backgroundColor: context.apple.subtle,
                                side: BorderSide.none,
                                onPressed: () => _applyCode(provider, code),
                              ))
                          .toList(),
                    ),
                  ),
              ],
            ),
          ),

          // Summary Breakdown
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: context.apple.surface,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: context.apple.hairline),
            ),
            child: Column(
              children: [
                _SummaryRow(context.tr('subtotal'), formatPkr(provider.subtotal)),
                if (provider.orderType == 'DELIVERY')
                  _SummaryRow(
                    context.tr('delivery_fee'),
                    provider.deliveryFee == 0 ? 'Free' : formatPkr(provider.deliveryFee),
                    highlight: provider.deliveryFee == 0,
                  ),
                if (provider.discount > 0)
                  _SummaryRow('Promo Discount', '-${formatPkr(provider.discount)}', highlight: true),
                Divider(height: 22, color: context.apple.hairline),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(context.tr('grand_total'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                    Text(formatPkr(provider.total), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
      bottomSheet: Container(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
        decoration: BoxDecoration(
          color: context.apple.surface,
          border: Border(top: BorderSide(color: context.apple.hairline)),
        ),
        child: SafeArea(
          top: false,
          child: SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppleColors.dfcRed),
              onPressed: () {
                Navigator.push(
                  context,
                  CupertinoPageRoute(builder: (_) => const CheckoutScreen()),
                );
              },
              child: Text('${context.tr('checkout')} · ${formatPkr(provider.total)}'),
            ),
          ),
        ),
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  final String label;
  final String value;
  final bool highlight;

  const _SummaryRow(this.label, this.value, {this.highlight = false});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: TextStyle(fontSize: 13, color: context.apple.inkSecondary)),
          Text(
            value,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: highlight ? AppleColors.emerald : context.apple.inkPrimary,
            ),
          ),
        ],
      ),
    );
  }
}
