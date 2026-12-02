# Signing & Store Submission Requirements (`docs/SIGNING.md`)

> **Security Rule:** Never commit signing keys, `.jks`/`.keystore`, `.p12`, `.mobileprovision`, or `agconnect-services.json` files to the repository. Inject them via GitHub Actions Secrets.

| Platform / Store | Required Secrets / Credentials | Notes |
|---|---|---|
| **Android (Google Play)** | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Builds `standardDemo` / `standardProd` `.aab` & `.apk` |
| **Huawei AppGallery** | `HUAWEI_AGCONNECT_JSON_BASE64`, `ANDROID_KEYSTORE_*` | `huawei` flavor has **zero** Google Play Services; HarmonyOS NEXT requires a separate future ArkTS wrapper |
| **iOS (App Store / TestFlight)** | `APPLE_CERTIFICATE_P12_BASE64`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_PROVISIONING_PROFILE_BASE64`, `APP_STORE_CONNECT_API_KEY` | Requires `macos-latest` + Xcode |
| **Apple Wallet (`.pkpass`)** | `APPLE_PASS_TYPE_CERT_P12`, `APPLE_WWDR_CERT` | Unsigned JSON manifest generated in demo |
| **Google Wallet** | `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SA_JSON` | Unsigned JWT payload generated in demo |
| **Windows (`.exe` / `.msi`)** | `WINDOWS_CERTIFICATE_THUMBPRINT` (optional EV/OV cert) | Unsigned NSIS/MSI builds work for local testing |
| **macOS (`.dmg`)** | `APPLE_SIGNING_IDENTITY`, `APPLE_NOTARIZATION_ID` | Requires `macos-latest` |
