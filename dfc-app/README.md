# DFC — Apple-Clean Multi-Branch Flutter App (Customer + Rider Console)

Pizza Online–style ordering & delivery ecosystem crafted with Apple Human Interface Guidelines aesthetics for **DFC (Delhi Fried Chicken)**, built for nationwide multi-branch expansion across Pakistan and synced live to the unified `dfc-web` REST API (`/api/v1/...`).

## Features Included (v2.0)

### Customer Ordering Mode
- **Unified Brand Experience**: Clean **"DFC"** branding across every city — automatically adapts menu stock, phone numbers, hours, and pinned map location to the customer's matched branch.
- **Smart Area & GPS Auto-Routing**:
  - Tap **GPS Locate** to automatically connect to the nearest active DFC branch using Haversine distance (`GET /api/v1/branches?lat=&lng=`).
  - Or search **any area across Pakistan** in the Area Picker — selecting an area automatically connects the app to that city's branch so every order routes straight to the right kitchen.
- **Pizza & Deal Customizer**: Sizes (Small/Medium/Large/XL), required crust choices, deal flavor pickers, drinks, extra toppings, dips, and kitchen notes.
- **Bag & Promo Engine**: Free delivery progress bar (`Rs. 2,000+`), quantity steppers, promo codes (`DFC10`, `WELCOME100`, `FAMILY250`), live PKR summary.
- **Express Checkout**: Remembers returning customer profile on device, supports 1-tap **GPS Pin for Rider Navigation**, and accepts **Cash on Delivery**, **Card on Delivery**, **JazzCash**, and **EasyPaisa** (`X-Client-Source: FLUTTER_APP`).
- **Live Order Tracking & Post-Delivery Rating**: 5-step tracker auto-polling every 8 seconds, pinned Google Maps drop-off, assigned Rider call button, collected payment badge, and **1–5★ Post-Delivery Rating** (`POST /api/v1/orders/[orderNumber]`).

### Integrated DFC Rider Mode (Same App!)
- **Unified Sign-In (`Account` Tab → `DFC Rider`)**: Riders sign in right from the same Account & Sign-In screen as customers using the **mobile number & password** created by their branch admin in the Website Admin Panel (`Riders` tab).
- **Live Assigned Orders Console**: Pull-to-refresh assigned deliveries with customer name, 1-tap **Call Customer**, 1-tap **Google Maps Turn-by-Turn Navigation** (uses customer GPS pin when available), and full item + instruction checklist.
- **Delivery Workflow & Payment Collection**:
  - Mark order **Picked Up · Start Delivery** (`OUT_FOR_DELIVERY`) — updates the customer's live tracker immediately.
  - Mark **Delivered & Collect Payment** — record whether the customer paid via **Cash**, **Credit / Debit Card**, **JazzCash**, or **EasyPaisa**, confirm amount & optional delivery note, and automatically release the rider back to `AVAILABLE`.
- **Live Cash / Card Settlement Totals**: Real-time breakdown of Cash Collected, Card Collected, Digital Payments, and Deliveries Done synced directly with the Admin Panel.
- **Online / Offline Duty Toggle** & **Sign Out** back to Customer App.

### Seeded Rider Test Credentials
| Branch | Rider Name | Mobile Number | Password |
|---|---|---|---|
| BR-01 Depalpur | Bilal Ahmed | `0312-6654321` | `Rider@123` |
| BR-02 Okara | Imran Saleem | `0301-8899001` | `Rider@123` |
| BR-03 Sahiwal | Kamran Nawaz | `0321-5543210` | `Rider@123` |

*(Admins can create new riders or reset any rider's app password anytime in `Admin Panel → Riders`.)*

## iPhone & Android Optimisations (v2.1)
- **Native feel on both platforms**: iOS slide transitions with edge-swipe-back on Android too, bounce scrolling, haptic feedback on taps/add-to-bag/delivery, edge-to-edge transparent status & nav bars, portrait lock, text-scale clamp so layouts never break.
- **Clean animations**: staggered fade-slide list entrances, press-scale cards, animated floating "View Bag" bar, tab cross-fade, image fade-in, and skeleton loading instead of spinners.
- **Performance**: images decoded at display size (`cacheWidth`) to cut RAM on low-end Android, `RepaintBoundary` on menu cards, compressed bundled photos (3.2 MB → 1.2 MB), rider orders auto-refresh every 20 s.
- **Android**: sparkle ripple, `minSdk 23`, release builds use R8 shrinking (`--split-per-abi` for ~60% smaller APKs). **iOS**: no-ripple press feedback, location & URL-scheme entries pre-configured by the setup script.

- **90/120 Hz (v2.2)**: Android is switched to the panel's highest refresh rate (`flutter_displaymode`), iPhone ProMotion 120 Hz is unlocked via `CADisableMinimumFrameDurationOnPhone`, touch input is resampled to the display rate, and the Impeller renderer is enabled (no shader-compile jank). Animations are repaint-isolated so they stay at full frame rate.

## How to Run & Build

1. Start the DFC backend: `cd ../dfc-web && npm run start -- -H 0.0.0.0 -p 3000`
2. One-time platform setup (needs Flutter SDK; generates Android/iOS, adds GPS permissions, minSdk, Info.plist keys):
   ```bash
   cd dfc-app && ./scripts/setup_platforms.sh
   ```
3. Run: `flutter run --dart-define=API_BASE_URL=http://YOUR_PC_IP:3000`
4. Android release: `flutter build apk --release --split-per-abi --dart-define=API_BASE_URL=https://your-live-dfc-domain.com`
5. iPhone release (macOS + Xcode): `flutter build ipa --release --dart-define=API_BASE_URL=https://your-live-dfc-domain.com`
