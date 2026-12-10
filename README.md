# DFC (Delhi Fried Chicken) — Complete Multi-Branch Ecosystem

Unified Apple-clean ordering platform built for **DFC (Delhi Fried Chicken)** across Pakistan:
- **[`dfc-web/`](./dfc-web)** — Next.js 15 Storefront Website, Multi-Branch Admin Panel, Reports & Analytics, Thermal 80mm Receipt Printing, Loyalty & Rider REST APIs (`/api/v1/...`), and Privacy Policy (`/privacy`).
- **[`dfc-app/`](./dfc-app)** — 120Hz-ready Flutter Mobile App for **iPhone (ProMotion)** & **Android (Impeller + High Refresh Rate)** featuring both **Customer Ordering** and **Integrated DFC Rider Delivery Console** in a single app, Dark Mode, Urdu/English RTL, Favourites, Reorder, Loyalty Rewards, and Offline Menu Cache.
- **[`.github/workflows/`](./.github/workflows)** — Automated GitHub Actions pipelines that build downloadable **Android APKs**, **Google Play AAB**, **iPhone IPA**, and verify **Website CI** on every push!

---

## Automated GitHub Actions Pipelines

### 1. Mobile App Builds (`.github/workflows/build-mobile.yml`)
Runs automatically on pushes to `main` (touching `dfc-app/`), version tags (`v*`), or manually via **Actions → Build DFC Mobile App → Run workflow**:
1. **Quality Gate:** `flutter analyze` (0 issues) + `flutter test`.
2. **Android (`ubuntu-latest`):** Builds and uploads:
   - `DFC-Android-universal.apk` (install directly on any Android phone)
   - `DFC-Android-arm64-v8a.apk`, `DFC-Android-armeabi-v7a.apk`, `DFC-Android-x86_64.apk`
   - `DFC-PlayStore.aab` (Google Play Console bundle)
3. **iPhone (`macos-15`):** Builds and uploads:
   - `DFC-iOS-unsigned.ipa` (ready out of the box — download & install via AltStore / Sideloadly / TrollStore without needing Apple Developer certs)
   - Automatically switches to `DFC-iOS-signed.ipa` once Apple signing secrets are configured!
4. **GitHub Releases:** Tagging a version (e.g. `git tag v2.2.0 && git push origin v2.2.0`) or checking **"Publish downloadable GitHub Release"** attaches all APKs, AAB, and IPA directly to the repository's **Releases** page.

### 2. Configure Your Live Backend URL on GitHub
Go to **GitHub Repo → Settings → Secrets and variables → Actions → Variables** and add:
- **`API_BASE_URL`** = `https://your-live-dfc-domain.com` (your Vercel/custom HTTPS backend URL)

### 3. Optional Production Signing Secrets (for Play Store & App Store)
Add under **GitHub Repo → Settings → Secrets and variables → Actions → Secrets**:
- **Android Play Store:**
  - `ANDROID_KEYSTORE_BASE64` (`base64 -w0 upload-keystore.jks`)
  - `ANDROID_KEYSTORE_PASSWORD`
  - `ANDROID_KEY_ALIAS`
  - `ANDROID_KEY_PASSWORD`
- **iPhone App Store / Ad-Hoc:**
  - `IOS_CERTIFICATE_BASE64` (`base64 -w0 cert.p12`)
  - `IOS_CERTIFICATE_PASSWORD`
  - `IOS_PROVISIONING_PROFILE_BASE64` (`base64 -w0 profile.mobileprovision`)
  - `IOS_EXPORT_OPTIONS_PLIST_BASE64` (optional `ExportOptions.plist`)

### 4. Website & Backend CI (`.github/workflows/ci-web.yml`)
Runs `npm ci`, `prisma generate`, `prisma db push`, `tsc --noEmit`, `eslint`, and `next build` on every `dfc-web/` change. See [`dfc-web/DEPLOYMENT_POSTGRES.md`](./dfc-web/DEPLOYMENT_POSTGRES.md) for Vercel + Neon/Supabase Postgres live hosting setup.
