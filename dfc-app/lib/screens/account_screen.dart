import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config/app_config.dart';
import '../models/dfc_models.dart';
import '../providers/dfc_provider.dart';
import '../services/l10n.dart';
import '../theme/apple_theme.dart';
import '../widgets/motion.dart';

class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  String activeRole = 'CUSTOMER'; // CUSTOMER | RIDER

  // Customer Profile + Order History + Loyalty controllers
  final _custNameCtrl = TextEditingController();
  final _custPhoneCtrl = TextEditingController();
  final _custAddressCtrl = TextEditingController();
  bool _profileSaved = false;
  bool _hydratedProfile = false;

  List<OrderModel> _historyOrders = [];
  bool _loadingOrders = false;
  bool _searchedOrders = false;
  Map<String, dynamic>? _loyalty;

  // DFC Rider Sign-In controllers
  final _riderPhoneCtrl = TextEditingController();
  final _riderPassCtrl = TextEditingController();
  bool _obscurePass = true;
  bool _signingInRider = false;
  String? _riderError;

  @override
  void initState() {
    super.initState();
    final provider = context.read<DfcProvider>();
    if (provider.savedCustomerPhone.isNotEmpty) {
      _hydratedProfile = true;
      _custNameCtrl.text = provider.savedCustomerName;
      _custPhoneCtrl.text = provider.savedCustomerPhone;
      _custAddressCtrl.text = provider.savedCustomerAddress;
      WidgetsBinding.instance.addPostFrameCallback((_) => _lookupOrdersAndLoyalty());
    }
  }

  @override
  void dispose() {
    _custNameCtrl.dispose();
    _custPhoneCtrl.dispose();
    _custAddressCtrl.dispose();
    _riderPhoneCtrl.dispose();
    _riderPassCtrl.dispose();
    super.dispose();
  }

  Future<void> _saveProfile(DfcProvider provider) async {
    if (_custPhoneCtrl.text.trim().isEmpty) return;
    Haptics.tap();
    await provider.saveCustomerProfile(
      name: _custNameCtrl.text.trim(),
      phone: _custPhoneCtrl.text.trim(),
      address: _custAddressCtrl.text.trim(),
    );
    if (!mounted) return;
    setState(() => _profileSaved = true);
    _lookupOrdersAndLoyalty();
    Future.delayed(const Duration(seconds: 2), () {
      if (mounted) setState(() => _profileSaved = false);
    });
  }

  Future<void> _lookupOrdersAndLoyalty() async {
    final phone = _custPhoneCtrl.text.trim();
    if (phone.isEmpty) return;
    setState(() {
      _loadingOrders = true;
      _searchedOrders = true;
    });
    final api = context.read<DfcProvider>().api;
    try {
      final results = await Future.wait([
        api.fetchOrdersByPhone(phone).catchError((_) => <OrderModel>[]),
        api.fetchLoyalty(phone),
      ]);
      if (!mounted) return;
      setState(() {
        _historyOrders = results[0] as List<OrderModel>;
        _loyalty = results[1] as Map<String, dynamic>?;
      });
    } finally {
      if (mounted) setState(() => _loadingOrders = false);
    }
  }

  Future<void> _handleRiderSignIn(DfcProvider provider) async {
    final phone = _riderPhoneCtrl.text.trim();
    final pass = _riderPassCtrl.text;
    if (phone.isEmpty || pass.isEmpty) {
      setState(() => _riderError = 'Enter both your registered rider phone and password.');
      return;
    }
    setState(() {
      _signingInRider = true;
      _riderError = null;
    });
    try {
      await provider.loginAsRider(phone: phone, password: pass);
      Haptics.success();
      _riderPassCtrl.clear();
    } catch (e) {
      if (!mounted) return;
      setState(() => _riderError = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _signingInRider = false);
    }
  }

  void _handleReorder(DfcProvider provider, OrderModel order) {
    Haptics.medium();
    final added = provider.reorder(order);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          added > 0
              ? 'Added $added item${added > 1 ? 's' : ''} from ${order.orderNumber} to your bag!'
              : 'Items from ${order.orderNumber} are currently unavailable.',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<DfcProvider>();
    final p = context.apple;

    // Sync profile once SharedPreferences hydration completes after initial IndexedStack mount
    if (!_hydratedProfile && provider.savedCustomerPhone.isNotEmpty) {
      _hydratedProfile = true;
      if (_custNameCtrl.text.isEmpty) _custNameCtrl.text = provider.savedCustomerName;
      if (_custPhoneCtrl.text.isEmpty) _custPhoneCtrl.text = provider.savedCustomerPhone;
      if (_custAddressCtrl.text.isEmpty) _custAddressCtrl.text = provider.savedCustomerAddress;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _lookupOrdersAndLoyalty();
      });
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(context.tr('account'), style: const TextStyle(fontWeight: FontWeight.w700)),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 48),
        children: [
          // Unified Customer / DFC Rider Role Selector
          CupertinoSlidingSegmentedControl<String>(
            backgroundColor: p.subtle,
            thumbColor: p.surface,
            groupValue: activeRole,
            children: {
              'CUSTOMER': Padding(
                padding: const EdgeInsets.symmetric(vertical: 11),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(CupertinoIcons.person_fill, size: 15, color: p.inkPrimary),
                    const SizedBox(width: 6),
                    Text('Customer',
                        style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: p.inkPrimary)),
                  ],
                ),
              ),
              'RIDER': Padding(
                padding: const EdgeInsets.symmetric(vertical: 11),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(CupertinoIcons.car_detailed, size: 15, color: AppleColors.dfcRed),
                    const SizedBox(width: 6),
                    Text('DFC Rider',
                        style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: p.inkPrimary)),
                  ],
                ),
              ),
            },
            onValueChanged: (v) {
              if (v != null) {
                Haptics.tap();
                setState(() {
                  activeRole = v;
                  _riderError = null;
                });
              }
            },
          ),
          const SizedBox(height: 16),

          if (activeRole == 'RIDER')
            _buildRiderLoginCard(provider, p)
          else
            _buildCustomerAccountSection(provider, p),
        ],
      ),
    );
  }

  Widget _buildRiderLoginCard(DfcProvider provider, ApplePalette p) {
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: p.surface,
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: p.hairline),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: p.isDark ? 0.25 : 0.04),
            blurRadius: 18,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: AppleColors.obsidian,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: const Icon(CupertinoIcons.location_north_fill, color: Colors.white, size: 22),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'DFC Rider Console',
                      style: TextStyle(
                        fontSize: 19,
                        fontWeight: FontWeight.w700,
                        letterSpacing: -0.4,
                        color: p.inkPrimary,
                      ),
                    ),
                    Text(
                      'Sign in with your DFC Rider mobile number & password',
                      style: TextStyle(fontSize: 12, color: p.inkSecondary),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 22),
          TextField(
            controller: _riderPhoneCtrl,
            keyboardType: TextInputType.phone,
            decoration: const InputDecoration(
              labelText: 'Rider Mobile Number',
              hintText: '0312-6654321',
              prefixIcon: Icon(CupertinoIcons.phone, size: 18),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _riderPassCtrl,
            obscureText: _obscurePass,
            onSubmitted: (_) => _handleRiderSignIn(provider),
            decoration: InputDecoration(
              labelText: 'Rider Password',
              hintText: 'Provided by DFC Dispatch',
              prefixIcon: const Icon(CupertinoIcons.lock, size: 18),
              suffixIcon: IconButton(
                onPressed: () => setState(() => _obscurePass = !_obscurePass),
                icon: Icon(
                  _obscurePass ? CupertinoIcons.eye : CupertinoIcons.eye_slash,
                  size: 18,
                  color: p.inkSecondary,
                ),
              ),
            ),
          ),
          if (_riderError != null) ...[
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppleColors.dfcRed.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Text(
                _riderError!,
                style: const TextStyle(color: AppleColors.dfcRed, fontSize: 13),
              ),
            ),
          ],
          const SizedBox(height: 18),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppleColors.dfcRed,
                foregroundColor: Colors.white,
              ),
              onPressed: _signingInRider ? null : () => _handleRiderSignIn(provider),
              child: _signingInRider
                  ? const SizedBox(
                      height: 18,
                      width: 18,
                      child: CupertinoActivityIndicator(color: Colors.white),
                    )
                  : const Text('Sign In as DFC Rider'),
            ),
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: p.subtle,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(CupertinoIcons.info_circle, size: 16, color: p.inkSecondary),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'View live assigned deliveries, open GPS navigation, mark orders Delivered, and log Cash or Credit/Debit Card collection directly to your branch.',
                    style: TextStyle(fontSize: 11.5, height: 1.35, color: p.inkSecondary),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCustomerAccountSection(DfcProvider provider, ApplePalette p) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Language & Dark Mode Appearance Card
        Container(
          padding: const EdgeInsets.all(16),
          margin: const EdgeInsets.only(bottom: 14),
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
                  Text(
                    '${context.tr('language')} & Appearance',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: p.inkPrimary),
                  ),
                  if (provider.detectedRefreshHz != null)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppleColors.emerald.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        '${provider.detectedRefreshHz} Hz Smooth',
                        style: const TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          color: AppleColors.emerald,
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: CupertinoSlidingSegmentedControl<String>(
                      backgroundColor: p.subtle,
                      thumbColor: p.surface,
                      groupValue: provider.lang,
                      children: {
                        'en': Padding(
                          padding: const EdgeInsets.symmetric(vertical: 8),
                          child: Text('English',
                              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: p.inkPrimary)),
                        ),
                        'ur': Padding(
                          padding: const EdgeInsets.symmetric(vertical: 8),
                          child: Text('اردو',
                              style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: p.inkPrimary)),
                        ),
                      },
                      onValueChanged: (v) {
                        if (v != null) {
                          Haptics.tap();
                          provider.setLang(v);
                        }
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: CupertinoSlidingSegmentedControl<ThemeMode>(
                  backgroundColor: p.subtle,
                  thumbColor: p.surface,
                  groupValue: provider.themeMode,
                  children: {
                    ThemeMode.system: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      child: Text('System',
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: p.inkPrimary)),
                    ),
                    ThemeMode.light: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      child: Text('Light',
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: p.inkPrimary)),
                    ),
                    ThemeMode.dark: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      child: Text('Dark',
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: p.inkPrimary)),
                    ),
                  },
                  onValueChanged: (v) {
                    if (v != null) {
                      Haptics.tap();
                      provider.setThemeMode(v);
                    }
                  },
                ),
              ),
            ],
          ),
        ),

        // DFC Rewards (Loyalty Points & Referral Code)
        if (_loyalty != null) _buildLoyaltyCard(_loyalty!, p),

        // Express Customer Profile Card
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: p.surface,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: p.hairline),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                context.tr('customer_profile'),
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: p.inkPrimary),
              ),
              const SizedBox(height: 2),
              Text(
                'Save your details for 1-tap Checkout, Rewards & Order History.',
                style: TextStyle(fontSize: 12, color: p.inkSecondary),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _custNameCtrl,
                decoration: const InputDecoration(
                  labelText: 'Full Name',
                  prefixIcon: Icon(CupertinoIcons.person, size: 18),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _custPhoneCtrl,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(
                  labelText: 'Mobile Number',
                  hintText: '0300-4412890',
                  prefixIcon: Icon(CupertinoIcons.phone, size: 18),
                ),
                onSubmitted: (_) => _saveProfile(provider),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _custAddressCtrl,
                decoration: const InputDecoration(
                  labelText: 'Default Delivery Address',
                  prefixIcon: Icon(CupertinoIcons.house, size: 18),
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () => _saveProfile(provider),
                      child: Text(
                        _profileSaved ? '✓ Profile Saved' : context.tr('save_profile'),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton(
                    onPressed: _loadingOrders ? null : _lookupOrdersAndLoyalty,
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                      shape: const StadiumBorder(),
                    ),
                    child: Text(_loadingOrders ? '...' : 'Find'),
                  ),
                ],
              ),
            ],
          ),
        ),

        // Quick Recent Orders on Device
        if (provider.recentOrderNumbers.isNotEmpty) ...[
          const SizedBox(height: 18),
          Text(
            'Recent Orders on This Phone',
            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: p.inkSecondary),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: provider.recentOrderNumbers
                .map(
                  (orderNum) => ActionChip(
                    label: Text(orderNum, style: TextStyle(fontWeight: FontWeight.w600, color: p.inkPrimary)),
                    backgroundColor: p.surface,
                    side: BorderSide(color: p.hairline),
                    onPressed: () => provider.openOrderTracker(orderNum),
                  ),
                )
                .toList(),
          ),
        ],

        // Order History Results with 1-Tap Reorder
        const SizedBox(height: 18),
        if (_loadingOrders)
          const Center(
            child: Padding(
              padding: EdgeInsets.all(24),
              child: CupertinoActivityIndicator(radius: 13),
            ),
          )
        else if (_searchedOrders && _historyOrders.isEmpty)
          Center(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Text(
                'No orders found for this mobile number.',
                style: TextStyle(color: p.inkSecondary, fontSize: 13),
              ),
            ),
          )
        else if (_historyOrders.isNotEmpty) ...[
          Text(
            context.tr('order_history'),
            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: p.inkPrimary),
          ),
          const SizedBox(height: 10),
          ..._historyOrders.asMap().entries.map((entry) {
            final o = entry.value;
            return FadeSlideIn(
              index: entry.key,
              child: GestureDetector(
                onTap: () => provider.openOrderTracker(o.orderNumber),
                child: Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: p.surface,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: p.hairline),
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
                                Row(
                                  children: [
                                    Text(
                                      o.orderNumber,
                                      style: TextStyle(
                                        fontWeight: FontWeight.w700,
                                        fontSize: 15,
                                        color: p.inkPrimary,
                                      ),
                                    ),
                                    if (o.branchCity != null) ...[
                                      const SizedBox(width: 6),
                                      Text(
                                        '· ${o.branchCity}',
                                        style: TextStyle(fontSize: 12, color: p.inkSecondary),
                                      ),
                                    ],
                                  ],
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  o.items.map((i) => '${i.quantity}× ${i.productName}').join(', '),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(fontSize: 12, color: p.inkSecondary),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 12),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                formatPkr(o.total),
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 14,
                                  color: p.inkPrimary,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                o.status.replaceAll('_', ' '),
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: o.status == 'DELIVERED'
                                      ? AppleColors.emerald
                                      : AppleColors.dfcRed,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          OutlinedButton.icon(
                            onPressed: () => provider.openOrderTracker(o.orderNumber),
                            style: OutlinedButton.styleFrom(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                              minimumSize: Size.zero,
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                              shape: const StadiumBorder(),
                            ),
                            icon: const Icon(CupertinoIcons.location, size: 13),
                            label: Text(context.tr('track'), style: const TextStyle(fontSize: 12)),
                          ),
                          const SizedBox(width: 8),
                          ElevatedButton.icon(
                            onPressed: () => _handleReorder(provider, o),
                            style: ElevatedButton.styleFrom(
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                              minimumSize: Size.zero,
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            icon: const Icon(CupertinoIcons.arrow_2_circlepath, size: 13),
                            label: Text(context.tr('reorder'), style: const TextStyle(fontSize: 12)),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            );
          }),
        ],

        // Privacy Policy footer link (required for Play Store & App Store)
        const SizedBox(height: 20),
        Center(
          child: TextButton.icon(
            onPressed: () => launchUrl(
              Uri.parse('${AppConfig.apiBaseUrl}/privacy'),
              mode: LaunchMode.externalApplication,
            ),
            icon: Icon(CupertinoIcons.shield, size: 14, color: p.inkSecondary),
            label: Text(
              'DFC Privacy Policy',
              style: TextStyle(fontSize: 12.5, color: p.inkSecondary),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildLoyaltyCard(Map<String, dynamic> loyalty, ApplePalette p) {
    final points = (loyalty['points'] ?? 0) as int;
    final tier = (loyalty['tier'] ?? 'Bronze') as String;
    final perk = (loyalty['perk'] ?? '') as String;
    final refCode = (loyalty['referralCode'] ?? '') as String;
    final refNote = (loyalty['referralNote'] ?? '') as String;
    final next = loyalty['nextTier'] as Map<String, dynamic>?;

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF17171A), Color(0xFF2B1216)],
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.18),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  const Icon(CupertinoIcons.star_circle_fill, color: AppleColors.amber, size: 22),
                  const SizedBox(width: 8),
                  Text(
                    context.tr('loyalty'),
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: AppleColors.amber.withValues(alpha: 0.22),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  tier,
                  style: const TextStyle(
                    color: AppleColors.amber,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(
                '$points',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 32,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -1,
                ),
              ),
              const SizedBox(width: 6),
              Text(
                context.tr('points'),
                style: TextStyle(color: Colors.white.withValues(alpha: 0.7), fontSize: 13),
              ),
            ],
          ),
          if (perk.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(perk, style: TextStyle(color: Colors.white.withValues(alpha: 0.8), fontSize: 12)),
          ],
          if (next != null) ...[
            const SizedBox(height: 6),
            Text(
              '${next['pointsNeeded']} more pts to unlock ${next['name']}',
              style: TextStyle(color: Colors.white.withValues(alpha: 0.6), fontSize: 11.5),
            ),
          ],
          if (refCode.isNotEmpty) ...[
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        context.tr('referral'),
                        style: TextStyle(color: Colors.white.withValues(alpha: 0.68), fontSize: 10.5),
                      ),
                      Text(
                        refCode,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.8,
                        ),
                      ),
                    ],
                  ),
                  TextButton.icon(
                    onPressed: () {
                      Haptics.tap();
                      Clipboard.setData(ClipboardData(text: refCode));
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Referral code $refCode copied!')),
                      );
                    },
                    style: TextButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: AppleColors.obsidian,
                      shape: const StadiumBorder(),
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    ),
                    icon: const Icon(CupertinoIcons.doc_on_clipboard, size: 13),
                    label: Text(context.tr('copy'),
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
            if (refNote.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(
                refNote,
                style: TextStyle(color: Colors.white.withValues(alpha: 0.62), fontSize: 11),
              ),
            ],
          ],
        ],
      ),
    );
  }
}
