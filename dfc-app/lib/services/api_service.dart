import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../config/app_config.dart';
import '../models/dfc_models.dart';

class StorePayload {
  final StoreSettings store;
  final List<BranchModel> branches;
  final List<HeroBanner> banners;
  final int freeDeliveryThreshold;

  const StorePayload({
    required this.store,
    required this.branches,
    required this.banners,
    required this.freeDeliveryThreshold,
  });
}

class NearestBranchPayload {
  final List<BranchModel> branches;
  final BranchModel? nearestBranch;

  const NearestBranchPayload({required this.branches, this.nearestBranch});
}

class RiderLoginPayload {
  final String token;
  final RiderProfile rider;

  const RiderLoginPayload({required this.token, required this.rider});
}

class DfcApiService {
  final http.Client _client = http.Client();

  /// GET with offline fallback: the last good response is cached on device so the
  /// menu and store still open instantly on slow / no internet.
  Future<Map<String, dynamic>> _getCachedJson(Uri uri, String cacheKey, String failMsg) async {
    final prefs = await SharedPreferences.getInstance();
    try {
      final res = await _client.get(uri, headers: _headers()).timeout(const Duration(seconds: 8));
      if (res.statusCode != 200) throw Exception('$failMsg (${res.statusCode})');
      await prefs.setString('cache_$cacheKey', res.body);
      return jsonDecode(res.body) as Map<String, dynamic>;
    } catch (e) {
      final cached = prefs.getString('cache_$cacheKey');
      if (cached != null) {
        return jsonDecode(cached) as Map<String, dynamic>;
      }
      rethrow;
    }
  }

  Future<Map<String, dynamic>?> fetchLoyalty(String phone) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/loyalty?phone=${Uri.encodeQueryComponent(phone)}');
    try {
      final res = await _client.get(uri, headers: _headers()).timeout(const Duration(seconds: 8));
      if (res.statusCode != 200) return null;
      return jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {
      return null;
    }
  }

  /// Lightweight crash / error reporting to the DFC backend log.
  Future<void> reportError(String message, String stack) async {
    try {
      await _client
          .post(
            Uri.parse('${AppConfig.apiBaseUrl}/api/v1/client-errors'),
            headers: _headers(),
            body: jsonEncode({'message': message, 'stack': stack}),
          )
          .timeout(const Duration(seconds: 5));
    } catch (_) {}
  }

  Map<String, String> _headers([String? bearerToken]) => {
        'Content-Type': 'application/json',
        'X-Client-Source': 'FLUTTER_APP',
        if (bearerToken != null && bearerToken.isNotEmpty)
          'Authorization': 'Bearer $bearerToken',
      };

  Future<StorePayload> fetchStore({String? branchId}) async {
    final q = branchId != null ? '?branchId=${Uri.encodeQueryComponent(branchId)}' : '';
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/store$q');
    final data = await _getCachedJson(uri, 'store_${branchId ?? 'all'}', 'Failed to load DFC store');
    return StorePayload(
      store: StoreSettings.fromJson((data['store'] ?? {}) as Map<String, dynamic>),
      branches: (data['branches'] as List<dynamic>? ?? [])
          .map((e) => BranchModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      banners: (data['banners'] as List<dynamic>? ?? [])
          .map((e) => HeroBanner.fromJson(e as Map<String, dynamic>))
          .toList(),
      freeDeliveryThreshold: (data['freeDeliveryThreshold'] ?? 2000) as int,
    );
  }

  /// Finds nearest active DFC branch using Haversine GPS distance on the backend.
  Future<NearestBranchPayload> fetchNearestBranch(double lat, double lng) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/branches?lat=$lat&lng=$lng');
    final res = await _client.get(uri, headers: _headers()).timeout(const Duration(seconds: 10));
    if (res.statusCode != 200) {
      throw Exception('Could not match nearest branch');
    }
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final list = (data['branches'] as List<dynamic>? ?? [])
        .map((e) => BranchModel.fromJson(e as Map<String, dynamic>))
        .toList();
    return NearestBranchPayload(
      branches: list,
      nearestBranch: data['nearestBranch'] != null
          ? BranchModel.fromJson(data['nearestBranch'] as Map<String, dynamic>)
          : (list.isNotEmpty ? list.first : null),
    );
  }

  Future<List<MenuCategory>> fetchMenu({String? branchId, String? query}) async {
    final params = <String, String>{};
    if (branchId != null && branchId.isNotEmpty) params['branchId'] = branchId;
    if (query != null && query.trim().isNotEmpty) params['q'] = query.trim();
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/menu')
        .replace(queryParameters: params.isEmpty ? null : params);
    final data = await _getCachedJson(
      uri,
      'menu_${branchId ?? 'all'}_${query ?? ''}',
      'Failed to load DFC menu',
    );
    return (data['categories'] as List<dynamic>? ?? [])
        .map((e) => MenuCategory.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<AppliedCoupon> validateCoupon({
    required String code,
    required int subtotal,
  }) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/coupons/validate');
    final res = await _client
        .post(
          uri,
          headers: _headers(),
          body: jsonEncode({'code': code.trim().toUpperCase(), 'subtotal': subtotal}),
        )
        .timeout(const Duration(seconds: 10));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) {
      throw Exception(data['error'] ?? 'Invalid promo code');
    }
    return AppliedCoupon(
      code: data['code'] ?? code.toUpperCase(),
      title: data['title'] ?? '',
      discountType: data['discountType'] ?? 'FLAT',
      discountValue: (data['discountValue'] ?? 0) as int,
      discount: (data['discount'] ?? 0) as int,
    );
  }

  Future<OrderModel> placeOrder({
    required String? branchId,
    required String orderType,
    required String paymentMethod,
    String? paymentReference,
    required String customerName,
    required String customerPhone,
    String? deliveryArea,
    String? deliveryAddress,
    String? landmark,
    double? customerLat,
    double? customerLng,
    String? notes,
    String? couponCode,
    required List<CartItem> items,
  }) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/orders');
    final res = await _client
        .post(
          uri,
          headers: _headers(),
          body: jsonEncode({
            'branchId': branchId,
            'orderType': orderType,
            'paymentMethod': paymentMethod,
            'paymentReference': paymentReference,
            'customerName': customerName,
            'customerPhone': customerPhone,
            'deliveryArea': deliveryArea,
            'deliveryAddress': deliveryAddress,
            'landmark': landmark,
            'customerLat': customerLat,
            'customerLng': customerLng,
            'notes': notes,
            'couponCode': couponCode,
            'source': 'FLUTTER_APP',
            'items': items
                .map((i) => {
                      'productId': i.productId,
                      'variantId': i.variantId,
                      'quantity': i.quantity,
                      'selectedOptionIds': i.selectedAddons.map((a) => a.optionId).toList(),
                      'instructions': i.instructions,
                    })
                .toList(),
          }),
        )
        .timeout(const Duration(seconds: 15));

    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 201 && res.statusCode != 200) {
      throw Exception(data['error'] ?? 'Could not place order');
    }
    return OrderModel.fromJson(data['order'] as Map<String, dynamic>);
  }

  Future<OrderModel> fetchOrderByNumber(String orderNumber) async {
    final uri = Uri.parse(
      '${AppConfig.apiBaseUrl}/api/v1/orders/${Uri.encodeComponent(orderNumber.trim().toUpperCase())}',
    );
    final res = await _client.get(uri, headers: _headers()).timeout(const Duration(seconds: 10));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) {
      throw Exception(data['error'] ?? 'Order not found');
    }
    return OrderModel.fromJson(data['order'] as Map<String, dynamic>);
  }

  Future<OrderModel> submitOrderRating({
    required String orderNumber,
    required int rating,
    String? comment,
  }) async {
    final uri = Uri.parse(
      '${AppConfig.apiBaseUrl}/api/v1/orders/${Uri.encodeComponent(orderNumber.trim().toUpperCase())}',
    );
    final res = await _client
        .post(
          uri,
          headers: _headers(),
          body: jsonEncode({'rating': rating, 'comment': comment}),
        )
        .timeout(const Duration(seconds: 10));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) {
      throw Exception(data['error'] ?? 'Could not submit rating');
    }
    return OrderModel.fromJson(data['order'] as Map<String, dynamic>);
  }

  Future<List<OrderModel>> fetchOrdersByPhone(String phone) async {
    final uri = Uri.parse(
      '${AppConfig.apiBaseUrl}/api/v1/orders?phone=${Uri.encodeQueryComponent(phone.trim())}',
    );
    final res = await _client.get(uri, headers: _headers()).timeout(const Duration(seconds: 10));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) {
      throw Exception(data['error'] ?? 'Could not fetch orders');
    }
    return (data['orders'] as List<dynamic>? ?? [])
        .map((e) => OrderModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  // ==================== RIDER APP APIs ====================

  Future<RiderLoginPayload> riderLogin({
    required String phone,
    required String password,
  }) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/rider/login');
    final res = await _client
        .post(
          uri,
          headers: _headers(),
          body: jsonEncode({'phone': phone.trim(), 'password': password}),
        )
        .timeout(const Duration(seconds: 12));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) {
      throw Exception(data['error'] ?? 'Invalid rider phone or password');
    }
    return RiderLoginPayload(
      token: data['token'] as String,
      rider: RiderProfile.fromJson(data['rider'] as Map<String, dynamic>),
    );
  }

  Future<RiderDashboardPayload> fetchRiderOrders(String riderToken) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/rider/orders');
    final res = await _client
        .get(uri, headers: _headers(riderToken))
        .timeout(const Duration(seconds: 12));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode == 401) {
      throw Exception('401: Unauthorized rider session');
    }
    if (res.statusCode != 200) {
      throw Exception(data['error'] ?? 'Failed to load assigned orders');
    }
    return RiderDashboardPayload(
      rider: RiderProfile.fromJson(data['rider'] as Map<String, dynamic>),
      summary: RiderCollectionSummary.fromJson(data['summary'] as Map<String, dynamic>),
      activeOrders: (data['activeOrders'] as List<dynamic>? ?? [])
          .map((e) => OrderModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      completedOrders: (data['completedOrders'] as List<dynamic>? ?? [])
          .map((e) => OrderModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }

  Future<OrderModel> updateRiderOrder({
    required String riderToken,
    required String orderId,
    required String status, // OUT_FOR_DELIVERY | DELIVERED
    String? collectedPaymentMethod, // CASH | CARD | JAZZCASH | EASYPAISA
    int? collectedAmount,
    String? deliveryNote,
  }) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/rider/orders/$orderId');
    final res = await _client
        .patch(
          uri,
          headers: _headers(riderToken),
          body: jsonEncode({
            'status': status,
            if (collectedPaymentMethod != null) 'collectedPaymentMethod': collectedPaymentMethod,
            if (collectedAmount != null) 'collectedAmount': collectedAmount,
            if (deliveryNote != null && deliveryNote.trim().isNotEmpty)
              'deliveryNote': deliveryNote.trim(),
          }),
        )
        .timeout(const Duration(seconds: 12));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) {
      throw Exception(data['error'] ?? 'Could not update delivery');
    }
    return OrderModel.fromJson(data['order'] as Map<String, dynamic>);
  }

  Future<String> updateRiderStatus({
    required String riderToken,
    required String status,
  }) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/v1/rider/status');
    final res = await _client
        .patch(
          uri,
          headers: _headers(riderToken),
          body: jsonEncode({'status': status}),
        )
        .timeout(const Duration(seconds: 10));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) {
      throw Exception(data['error'] ?? 'Could not update duty status');
    }
    return data['status'] as String;
  }
}
