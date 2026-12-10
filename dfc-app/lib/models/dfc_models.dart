class StoreSettings {
  final String name;
  final String tagline;
  final String address;
  final String plusCode;
  final String phonePrimary;
  final String phoneSecondary;
  final String landline;
  final String whatsappNumber;
  final String socialHandle;
  final String openingTime;
  final String closingTime;
  final bool isOpen;
  final int deliveryTimeMins;
  final int minOrderAmount;
  final int defaultDeliveryFee;
  final String announcementText;

  const StoreSettings({
    required this.name,
    required this.tagline,
    required this.address,
    required this.plusCode,
    required this.phonePrimary,
    required this.phoneSecondary,
    required this.landline,
    required this.whatsappNumber,
    required this.socialHandle,
    required this.openingTime,
    required this.closingTime,
    required this.isOpen,
    required this.deliveryTimeMins,
    required this.minOrderAmount,
    required this.defaultDeliveryFee,
    required this.announcementText,
  });

  factory StoreSettings.fromJson(Map<String, dynamic> j) => StoreSettings(
        name: j['name'] ?? 'DFC',
        tagline: j['tagline'] ?? 'Delhi Fried Chicken · Craft Pizza & Fast Food',
        address: j['address'] ?? 'Delhi Mall, Pakpattan Chowk, Depalpur',
        plusCode: j['plusCode'] ?? 'MJFX+FGF',
        phonePrimary: j['phonePrimary'] ?? '0310-3377882',
        phoneSecondary: j['phoneSecondary'] ?? '0326-2277882',
        landline: j['landline'] ?? '+92 44 4540682',
        whatsappNumber: j['whatsappNumber'] ?? '923103377882',
        socialHandle: j['socialHandle'] ?? '@DFCdepalpur',
        openingTime: j['openingTime'] ?? '10:00 AM',
        closingTime: j['closingTime'] ?? '01:00 AM',
        isOpen: j['isOpen'] ?? true,
        deliveryTimeMins: (j['deliveryTimeMins'] ?? 35) as int,
        minOrderAmount: (j['minOrderAmount'] ?? 350) as int,
        defaultDeliveryFee: (j['defaultDeliveryFee'] ?? 100) as int,
        announcementText: j['announcementText'] ?? '',
      );
}

class DeliveryArea {
  final String id;
  final String branchId;
  final String name;
  final int deliveryFee;
  final int estimatedMins;

  const DeliveryArea({
    required this.id,
    required this.branchId,
    required this.name,
    required this.deliveryFee,
    required this.estimatedMins,
  });

  factory DeliveryArea.fromJson(Map<String, dynamic> j) => DeliveryArea(
        id: j['id'] ?? '',
        branchId: j['branchId'] ?? '',
        name: j['name'] ?? '',
        deliveryFee: (j['deliveryFee'] ?? 100) as int,
        estimatedMins: (j['estimatedMins'] ?? 35) as int,
      );
}

class BranchModel {
  final String id;
  final String code;
  final String name;
  final String city;
  final String address;
  final double latitude;
  final double longitude;
  final double deliveryRadiusKm;
  final String phonePrimary;
  final String whatsappNumber;
  final String openingTime;
  final String closingTime;
  final bool isOpen;
  final int deliveryTimeMins;
  final int minOrderAmount;
  final int defaultDeliveryFee;
  final double? distanceKm;
  final List<DeliveryArea> deliveryAreas;

  const BranchModel({
    required this.id,
    required this.code,
    required this.name,
    required this.city,
    required this.address,
    required this.latitude,
    required this.longitude,
    required this.deliveryRadiusKm,
    required this.phonePrimary,
    required this.whatsappNumber,
    required this.openingTime,
    required this.closingTime,
    required this.isOpen,
    required this.deliveryTimeMins,
    required this.minOrderAmount,
    required this.defaultDeliveryFee,
    this.distanceKm,
    required this.deliveryAreas,
  });

  factory BranchModel.fromJson(Map<String, dynamic> j) => BranchModel(
        id: j['id'] ?? '',
        code: j['code'] ?? 'BR-01',
        name: j['name'] ?? 'DFC',
        city: j['city'] ?? 'Depalpur',
        address: j['address'] ?? '',
        latitude: (j['latitude'] as num?)?.toDouble() ?? 30.6737,
        longitude: (j['longitude'] as num?)?.toDouble() ?? 73.6488,
        deliveryRadiusKm: (j['deliveryRadiusKm'] as num?)?.toDouble() ?? 12.0,
        phonePrimary: j['phonePrimary'] ?? '0310-3377882',
        whatsappNumber: j['whatsappNumber'] ?? '923103377882',
        openingTime: j['openingTime'] ?? '10:00 AM',
        closingTime: j['closingTime'] ?? '01:00 AM',
        isOpen: j['isOpen'] ?? true,
        deliveryTimeMins: (j['deliveryTimeMins'] ?? 35) as int,
        minOrderAmount: (j['minOrderAmount'] ?? 350) as int,
        defaultDeliveryFee: (j['defaultDeliveryFee'] ?? 100) as int,
        distanceKm: (j['distanceKm'] as num?)?.toDouble(),
        deliveryAreas: (j['deliveryAreas'] as List<dynamic>? ?? [])
            .map((e) => DeliveryArea.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class HeroBanner {
  final String id;
  final String title;
  final String subtitle;
  final String badge;
  final String ctaText;
  final String ctaCategorySlug;
  final String imageUrl;

  const HeroBanner({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.badge,
    required this.ctaText,
    required this.ctaCategorySlug,
    required this.imageUrl,
  });

  factory HeroBanner.fromJson(Map<String, dynamic> j) => HeroBanner(
        id: j['id'] ?? '',
        title: j['title'] ?? '',
        subtitle: j['subtitle'] ?? '',
        badge: j['badge'] ?? 'Featured',
        ctaText: j['ctaText'] ?? 'Order Now',
        ctaCategorySlug: j['ctaCategorySlug'] ?? 'hot-deals',
        imageUrl: j['imageUrl'] ?? '/images/hero-crown-crust.jpg',
      );
}

class ProductVariant {
  final String id;
  final String name;
  final int price;
  final bool isDefault;

  const ProductVariant({
    required this.id,
    required this.name,
    required this.price,
    required this.isDefault,
  });

  factory ProductVariant.fromJson(Map<String, dynamic> j) => ProductVariant(
        id: j['id'] ?? '',
        name: j['name'] ?? '',
        price: (j['price'] ?? 0) as int,
        isDefault: j['isDefault'] ?? false,
      );
}

class AddonOption {
  final String id;
  final String name;
  final int priceDelta;
  final bool isDefault;

  const AddonOption({
    required this.id,
    required this.name,
    required this.priceDelta,
    required this.isDefault,
  });

  factory AddonOption.fromJson(Map<String, dynamic> j) => AddonOption(
        id: j['id'] ?? '',
        name: j['name'] ?? '',
        priceDelta: (j['priceDelta'] ?? 0) as int,
        isDefault: j['isDefault'] ?? false,
      );
}

class AddonGroup {
  final String id;
  final String name;
  final String description;
  final bool isRequired;
  final int minSelect;
  final int maxSelect;
  final List<AddonOption> options;

  const AddonGroup({
    required this.id,
    required this.name,
    required this.description,
    required this.isRequired,
    required this.minSelect,
    required this.maxSelect,
    required this.options,
  });

  factory AddonGroup.fromJson(Map<String, dynamic> j) => AddonGroup(
        id: j['id'] ?? '',
        name: j['name'] ?? '',
        description: j['description'] ?? '',
        isRequired: j['isRequired'] ?? false,
        minSelect: (j['minSelect'] ?? 0) as int,
        maxSelect: (j['maxSelect'] ?? 1) as int,
        options: (j['options'] as List<dynamic>? ?? [])
            .map((e) => AddonOption.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class MenuProduct {
  final String id;
  final String categoryId;
  final String name;
  final String description;
  final String imageUrl;
  final int basePrice;
  final int? compareAtPrice;
  final bool isFeatured;
  final bool isPopular;
  final bool isDeal;
  final bool isSpicy;
  final String? badge;
  final List<ProductVariant> variants;
  final List<AddonGroup> addonGroups;

  const MenuProduct({
    required this.id,
    required this.categoryId,
    required this.name,
    required this.description,
    required this.imageUrl,
    required this.basePrice,
    this.compareAtPrice,
    required this.isFeatured,
    required this.isPopular,
    required this.isDeal,
    required this.isSpicy,
    this.badge,
    required this.variants,
    required this.addonGroups,
  });

  int get startingPrice {
    if (variants.isEmpty) return basePrice;
    return variants.map((v) => v.price).reduce((a, b) => a < b ? a : b);
  }

  factory MenuProduct.fromJson(Map<String, dynamic> j) => MenuProduct(
        id: j['id'] ?? '',
        categoryId: j['categoryId'] ?? '',
        name: j['name'] ?? '',
        description: j['description'] ?? '',
        imageUrl: j['imageUrl'] ?? '/images/pizza-tikka.jpg',
        basePrice: (j['basePrice'] ?? 0) as int,
        compareAtPrice: j['compareAtPrice'] as int?,
        isFeatured: j['isFeatured'] ?? false,
        isPopular: j['isPopular'] ?? false,
        isDeal: j['isDeal'] ?? false,
        isSpicy: j['isSpicy'] ?? false,
        badge: j['badge'] as String?,
        variants: (j['variants'] as List<dynamic>? ?? [])
            .map((e) => ProductVariant.fromJson(e as Map<String, dynamic>))
            .toList(),
        addonGroups: (j['addonGroups'] as List<dynamic>? ?? [])
            .map((e) => AddonGroup.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class MenuCategory {
  final String id;
  final String name;
  final String slug;
  final String description;
  final List<MenuProduct> products;

  const MenuCategory({
    required this.id,
    required this.name,
    required this.slug,
    required this.description,
    required this.products,
  });

  factory MenuCategory.fromJson(Map<String, dynamic> j) => MenuCategory(
        id: j['id'] ?? '',
        name: j['name'] ?? '',
        slug: j['slug'] ?? '',
        description: j['description'] ?? '',
        products: (j['products'] as List<dynamic>? ?? [])
            .map((e) => MenuProduct.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class SelectedAddon {
  final String groupId;
  final String groupName;
  final String optionId;
  final String optionName;
  final int priceDelta;

  const SelectedAddon({
    required this.groupId,
    required this.groupName,
    required this.optionId,
    required this.optionName,
    required this.priceDelta,
  });

  factory SelectedAddon.fromJson(Map<String, dynamic> j) => SelectedAddon(
        groupId: j['groupId'] ?? '',
        groupName: j['groupName'] ?? '',
        optionId: j['optionId'] ?? '',
        optionName: j['optionName'] ?? '',
        priceDelta: (j['priceDelta'] ?? 0) as int,
      );
}

class CartItem {
  final String cartKey;
  final String productId;
  final String productName;
  final String productImage;
  final String? variantId;
  final String? variantName;
  final int unitPrice;
  int quantity;
  final List<SelectedAddon> selectedAddons;
  final String instructions;

  CartItem({
    required this.cartKey,
    required this.productId,
    required this.productName,
    required this.productImage,
    this.variantId,
    this.variantName,
    required this.unitPrice,
    required this.quantity,
    required this.selectedAddons,
    required this.instructions,
  });

  int get lineTotal => unitPrice * quantity;
}

class AppliedCoupon {
  final String code;
  final String title;
  final String discountType;
  final int discountValue;
  final int discount;

  const AppliedCoupon({
    required this.code,
    required this.title,
    required this.discountType,
    required this.discountValue,
    required this.discount,
  });
}

class OrderItemModel {
  final String id;
  final String productName;
  final String productImage;
  final String? variantName;
  final int quantity;
  final int lineTotal;
  final List<SelectedAddon> selectedAddons;
  final String? instructions;

  const OrderItemModel({
    required this.id,
    required this.productName,
    required this.productImage,
    this.variantName,
    required this.quantity,
    required this.lineTotal,
    required this.selectedAddons,
    this.instructions,
  });

  factory OrderItemModel.fromJson(Map<String, dynamic> j) => OrderItemModel(
        id: j['id'] ?? '',
        productName: j['productName'] ?? '',
        productImage: j['productImage'] ?? '',
        variantName: j['variantName'] as String?,
        quantity: (j['quantity'] ?? 1) as int,
        lineTotal: (j['lineTotal'] ?? 0) as int,
        selectedAddons: (j['selectedAddons'] as List<dynamic>? ?? [])
            .map((e) => SelectedAddon.fromJson(e as Map<String, dynamic>))
            .toList(),
        instructions: j['instructions'] as String?,
      );
}

class OrderModel {
  final String id;
  final String orderNumber;
  final String branchId;
  final String? branchCode;
  final String? branchName;
  final String? branchCity;
  final String orderType;
  final String status;
  final String paymentMethod;
  final String paymentStatus;
  final String? collectedPaymentMethod;
  final int? collectedAmount;
  final String? deliveryNote;
  final String customerName;
  final String customerPhone;
  final String? deliveryArea;
  final String? deliveryAddress;
  final String? landmark;
  final double? customerLat;
  final double? customerLng;
  final double? distanceKm;
  final String? riderName;
  final String? riderPhone;
  final String? couponCode;
  final int subtotal;
  final int deliveryFee;
  final int discount;
  final int total;
  final int estimatedMins;
  final int? rating;
  final String? ratingComment;
  final String createdAt;
  final List<OrderItemModel> items;

  const OrderModel({
    required this.id,
    required this.orderNumber,
    required this.branchId,
    this.branchCode,
    this.branchName,
    this.branchCity,
    required this.orderType,
    required this.status,
    required this.paymentMethod,
    required this.paymentStatus,
    this.collectedPaymentMethod,
    this.collectedAmount,
    this.deliveryNote,
    required this.customerName,
    required this.customerPhone,
    this.deliveryArea,
    this.deliveryAddress,
    this.landmark,
    this.customerLat,
    this.customerLng,
    this.distanceKm,
    this.riderName,
    this.riderPhone,
    this.couponCode,
    required this.subtotal,
    required this.deliveryFee,
    required this.discount,
    required this.total,
    required this.estimatedMins,
    this.rating,
    this.ratingComment,
    required this.createdAt,
    required this.items,
  });

  factory OrderModel.fromJson(Map<String, dynamic> j) => OrderModel(
        id: j['id'] ?? '',
        orderNumber: j['orderNumber'] ?? '',
        branchId: j['branchId'] ?? '',
        branchCode: j['branchCode'] as String?,
        branchName: j['branchName'] as String?,
        branchCity: j['branchCity'] as String?,
        orderType: j['orderType'] ?? 'DELIVERY',
        status: j['status'] ?? 'PENDING',
        paymentMethod: j['paymentMethod'] ?? 'COD',
        paymentStatus: j['paymentStatus'] ?? 'UNPAID',
        collectedPaymentMethod: j['collectedPaymentMethod'] as String?,
        collectedAmount: j['collectedAmount'] as int?,
        deliveryNote: j['deliveryNote'] as String?,
        customerName: j['customerName'] ?? '',
        customerPhone: j['customerPhone'] ?? '',
        deliveryArea: j['deliveryArea'] as String?,
        deliveryAddress: j['deliveryAddress'] as String?,
        landmark: j['landmark'] as String?,
        customerLat: (j['customerLat'] as num?)?.toDouble(),
        customerLng: (j['customerLng'] as num?)?.toDouble(),
        distanceKm: (j['distanceKm'] as num?)?.toDouble(),
        riderName: j['riderName'] as String?,
        riderPhone: j['riderPhone'] as String?,
        couponCode: j['couponCode'] as String?,
        subtotal: (j['subtotal'] ?? 0) as int,
        deliveryFee: (j['deliveryFee'] ?? 0) as int,
        discount: (j['discount'] ?? 0) as int,
        total: (j['total'] ?? 0) as int,
        estimatedMins: (j['estimatedMins'] ?? 35) as int,
        rating: j['rating'] as int?,
        ratingComment: j['ratingComment'] as String?,
        createdAt: j['createdAt'] ?? '',
        items: (j['items'] as List<dynamic>? ?? [])
            .map((e) => OrderItemModel.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class RiderProfile {
  final String id;
  final String name;
  final String phone;
  final String vehicleNumber;
  final String status;
  final String branchId;
  final String branchCode;
  final String branchName;
  final String branchCity;
  final String branchAddress;
  final String branchPhone;

  const RiderProfile({
    required this.id,
    required this.name,
    required this.phone,
    required this.vehicleNumber,
    required this.status,
    required this.branchId,
    required this.branchCode,
    required this.branchName,
    required this.branchCity,
    required this.branchAddress,
    required this.branchPhone,
  });

  factory RiderProfile.fromJson(Map<String, dynamic> j) => RiderProfile(
        id: j['id'] ?? '',
        name: j['name'] ?? '',
        phone: j['phone'] ?? '',
        vehicleNumber: j['vehicleNumber'] ?? '',
        status: j['status'] ?? 'AVAILABLE',
        branchId: j['branchId'] ?? '',
        branchCode: j['branchCode'] ?? '',
        branchName: j['branchName'] ?? '',
        branchCity: j['branchCity'] ?? '',
        branchAddress: j['branchAddress'] ?? '',
        branchPhone: j['branchPhone'] ?? '',
      );
}

class RiderCollectionSummary {
  final int activeCount;
  final int deliveredCount;
  final int cashCollected;
  final int cardCollected;
  final int digitalCollected;
  final int totalCollected;

  const RiderCollectionSummary({
    required this.activeCount,
    required this.deliveredCount,
    required this.cashCollected,
    required this.cardCollected,
    required this.digitalCollected,
    required this.totalCollected,
  });

  factory RiderCollectionSummary.fromJson(Map<String, dynamic> j) => RiderCollectionSummary(
        activeCount: (j['activeCount'] ?? 0) as int,
        deliveredCount: (j['deliveredCount'] ?? 0) as int,
        cashCollected: (j['cashCollected'] ?? 0) as int,
        cardCollected: (j['cardCollected'] ?? 0) as int,
        digitalCollected: (j['digitalCollected'] ?? 0) as int,
        totalCollected: (j['totalCollected'] ?? 0) as int,
      );
}

class RiderDashboardPayload {
  final RiderProfile rider;
  final RiderCollectionSummary summary;
  final List<OrderModel> activeOrders;
  final List<OrderModel> completedOrders;

  const RiderDashboardPayload({
    required this.rider,
    required this.summary,
    required this.activeOrders,
    required this.completedOrders,
  });
}
