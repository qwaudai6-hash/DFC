import 'package:flutter/widgets.dart';
import 'package:provider/provider.dart';
import '../providers/dfc_provider.dart';

/// Lightweight English / Urdu translations (no code-gen needed).
class L10n {
  static const Map<String, Map<String, String>> _t = {
    'en': {
      'menu': 'Menu',
      'bag': 'Bag',
      'track': 'Track',
      'account': 'Account',
      'all_menu': 'All Menu',
      'favourites': 'Favourites',
      'search_hint': 'Search Crown Crust, Zinger, Wings, Deals...',
      'deliver_to': 'Deliver to',
      'pickup': 'Pickup',
      'view_bag': 'View Your Bag',
      'your_bag': 'Your Bag',
      'bag_empty': 'Your bag is empty',
      'browse_menu': 'Browse Menu',
      'checkout': 'Proceed to Checkout',
      'place_order': 'Place Order',
      'subtotal': 'Subtotal',
      'delivery_fee': 'Delivery Fee',
      'grand_total': 'Grand Total',
      'contact_details': 'Contact Details',
      'payment_method': 'Payment Method',
      'track_order': 'Track Order',
      'step_placed': 'Order Placed',
      'step_confirmed': 'Confirmed by Kitchen',
      'step_preparing': 'Freshly Preparing',
      'step_onway': 'Rider on the Way',
      'step_delivered': 'Delivered',
      'reorder': 'Reorder',
      'language': 'Language',
      'loyalty': 'DFC Rewards',
      'points': 'points',
      'referral': 'Your referral code',
      'copy': 'Copy',
      'order_history': 'Order History',
      'customer_profile': 'Customer Profile',
      'save_profile': 'Save & Load Orders',
      'add': '+ Add',
    },
    'ur': {
      'menu': 'مینو',
      'bag': 'تھیلا',
      'track': 'ٹریک',
      'account': 'اکاؤنٹ',
      'all_menu': 'پورا مینو',
      'favourites': 'پسندیدہ',
      'search_hint': 'کراؤن کرسٹ، زنگر، وِنگز، ڈیلز تلاش کریں...',
      'deliver_to': 'ڈیلیوری کا علاقہ',
      'pickup': 'پک اپ',
      'view_bag': 'اپنا تھیلا دیکھیں',
      'your_bag': 'آپ کا تھیلا',
      'bag_empty': 'آپ کا تھیلا خالی ہے',
      'browse_menu': 'مینو دیکھیں',
      'checkout': 'چیک آؤٹ کریں',
      'place_order': 'آرڈر کریں',
      'subtotal': 'ذیلی کل',
      'delivery_fee': 'ڈیلیوری فیس',
      'grand_total': 'کل رقم',
      'contact_details': 'رابطے کی تفصیل',
      'payment_method': 'ادائیگی کا طریقہ',
      'track_order': 'آرڈر ٹریک کریں',
      'step_placed': 'آرڈر موصول ہوا',
      'step_confirmed': 'کچن نے تصدیق کی',
      'step_preparing': 'تازہ تیار ہو رہا ہے',
      'step_onway': 'رائیڈر راستے میں ہے',
      'step_delivered': 'ڈیلیور ہو گیا',
      'reorder': 'دوبارہ آرڈر کریں',
      'language': 'زبان',
      'loyalty': 'ڈی ایف سی انعامات',
      'points': 'پوائنٹس',
      'referral': 'آپ کا ریفرل کوڈ',
      'copy': 'کاپی',
      'order_history': 'آرڈر کی تاریخ',
      'customer_profile': 'کسٹمر پروفائل',
      'save_profile': 'محفوظ کریں اور آرڈرز دیکھیں',
      'add': '+ شامل',
    },
  };

  static String t(String lang, String key) => _t[lang]?[key] ?? _t['en']![key] ?? key;
}

extension TrContext on BuildContext {
  /// Translate [key] using the language selected in the app (rebuilds on change).
  String tr(String key) => L10n.t(watch<DfcProvider>().lang, key);
}
