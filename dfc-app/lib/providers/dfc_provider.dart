import 'dart:async';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/dfc_models.dart';
import '../services/api_service.dart';
import '../services/toast.dart';
import '../theme/apple_theme.dart';
import 'package:flutter/services.dart';

class DfcProvider extends ChangeNotifier {
  final DfcApiService api = DfcApiService();

  bool loading = true;
  bool locatingGps = false;
  String? error;

  StoreSettings? store;
  List<BranchModel> branches = [];
  List<HeroBanner> banners = [];
  List<MenuCategory> categories = [];
  int freeDeliveryThreshold = 2000;

  // Customer Location & Multi-Branch Routing
  String orderType = 'DELIVERY'; // DELIVERY | PICKUP
  BranchModel? selectedBranch;
  DeliveryArea? selectedArea;
  double? userLat;
  double? userLng;

  // Customer Profile (saved on device for 1-tap Checkout)
  String savedCustomerName = '';
  String savedCustomerPhone = '';
  String savedCustomerAddress = '';

  // Cart & Orders
  final List<CartItem> cart = [];
  AppliedCoupon? coupon;
  List<String> recentOrderNumbers = [];

  // Unified App Rider Session (signed in from the same Account / Sign-In tab!)
  String? riderToken;
  RiderProfile? riderProfile;
  RiderCollectionSummary? riderSummary;
  List<OrderModel> riderActiveOrders = [];
  List<OrderModel> riderCompletedOrders = [];
  bool loadingRiderData = false;

  Timer? _riderPoll;
  Timer? _orderWatch;
  final Map<String, String> _lastStatus = {};
  Set<String> _knownRiderOrderIds = {};

  // Language + Theme + Favourites (persisted)
  String lang = 'en'; // en | ur
  ThemeMode themeMode = ThemeMode.system;
  Set<String> favouriteIds = {};
  final int? detectedRefreshHz;

  int activeTabIndex = 0;
  String? activeTrackOrderNumber;

  DfcProvider({this.detectedRefreshHz}) {
    _hydrateSession();
    loadInitialData();
  }

  void _startRiderPolling() {
    _riderPoll?.cancel();
    _riderPoll = Timer.periodic(const Duration(seconds: 20), (_) {
      if (riderToken != null && !loadingRiderData) refreshRiderOrders();
    });
  }

  @override
  void dispose() {
    _riderPoll?.cancel();
    _orderWatch?.cancel();
    super.dispose();
  }

  bool get isRiderLoggedIn => riderToken != null && riderProfile != null;

  List<DeliveryArea> get deliveryAreas => selectedBranch?.deliveryAreas ?? [];

  Future<void> _hydrateSession() async {
    final prefs = await SharedPreferences.getInstance();
    recentOrderNumbers = prefs.getStringList('dfc_recent_orders') ?? [];
    lang = prefs.getString('dfc_lang') ?? 'en';
    final savedTheme = prefs.getString('dfc_theme') ?? 'system';
    themeMode = savedTheme == 'dark'
        ? ThemeMode.dark
        : savedTheme == 'light'
            ? ThemeMode.light
            : ThemeMode.system;
    favouriteIds = (prefs.getStringList('dfc_favourites') ?? []).toSet();
    savedCustomerName = prefs.getString('dfc_customer_name') ?? '';
    savedCustomerPhone = prefs.getString('dfc_customer_phone') ?? '';
    savedCustomerAddress = prefs.getString('dfc_customer_address') ?? '';

    final savedToken = prefs.getString('dfc_rider_token');
    if (savedToken != null && savedToken.isNotEmpty) {
      riderToken = savedToken;
      _startRiderPolling();
      await refreshRiderOrders();
    }

    if (recentOrderNumbers.isNotEmpty) {
      activeTrackOrderNumber ??= recentOrderNumbers.first;
    }
    _startOrderWatch();
    notifyListeners();
  }

  // ==================== LANGUAGE / FAVOURITES / REORDER ====================

  Future<void> setLang(String code) async {
    lang = code;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('dfc_lang', code);
    notifyListeners();
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    themeMode = mode;
    final prefs = await SharedPreferences.getInstance();
    final key = mode == ThemeMode.dark
        ? 'dark'
        : mode == ThemeMode.light
            ? 'light'
            : 'system';
    await prefs.setString('dfc_theme', key);
    notifyListeners();
  }

  bool isFavourite(String productId) => favouriteIds.contains(productId);

  Future<void> toggleFavourite(String productId) async {
    if (!favouriteIds.remove(productId)) favouriteIds.add(productId);
    HapticFeedback.selectionClick();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList('dfc_favourites', favouriteIds.toList());
    notifyListeners();
  }

  List<MenuProduct> get favouriteProducts =>
      allProducts.where((p) => favouriteIds.contains(p.id)).toList();

  /// Rebuilds the bag from a past order by matching names against the live menu.
  /// Returns how many lines were added (items no longer on the menu are skipped).
  int reorder(OrderModel order) {
    int added = 0;
    for (final line in order.items) {
      final matches = allProducts.where((p) => p.name == line.productName);
      if (matches.isEmpty) continue;
      final product = matches.first;
      ProductVariant? variant;
      if (line.variantName != null) {
        final v = product.variants.where((x) => x.name == line.variantName);
        if (v.isNotEmpty) variant = v.first;
      }
      final addons = <SelectedAddon>[];
      for (final sel in line.selectedAddons) {
        for (final g in product.addonGroups) {
          for (final o in g.options) {
            if (o.id == sel.optionId) {
              addons.add(SelectedAddon(
                groupId: g.id,
                groupName: g.name,
                optionId: o.id,
                optionName: o.name,
                priceDelta: o.priceDelta,
              ));
            }
          }
        }
      }
      addToCart(
        product: product,
        variant: variant,
        addons: addons,
        instructions: line.instructions ?? '',
        quantity: line.quantity > 0 ? line.quantity : 1,
      );
      added++;
    }
    if (added > 0) {
      activeTabIndex = 1;
      notifyListeners();
    }
    return added;
  }

  // ==================== LIVE ORDER STATUS WATCHER (in-app alerts) ====================

  static const Map<String, String> _statusMessages = {
    'CONFIRMED': 'DFC kitchen ne aapka order confirm kar diya.',
    'PREPARING': 'Aapka order taaza tayyar ho raha hai.',
    'OUT_FOR_DELIVERY': 'Rider aapka order le kar nikal chuka hai!',
    'DELIVERED': 'Order deliver ho gaya. Enjoy your meal!',
    'CANCELLED': 'Aapka order cancel kar diya gaya.',
  };

  void _startOrderWatch() {
    _orderWatch?.cancel();
    _orderWatch = Timer.periodic(const Duration(seconds: 15), (_) => _checkOrders());
  }

  Future<void> _checkOrders() async {
    if (isRiderLoggedIn) return;
    for (final num in recentOrderNumbers.take(3)) {
      final last = _lastStatus[num];
      if (last == 'DELIVERED' || last == 'CANCELLED') continue;
      try {
        final o = await api.fetchOrderByNumber(num);
        if (last != null && last != o.status && _statusMessages.containsKey(o.status)) {
          HapticFeedback.mediumImpact();
          showDfcBanner('Order ${o.orderNumber}', _statusMessages[o.status]!);
        }
        _lastStatus[num] = o.status;
      } catch (_) {}
    }
  }

  Future<void> saveCustomerProfile({
    required String name,
    required String phone,
    String? address,
  }) async {
    savedCustomerName = name.trim();
    savedCustomerPhone = phone.trim();
    if (address != null) savedCustomerAddress = address.trim();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('dfc_customer_name', savedCustomerName);
    await prefs.setString('dfc_customer_phone', savedCustomerPhone);
    if (address != null) {
      await prefs.setString('dfc_customer_address', savedCustomerAddress);
    }
    notifyListeners();
  }

  Future<void> addRecentOrderNumber(String orderNumber) async {
    recentOrderNumbers = [
      orderNumber,
      ...recentOrderNumbers.where((e) => e != orderNumber),
    ].take(12).toList();
    activeTrackOrderNumber = orderNumber;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList('dfc_recent_orders', recentOrderNumbers);
    notifyListeners();
  }

  Future<void> loadInitialData() async {
    loading = true;
    error = null;
    notifyListeners();
    try {
      final storePayload = await api.fetchStore(branchId: selectedBranch?.id);
      store = storePayload.store;
      branches = storePayload.branches;
      banners = storePayload.banners;
      freeDeliveryThreshold = storePayload.freeDeliveryThreshold;

      if (selectedBranch == null && branches.isNotEmpty) {
        selectedBranch = branches.first;
      } else if (selectedBranch != null) {
        final match = branches.where((b) => b.id == selectedBranch!.id);
        if (match.isNotEmpty) selectedBranch = match.first;
      }

      if (selectedArea == null && deliveryAreas.isNotEmpty) {
        selectedArea = deliveryAreas.first;
      }

      categories = await api.fetchMenu(branchId: selectedBranch?.id);
    } catch (e) {
      error = e.toString().replaceFirst('Exception: ', '');
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  /// Selects a branch and immediately syncs that branch's live menu availability & areas.
  Future<void> selectBranch(BranchModel branch, {DeliveryArea? area}) async {
    selectedBranch = branch;
    if (area != null) {
      selectedArea = area;
    } else if (branch.deliveryAreas.isNotEmpty) {
      selectedArea = branch.deliveryAreas.first;
    } else {
      selectedArea = null;
    }
    notifyListeners();
    try {
      categories = await api.fetchMenu(branchId: branch.id);
      notifyListeners();
    } catch (_) {
      // Keep current menu if transient offline
    }
  }

  /// Auto-detects customer GPS and connects to the nearest DFC branch via Haversine distance.
  Future<String> detectGpsAndConnectNearestBranch() async {
    locatingGps = true;
    notifyListeners();
    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        throw Exception('Please enable GPS Location Services on your phone.');
      }

      LocationPermission perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) {
        perm = await Geolocator.requestPermission();
      }
      if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) {
        throw Exception('Location permission denied. Please choose your area manually.');
      }

      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.high),
      );
      userLat = pos.latitude;
      userLng = pos.longitude;

      final nearestPayload = await api.fetchNearestBranch(pos.latitude, pos.longitude);
      branches = nearestPayload.branches;
      if (nearestPayload.nearestBranch != null) {
        await selectBranch(nearestPayload.nearestBranch!);
        final km = nearestPayload.nearestBranch!.distanceKm;
        return 'Auto-connected to DFC ${nearestPayload.nearestBranch!.city}${km != null ? ' ($km km away)' : ''}';
      }
      return 'GPS captured. Select your area below.';
    } finally {
      locatingGps = false;
      notifyListeners();
    }
  }

  // ==================== RIDER SESSION METHODS ====================

  Future<void> loginAsRider({required String phone, required String password}) async {
    final res = await api.riderLogin(phone: phone, password: password);
    riderToken = res.token;
    riderProfile = res.rider;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('dfc_rider_token', res.token);
    _startRiderPolling();
    await refreshRiderOrders();
    notifyListeners();
  }

  Future<void> refreshRiderOrders() async {
    if (riderToken == null) return;
    loadingRiderData = true;
    notifyListeners();
    try {
      final data = await api.fetchRiderOrders(riderToken!);
      riderProfile = data.rider;
      riderSummary = data.summary;
      final newIds = data.activeOrders.map((o) => o.id).toSet();
      if (_knownRiderOrderIds.isNotEmpty || riderActiveOrders.isNotEmpty) {
        final fresh = newIds.difference(_knownRiderOrderIds);
        if (fresh.isNotEmpty) {
          HapticFeedback.heavyImpact();
          final o = data.activeOrders.firstWhere((x) => fresh.contains(x.id));
          showDfcBanner('New delivery assigned', '${o.orderNumber} · ${o.customerName} · ${o.deliveryArea ?? ''}',
              color: AppleColors.dfcRed);
        }
      }
      _knownRiderOrderIds = newIds;
      riderActiveOrders = data.activeOrders;
      riderCompletedOrders = data.completedOrders;
    } catch (e) {
      // If token expired / unauthorized (401), log out cleanly back to Sign-In
      if (e.toString().contains('401:')) {
        await logoutRider();
        return;
      }
      // Transient offline: stop polling if we never had a valid profile
      if (riderProfile == null) _riderPoll?.cancel();
    } finally {
      loadingRiderData = false;
      notifyListeners();
    }
  }

  Future<void> riderMarkPickedUp(String orderId) async {
    if (riderToken == null) return;
    await api.updateRiderOrder(
      riderToken: riderToken!,
      orderId: orderId,
      status: 'OUT_FOR_DELIVERY',
    );
    await refreshRiderOrders();
  }

  Future<void> riderCompleteDelivery({
    required String orderId,
    required String collectedPaymentMethod,
    required int collectedAmount,
    String? deliveryNote,
  }) async {
    if (riderToken == null) return;
    await api.updateRiderOrder(
      riderToken: riderToken!,
      orderId: orderId,
      status: 'DELIVERED',
      collectedPaymentMethod: collectedPaymentMethod,
      collectedAmount: collectedAmount,
      deliveryNote: deliveryNote,
    );
    await refreshRiderOrders();
  }

  Future<void> toggleRiderDutyStatus() async {
    if (riderToken == null || riderProfile == null) return;
    final next = riderProfile!.status == 'OFFLINE' ? 'AVAILABLE' : 'OFFLINE';
    await api.updateRiderStatus(riderToken: riderToken!, status: next);
    await refreshRiderOrders();
  }

  Future<void> logoutRider() async {
    _riderPoll?.cancel();
    _knownRiderOrderIds.clear();
    riderToken = null;
    riderProfile = null;
    riderSummary = null;
    riderActiveOrders = [];
    riderCompletedOrders = [];
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('dfc_rider_token');
    notifyListeners();
  }

  // ==================== CART & NAV METHODS ====================

  void setTab(int index) {
    activeTabIndex = index;
    notifyListeners();
  }

  void openOrderTracker(String orderNumber) {
    activeTrackOrderNumber = orderNumber;
    activeTabIndex = 2;
    notifyListeners();
  }

  void setOrderType(String type) {
    orderType = type;
    notifyListeners();
  }

  void setSelectedArea(DeliveryArea area) {
    selectedArea = area;
    notifyListeners();
  }

  List<MenuProduct> get allProducts => categories.expand((c) => c.products).toList();
  List<MenuProduct> get popularProducts => allProducts.where((p) => p.isPopular).take(6).toList();
  int get itemCount => cart.fold(0, (sum, i) => sum + i.quantity);
  int get subtotal => cart.fold(0, (sum, i) => sum + i.lineTotal);

  int get deliveryFee {
    if (orderType != 'DELIVERY' || cart.isEmpty) return 0;
    if (subtotal >= freeDeliveryThreshold) return 0;
    return selectedArea?.deliveryFee ?? (selectedBranch?.defaultDeliveryFee ?? 100);
  }

  int get discount {
    if (coupon == null || subtotal == 0) return 0;
    if (coupon!.discountType == 'PERCENT') {
      final pct = ((subtotal * coupon!.discountValue) / 100).round();
      return pct > coupon!.discount ? coupon!.discount : pct;
    }
    return coupon!.discountValue > subtotal ? subtotal : coupon!.discountValue;
  }

  int get total {
    final t = subtotal - discount + deliveryFee;
    return t < 0 ? 0 : t;
  }

  void addToCart({
    required MenuProduct product,
    ProductVariant? variant,
    required List<SelectedAddon> addons,
    required String instructions,
    required int quantity,
  }) {
    final sortedIds = addons.map((a) => a.optionId).toList()..sort();
    final key =
        '${product.id}::${variant?.id ?? 'base'}::${sortedIds.join(',')}::${instructions.trim().toLowerCase()}';
    final basePrice = variant?.price ?? product.basePrice;
    final addonsTotal = addons.fold(0, (s, a) => s + a.priceDelta);
    final unitPrice = basePrice + addonsTotal;

    final idx = cart.indexWhere((i) => i.cartKey == key);
    if (idx >= 0) {
      cart[idx].quantity += quantity;
    } else {
      cart.add(
        CartItem(
          cartKey: key,
          productId: product.id,
          productName: product.name,
          productImage: product.imageUrl,
          variantId: variant?.id,
          variantName: variant?.name,
          unitPrice: unitPrice,
          quantity: quantity,
          selectedAddons: addons,
          instructions: instructions.trim(),
        ),
      );
    }
    notifyListeners();
  }

  void updateQuantity(String cartKey, int delta) {
    final idx = cart.indexWhere((i) => i.cartKey == cartKey);
    if (idx < 0) return;
    cart[idx].quantity += delta;
    if (cart[idx].quantity <= 0) cart.removeAt(idx);
    notifyListeners();
  }

  void removeItem(String cartKey) {
    cart.removeWhere((i) => i.cartKey == cartKey);
    notifyListeners();
  }

  void clearCart() {
    cart.clear();
    coupon = null;
    notifyListeners();
  }

  void setCoupon(AppliedCoupon? c) {
    coupon = c;
    notifyListeners();
  }
}
