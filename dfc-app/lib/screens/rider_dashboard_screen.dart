import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/dfc_models.dart';
import '../providers/dfc_provider.dart';
import '../theme/apple_theme.dart';
import '../widgets/motion.dart';

class RiderDashboardScreen extends StatefulWidget {
  const RiderDashboardScreen({super.key});

  @override
  State<RiderDashboardScreen> createState() => _RiderDashboardScreenState();
}

class _RiderDashboardScreenState extends State<RiderDashboardScreen> {
  String activeTab = 'ACTIVE'; // ACTIVE | COMPLETED
  String? _busyOrderId;
  bool _togglingStatus = false;

  Future<void> _markPickedUp(DfcProvider provider, OrderModel order) async {
    setState(() => _busyOrderId = order.id);
    Haptics.medium();
    try {
      await provider.riderMarkPickedUp(order.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${order.orderNumber} marked Out for Delivery'),
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppleColors.obsidian,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString().replaceFirst('Exception: ', '')),
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppleColors.dfcRed,
        ),
      );
    } finally {
      if (mounted) setState(() => _busyOrderId = null);
    }
  }

  Future<void> _openCompleteSheet(DfcProvider provider, OrderModel order) async {
    final completed = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _CompleteDeliverySheet(order: order),
    );
    if (completed == true && mounted) {
      Haptics.success();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${order.orderNumber} delivered & payment logged!'),
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppleColors.emerald,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
      );
    }
  }

  Future<void> _toggleDuty(DfcProvider provider) async {
    setState(() => _togglingStatus = true);
    try {
      await provider.toggleRiderDutyStatus();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString().replaceFirst('Exception: ', '')),
          backgroundColor: AppleColors.dfcRed,
        ),
      );
    } finally {
      if (mounted) setState(() => _togglingStatus = false);
    }
  }

  Future<void> _confirmSignOut(DfcProvider provider) async {
    final confirm = await showCupertinoDialog<bool>(
      context: context,
      builder: (ctx) => CupertinoAlertDialog(
        title: const Text('Sign Out Rider Mode?'),
        content: const Text('You will return to the standard DFC Customer App.'),
        actions: [
          CupertinoDialogAction(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          CupertinoDialogAction(
            isDestructiveAction: true,
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Sign Out'),
          ),
        ],
      ),
    );
    if (confirm == true) {
      await provider.logoutRider();
    }
  }

  void _openNavigation(OrderModel order) {
    final Uri uri;
    if (order.customerLat != null && order.customerLng != null) {
      uri = Uri.parse(
        'https://www.google.com/maps/dir/?api=1&destination=${order.customerLat},${order.customerLng}',
      );
    } else {
      final q = Uri.encodeComponent(
        '${order.deliveryAddress ?? ''} ${order.deliveryArea ?? ''} ${order.branchCity ?? ''}'.trim(),
      );
      uri = Uri.parse('https://www.google.com/maps/search/?api=1&query=$q');
    }
    launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  String _paymentLabel(String? method) {
    switch ((method ?? '').toUpperCase()) {
      case 'CASH':
      case 'COD':
        return 'Cash';
      case 'CARD':
        return 'Credit / Debit Card';
      case 'JAZZCASH':
        return 'JazzCash';
      case 'EASYPAISA':
        return 'EasyPaisa';
      default:
        return method ?? 'Cash';
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<DfcProvider>();
    final rider = provider.riderProfile;
    final summary = provider.riderSummary;
    final activeOrders = provider.riderActiveOrders;
    final completedOrders = provider.riderCompletedOrders;

    if (rider == null) {
      return const Scaffold(body: Center(child: CupertinoActivityIndicator()));
    }

    final isOffline = rider.status == 'OFFLINE';
    final isOnDelivery = rider.status == 'ON_DELIVERY';

    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 68,
        title: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: AppleColors.obsidian,
                borderRadius: BorderRadius.circular(12),
              ),
              alignment: Alignment.center,
              child: const Text(
                'DFC',
                style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 12),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    rider.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                  ),
                  Text(
                    'DFC ${rider.branchCity} · ${rider.vehicleNumber}',
                    style: TextStyle(fontSize: 11.5, color: context.apple.inkSecondary),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Refresh Orders',
            onPressed: provider.loadingRiderData ? null : provider.refreshRiderOrders,
            icon: provider.loadingRiderData
                ? const CupertinoActivityIndicator(radius: 9)
                : const Icon(CupertinoIcons.refresh, size: 20),
          ),
          IconButton(
            tooltip: 'Sign Out',
            onPressed: () => _confirmSignOut(provider),
            icon: const Icon(CupertinoIcons.square_arrow_right,
                size: 21, color: AppleColors.dfcRed),
          ),
        ],
      ),
      body: RefreshIndicator(
        color: AppleColors.obsidian,
        onRefresh: provider.refreshRiderOrders,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 6, 16, 48),
          children: [
            // Duty Status Card
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              decoration: BoxDecoration(
                color: AppleColors.obsidian,
                borderRadius: BorderRadius.circular(22),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 10,
                        height: 10,
                        decoration: BoxDecoration(
                          color: isOffline
                              ? context.apple.inkTertiary
                              : isOnDelivery
                                  ? AppleColors.amber
                                  : AppleColors.emerald,
                          shape: BoxShape.circle,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            isOffline
                                ? 'Offline · Not Receiving Orders'
                                : isOnDelivery
                                    ? 'On Active Delivery'
                                    : 'Online · Ready for Dispatch',
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w600,
                              fontSize: 13.5,
                            ),
                          ),
                          Text(
                            'Kitchen: ${rider.branchPhone}',
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: 0.68),
                              fontSize: 11.5,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  TextButton(
                    onPressed: _togglingStatus ? null : () => _toggleDuty(provider),
                    style: TextButton.styleFrom(
                      backgroundColor: Colors.white.withValues(alpha: 0.14),
                      foregroundColor: Colors.white,
                      shape: const StadiumBorder(),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    ),
                    child: Text(
                      _togglingStatus
                          ? '...'
                          : (isOffline ? 'Go Online' : 'Go Offline'),
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 14),

            // Cash & Card Collection Summary Grid
            if (summary != null) ...[
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisSpacing: 10,
                mainAxisSpacing: 10,
                childAspectRatio: 2.15,
                children: [
                  _MetricTile(
                    label: 'Cash Collected',
                    value: formatPkr(summary.cashCollected),
                    accent: AppleColors.emerald,
                  ),
                  _MetricTile(
                    label: 'Card Collected',
                    value: formatPkr(summary.cardCollected),
                    accent: const Color(0xFF2563EB),
                  ),
                  _MetricTile(
                    label: 'JazzCash / EasyPaisa',
                    value: formatPkr(summary.digitalCollected),
                    accent: AppleColors.amber,
                  ),
                  _MetricTile(
                    label: 'Deliveries Done',
                    value: '${summary.deliveredCount} (${summary.activeCount} active)',
                    accent: context.apple.inkPrimary,
                  ),
                ],
              ),
              const SizedBox(height: 16),
            ],

            // Assigned vs Completed Segmented Toggle
            CupertinoSlidingSegmentedControl<String>(
              backgroundColor: context.apple.subtle,
              thumbColor: context.apple.surface,
              groupValue: activeTab,
              children: {
                'ACTIVE': Padding(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  child: Text(
                    'Assigned (${activeOrders.length})',
                    style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                  ),
                ),
                'COMPLETED': Padding(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  child: Text(
                    'Completed (${completedOrders.length})',
                    style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                  ),
                ),
              },
              onValueChanged: (v) {
                if (v != null) setState(() => activeTab = v);
              },
            ),
            const SizedBox(height: 14),

            if (activeTab == 'ACTIVE') ...[
              if (activeOrders.isEmpty)
                const _EmptyStateCard(
                  icon: CupertinoIcons.checkmark_shield,
                  title: 'No Active Deliveries',
                  subtitle: 'Pull down to refresh when your branch dispatches a new order.',
                )
              else
                ...activeOrders.asMap().entries.map((e) => FadeSlideIn(
                      index: e.key,
                      child: _buildActiveOrderCard(context, provider, e.value),
                    )),
            ] else ...[
              if (completedOrders.isEmpty)
                const _EmptyStateCard(
                  icon: CupertinoIcons.doc_text,
                  title: 'No Completed Deliveries Yet',
                  subtitle: 'Orders you deliver will appear here with Cash & Card settlement records.',
                )
              else
                ...completedOrders.map(_buildCompletedOrderCard),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildActiveOrderCard(BuildContext context, DfcProvider provider, OrderModel order) {
    final isOut = order.status == 'OUT_FOR_DELIVERY';
    final isBusy = _busyOrderId == order.id;

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: context.apple.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: isOut ? AppleColors.dfcRed.withValues(alpha: 0.45) : context.apple.hairline,
          width: isOut ? 1.5 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 16,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header: Order Number + Total
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Text(
                    order.orderNumber,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: isOut
                          ? AppleColors.dfcRed.withValues(alpha: 0.12)
                          : context.apple.subtle,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      order.status.replaceAll('_', ' '),
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        color: isOut ? AppleColors.dfcRed : context.apple.inkPrimary,
                      ),
                    ),
                  ),
                ],
              ),
              Text(
                formatPkr(order.total),
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            'Requested Payment: ${_paymentLabel(order.paymentMethod)} · ${order.paymentStatus}',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: order.paymentStatus == 'PAID' ? AppleColors.emerald : AppleColors.amber,
            ),
          ),
          Divider(height: 22, color: context.apple.hairline),

          // Customer & Drop-Off Location
          Row(
            children: [
              Icon(CupertinoIcons.person_fill, size: 16, color: context.apple.inkSecondary),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  '${order.customerName} · ${order.customerPhone}',
                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(CupertinoIcons.location_solid, size: 16, color: AppleColors.dfcRed),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  [
                    if (order.deliveryAddress != null && order.deliveryAddress!.isNotEmpty)
                      order.deliveryAddress!,
                    if (order.deliveryArea != null && order.deliveryArea!.isNotEmpty)
                      order.deliveryArea!,
                    if (order.landmark != null && order.landmark!.isNotEmpty)
                      'Near ${order.landmark!}',
                  ].join(' · '),
                  style: TextStyle(fontSize: 13, height: 1.35, color: context.apple.inkPrimary),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Call Customer + Navigate Maps Row
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => launchUrl(Uri.parse('tel:${order.customerPhone}')),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  icon: const Icon(CupertinoIcons.phone_fill, size: 15),
                  label: const Text('Call Customer', style: TextStyle(fontSize: 12.5)),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _openNavigation(order),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  icon: const Icon(CupertinoIcons.map_fill, size: 15, color: AppleColors.dfcRed),
                  label: Text(
                    order.distanceKm != null ? 'Navigate (${order.distanceKm} km)' : 'Navigate',
                    style: const TextStyle(fontSize: 12.5),
                  ),
                ),
              ),
            ],
          ),

          Divider(height: 22, color: context.apple.hairline),

          // Order Items Checklist
          Text(
            'Items to Deliver',
            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: context.apple.inkSecondary),
          ),
          const SizedBox(height: 6),
          ...order.items.map(
            (i) => Padding(
              padding: const EdgeInsets.only(bottom: 5),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${i.quantity}× ${i.productName}${i.variantName != null ? ' (${i.variantName})' : ''}',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                        ),
                        if (i.selectedAddons.isNotEmpty)
                          Text(
                            i.selectedAddons.map((a) => a.optionName).join(', '),
                            style: TextStyle(fontSize: 11.5, color: context.apple.inkSecondary),
                          ),
                        if (i.instructions != null && i.instructions!.isNotEmpty)
                          Text(
                            'Note: ${i.instructions!}',
                            style: const TextStyle(fontSize: 11.5, color: AppleColors.dfcRed),
                          ),
                      ],
                    ),
                  ),
                  Text(
                    formatPkr(i.lineTotal),
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),

          // Primary Rider Workflow Buttons
          if (!isOut) ...[
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: isBusy ? null : () => _markPickedUp(provider, order),
                icon: const Icon(CupertinoIcons.cube_box_fill, size: 17),
                label: Text(isBusy ? 'Updating...' : 'Picked Up · Start Delivery'),
              ),
            ),
            const SizedBox(height: 8),
          ],
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(backgroundColor: AppleColors.emerald),
              onPressed: isBusy ? null : () => _openCompleteSheet(provider, order),
              icon: const Icon(CupertinoIcons.checkmark_seal_fill, size: 17),
              label: const Text('Mark Delivered & Collect Payment'),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCompletedOrderCard(OrderModel order) {
    final collectedMethod = order.collectedPaymentMethod ?? order.paymentMethod;
    final amount = order.collectedAmount ?? order.total;

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: context.apple.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: context.apple.hairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                order.orderNumber,
                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: collectedMethod == 'CARD'
                      ? const Color(0xFFDBEAFE)
                      : AppleColors.emerald.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Text(
                  '${_paymentLabel(collectedMethod)} · ${formatPkr(amount)}',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: collectedMethod == 'CARD'
                        ? const Color(0xFF1D4ED8)
                        : AppleColors.emerald,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            '${order.customerName} · ${order.deliveryArea ?? order.orderType}',
            style: TextStyle(fontSize: 12.5, color: context.apple.inkSecondary),
          ),
          if (order.deliveryNote != null && order.deliveryNote!.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              'Rider Note: ${order.deliveryNote!}',
              style: TextStyle(fontSize: 11.5, color: context.apple.inkTertiary),
            ),
          ],
        ],
      ),
    );
  }
}

class _MetricTile extends StatelessWidget {
  final String label;
  final String value;
  final Color accent;

  const _MetricTile({
    required this.label,
    required this.value,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: context.apple.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: context.apple.hairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: context.apple.inkSecondary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: accent,
              letterSpacing: -0.3,
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyStateCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;

  const _EmptyStateCard({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        color: context.apple.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: context.apple.hairline),
      ),
      child: Column(
        children: [
          Icon(icon, size: 36, color: context.apple.inkTertiary),
          const SizedBox(height: 10),
          Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 12.5, color: context.apple.inkSecondary),
          ),
        ],
      ),
    );
  }
}

class _CompleteDeliverySheet extends StatefulWidget {
  final OrderModel order;

  const _CompleteDeliverySheet({required this.order});

  @override
  State<_CompleteDeliverySheet> createState() => _CompleteDeliverySheetState();
}

class _CompleteDeliverySheetState extends State<_CompleteDeliverySheet> {
  late String selectedMethod;
  late TextEditingController _amountCtrl;
  final _noteCtrl = TextEditingController();
  bool submitting = false;
  String? error;

  @override
  void initState() {
    super.initState();
    final pm = widget.order.paymentMethod.toUpperCase();
    selectedMethod = (pm == 'CARD' || pm == 'JAZZCASH' || pm == 'EASYPAISA') ? pm : 'CASH';
    _amountCtrl = TextEditingController(text: '${widget.order.total}');
  }

  @override
  void dispose() {
    _amountCtrl.dispose();
    _noteCtrl.dispose();
    super.dispose();
  }

  Future<void> _confirmDelivery() async {
    final parsedAmount = int.tryParse(_amountCtrl.text.replaceAll(RegExp(r'[^0-9]'), ''));
    if (parsedAmount == null || parsedAmount < 0) {
      setState(() => error = 'Enter a valid collected amount.');
      return;
    }
    setState(() {
      submitting = true;
      error = null;
    });
    try {
      await context.read<DfcProvider>().riderCompleteDelivery(
            orderId: widget.order.id,
            collectedPaymentMethod: selectedMethod,
            collectedAmount: parsedAmount,
            deliveryNote: _noteCtrl.text.trim().isEmpty ? null : _noteCtrl.text.trim(),
          );
      if (!mounted) return;
      Navigator.pop(context, true);
    } catch (e) {
      if (!mounted) return;
      setState(() => error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Container(
      padding: EdgeInsets.fromLTRB(20, 14, 20, bottomInset + 22),
      decoration: BoxDecoration(
        color: context.apple.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: context.apple.hairline,
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Complete ${widget.order.orderNumber}',
                      style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
                    ),
                    Text(
                      'Customer: ${widget.order.customerName}',
                      style: TextStyle(fontSize: 12.5, color: context.apple.inkSecondary),
                    ),
                  ],
                ),
                Text(
                  formatPkr(widget.order.total),
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: AppleColors.dfcRed,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),
            const Text(
              'Payment Collected Via',
              style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 10),
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisSpacing: 8,
              mainAxisSpacing: 8,
              childAspectRatio: 2.7,
              children: [
                for (final opt in [
                  ('CASH', 'Cash Received', CupertinoIcons.money_dollar_circle_fill),
                  ('CARD', 'Credit / Debit Card', CupertinoIcons.creditcard_fill),
                  ('JAZZCASH', 'JazzCash', CupertinoIcons.device_phone_portrait),
                  ('EASYPAISA', 'EasyPaisa', CupertinoIcons.device_phone_portrait),
                ])
                  GestureDetector(
                    onTap: () => setState(() => selectedMethod = opt.$1),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 160),
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      decoration: BoxDecoration(
                        color: selectedMethod == opt.$1
                            ? context.apple.primaryPill
                            : context.apple.subtle,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            opt.$3,
                            size: 16,
                            color: selectedMethod == opt.$1
                                ? context.apple.primaryPillInk
                                : context.apple.inkPrimary,
                          ),
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              opt.$2,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: selectedMethod == opt.$1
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
            const SizedBox(height: 14),
            TextField(
              controller: _amountCtrl,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'Amount Collected (Rs.)',
                prefixIcon: Icon(CupertinoIcons.money_dollar, size: 18),
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _noteCtrl,
              decoration: const InputDecoration(
                labelText: 'Delivery Note (Optional)',
                hintText: 'e.g. Paid via POS card swipe / Handed at gate',
              ),
            ),
            if (error != null) ...[
              const SizedBox(height: 10),
              Text(error!, style: const TextStyle(color: AppleColors.dfcRed, fontSize: 12.5)),
            ],
            const SizedBox(height: 18),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(backgroundColor: AppleColors.emerald),
                onPressed: submitting ? null : _confirmDelivery,
                icon: const Icon(CupertinoIcons.checkmark_circle_fill, size: 18),
                label: Text(
                  submitting
                      ? 'Saving to Branch...'
                      : 'Confirm Delivered ($selectedMethod)',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
