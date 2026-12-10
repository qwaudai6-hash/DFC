import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/dfc_provider.dart';
import '../theme/apple_theme.dart';
import '../widgets/area_picker_sheet.dart';
import '../widgets/motion.dart';

class CheckoutScreen extends StatefulWidget {
  const CheckoutScreen({super.key});

  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  final _landmarkCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  final _paymentRefCtrl = TextEditingController();

  String paymentMethod = 'COD';
  bool submitting = false;
  String? error;
  String? gpsFeedback;

  @override
  void initState() {
    super.initState();
    final provider = context.read<DfcProvider>();
    _nameCtrl.text = provider.savedCustomerName;
    _phoneCtrl.text = provider.savedCustomerPhone;
    _addressCtrl.text = provider.savedCustomerAddress;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _addressCtrl.dispose();
    _landmarkCtrl.dispose();
    _notesCtrl.dispose();
    _paymentRefCtrl.dispose();
    super.dispose();
  }

  Future<void> _pinGps(DfcProvider provider) async {
    setState(() => gpsFeedback = null);
    try {
      final msg = await provider.detectGpsAndConnectNearestBranch();
      if (!mounted) return;
      setState(() => gpsFeedback = msg);
    } catch (e) {
      if (!mounted) return;
      setState(() => gpsFeedback = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  Future<void> _submitOrder(DfcProvider provider) async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      submitting = true;
      error = null;
    });

    try {
      final order = await provider.api.placeOrder(
        branchId: provider.selectedBranch?.id,
        orderType: provider.orderType,
        paymentMethod: paymentMethod,
        paymentReference: (paymentMethod == 'JAZZCASH' || paymentMethod == 'EASYPAISA') &&
                _paymentRefCtrl.text.trim().isNotEmpty
            ? _paymentRefCtrl.text.trim()
            : null,
        customerName: _nameCtrl.text.trim(),
        customerPhone: _phoneCtrl.text.trim(),
        deliveryArea: provider.orderType == 'DELIVERY' ? provider.selectedArea?.name : null,
        deliveryAddress: provider.orderType == 'DELIVERY' ? _addressCtrl.text.trim() : null,
        landmark: provider.orderType == 'DELIVERY' && _landmarkCtrl.text.trim().isNotEmpty
            ? _landmarkCtrl.text.trim()
            : null,
        customerLat: provider.userLat,
        customerLng: provider.userLng,
        notes: _notesCtrl.text.trim().isEmpty ? null : _notesCtrl.text.trim(),
        couponCode: provider.coupon?.code,
        items: provider.cart,
      );

      await provider.saveCustomerProfile(
        name: _nameCtrl.text.trim(),
        phone: _phoneCtrl.text.trim(),
        address: provider.orderType == 'DELIVERY' ? _addressCtrl.text.trim() : null,
      );
      Haptics.success();
      await provider.addRecentOrderNumber(order.orderNumber);
      provider.clearCart();
      if (!mounted) return;
      Navigator.pop(context);
      provider.openOrderTracker(order.orderNumber);
    } catch (e) {
      setState(() => error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<DfcProvider>();
    final isDelivery = provider.orderType == 'DELIVERY';
    final branch = provider.selectedBranch;
    final activePhone = branch?.phonePrimary ?? provider.store?.phonePrimary ?? '0310-3377882';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Express Checkout', style: TextStyle(fontWeight: FontWeight.w700)),
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
          children: [
            CupertinoSlidingSegmentedControl<String>(
              backgroundColor: context.apple.subtle,
              thumbColor: context.apple.surface,
              groupValue: provider.orderType,
              children: const {
                'DELIVERY': Padding(
                  padding: EdgeInsets.symmetric(vertical: 10),
                  child: Text('Delivery', style: TextStyle(fontWeight: FontWeight.w600)),
                ),
                'PICKUP': Padding(
                  padding: EdgeInsets.symmetric(vertical: 10),
                  child: Text('Counter Pickup', style: TextStyle(fontWeight: FontWeight.w600)),
                ),
              },
              onValueChanged: (v) {
                if (v != null) provider.setOrderType(v);
              },
            ),
            const SizedBox(height: 14),

            // Auto-Connected Kitchen & Live GPS Pin Banner
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: context.apple.surface,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: context.apple.hairline),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              branch != null ? 'DFC · ${branch.city}' : 'DFC Kitchen',
                              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              isDelivery
                                  ? '${provider.selectedArea?.name ?? 'Select Area'} · Est. ~${provider.selectedArea?.estimatedMins ?? branch?.deliveryTimeMins ?? 35} mins'
                                  : (branch?.address ?? 'Select pickup location'),
                              style: TextStyle(fontSize: 12, color: context.apple.inkSecondary),
                            ),
                          ],
                        ),
                      ),
                      TextButton(
                        onPressed: () => showAreaPickerSheet(context),
                        child: const Text(
                          'Change Area',
                          style: TextStyle(
                            color: AppleColors.dfcRed,
                            fontWeight: FontWeight.w600,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (isDelivery) ...[
                    const SizedBox(height: 8),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        onPressed: provider.locatingGps ? null : () => _pinGps(provider),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          side: BorderSide(
                            color: provider.userLat != null
                                ? AppleColors.emerald
                                : context.apple.hairline,
                          ),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        icon: provider.locatingGps
                            ? const SizedBox(
                                width: 14,
                                height: 14,
                                child: CupertinoActivityIndicator(radius: 7),
                              )
                            : Icon(
                                provider.userLat != null
                                    ? CupertinoIcons.checkmark_seal_fill
                                    : CupertinoIcons.location_fill,
                                size: 16,
                                color: provider.userLat != null
                                    ? AppleColors.emerald
                                    : context.apple.inkPrimary,
                              ),
                        label: Text(
                          provider.userLat != null
                              ? 'GPS Pinned (${provider.userLat!.toStringAsFixed(4)}, ${provider.userLng!.toStringAsFixed(4)})'
                              : 'Pin Live GPS Location for Rider Navigation',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: provider.userLat != null
                                ? AppleColors.emerald
                                : context.apple.inkPrimary,
                          ),
                        ),
                      ),
                    ),
                    if (gpsFeedback != null) ...[
                      const SizedBox(height: 6),
                      Text(
                        gpsFeedback!,
                        style: TextStyle(fontSize: 11, color: context.apple.inkSecondary),
                      ),
                    ],
                  ],
                ],
              ),
            ),

            const SizedBox(height: 18),
            const Text('Contact Details', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
            const SizedBox(height: 10),
            TextFormField(
              controller: _nameCtrl,
              decoration: const InputDecoration(labelText: 'Full Name *'),
              validator: (v) => (v == null || v.trim().length < 2) ? 'Enter your name' : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              controller: _phoneCtrl,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                labelText: 'Mobile Number *',
                hintText: '03XX-XXXXXXX',
              ),
              validator: (v) =>
                  (v == null || v.replaceAll(RegExp(r'[^0-9]'), '').length < 10)
                      ? 'Enter valid mobile number'
                      : null,
            ),

            if (isDelivery) ...[
              const SizedBox(height: 20),
              Text(
                '${branch?.city ?? ''} Delivery Address'.trim(),
                style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 10),
              if (provider.deliveryAreas.isNotEmpty) ...[
                DropdownButtonFormField<String>(
                  key: ValueKey('${branch?.id}_${provider.selectedArea?.id}'),
                  initialValue: provider.deliveryAreas.any((a) => a.id == provider.selectedArea?.id)
                      ? provider.selectedArea?.id
                      : provider.deliveryAreas.first.id,
                  decoration: const InputDecoration(labelText: 'Area / Sector *'),
                  items: provider.deliveryAreas
                      .map((a) => DropdownMenuItem(
                            value: a.id,
                            child: Text('${a.name} (${formatPkr(a.deliveryFee)})'),
                          ))
                      .toList(),
                  onChanged: (id) {
                    final match = provider.deliveryAreas.where((a) => a.id == id);
                    if (match.isNotEmpty) provider.setSelectedArea(match.first);
                  },
                ),
                const SizedBox(height: 10),
              ],
              TextFormField(
                controller: _addressCtrl,
                decoration: const InputDecoration(
                  labelText: 'House / Shop / Street Address *',
                ),
                validator: (v) =>
                    (isDelivery && (v == null || v.trim().length < 5))
                        ? 'Enter full address'
                        : null,
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _landmarkCtrl,
                decoration: const InputDecoration(
                  labelText: 'Nearest Landmark (Optional)',
                  hintText: 'e.g. Near Masjid / School / Chowk',
                ),
              ),
            ],

            const SizedBox(height: 20),
            const Text('Payment Method', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
            const SizedBox(height: 10),
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 8,
              crossAxisSpacing: 8,
              childAspectRatio: 2.8,
              children: [
                for (final method in [
                  ('COD', 'Cash on Delivery', CupertinoIcons.money_dollar_circle),
                  ('CARD', 'Card on Delivery', CupertinoIcons.creditcard),
                  ('JAZZCASH', 'JazzCash', CupertinoIcons.device_phone_portrait),
                  ('EASYPAISA', 'EasyPaisa', CupertinoIcons.device_phone_portrait),
                ])
                  GestureDetector(
                    onTap: () => setState(() => paymentMethod = method.$1),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 160),
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      decoration: BoxDecoration(
                        color: paymentMethod == method.$1
                            ? context.apple.primaryPill
                            : context.apple.surface,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: paymentMethod == method.$1
                              ? context.apple.primaryPill
                              : context.apple.hairline,
                        ),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            method.$3,
                            size: 16,
                            color: paymentMethod == method.$1
                                ? context.apple.primaryPillInk
                                : context.apple.inkPrimary,
                          ),
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              method.$2,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 12,
                                color: paymentMethod == method.$1
                                    ? context.apple.primaryPillInk
                                    : context.apple.inkPrimary,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),

            if (paymentMethod == 'JAZZCASH' || paymentMethod == 'EASYPAISA') ...[
              const SizedBox(height: 10),
              TextFormField(
                controller: _paymentRefCtrl,
                decoration: InputDecoration(
                  labelText: '$paymentMethod Transaction ID (Optional)',
                  helperText: 'Account: $activePhone (DFC)',
                ),
              ),
            ],

            const SizedBox(height: 14),
            TextFormField(
              controller: _notesCtrl,
              decoration: const InputDecoration(labelText: 'Rider / Order Note (Optional)'),
            ),

            if (error != null) ...[
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppleColors.dfcRed.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text(error!, style: const TextStyle(color: AppleColors.dfcRed, fontSize: 13)),
              ),
            ],
          ],
        ),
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
              onPressed: submitting ? null : () => _submitOrder(provider),
              child: Text(
                submitting
                    ? 'Sending to DFC Kitchen...'
                    : 'Place Order · ${formatPkr(provider.total)}',
              ),
            ),
          ),
        ),
      ),
    );
  }
}
