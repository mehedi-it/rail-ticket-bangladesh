# Store Listing, Privacy Policy & Data-Safety Drafts (`docs/STORE_LISTING.md`)

## 1. Store App Names & Non-Impersonation Notice
- **App Name:** `Rail Ticket Bangladesh — Open-Source Demo`
- **Package / Bundle ID:** `com.mehediit.railticket.demo` (`com.mehediit.railticket.demo.huawei` for AppGallery)
- **Disclaimer:** This open-source demonstration application is **NOT** an official government service and does not issue real railway tickets or process real financial transactions.
- **First-Launch Gate:** Users must acknowledge the bilingual demo disclaimer (`ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয় / Open-source demo — not a real ticket or transaction.`) on first launch.

## 2. Privacy Policy Draft
- **Identity Data:** Raw NID / Birth Certificate numbers are **never** stored. Only salted `HMAC-SHA256` hashes and last 4 digits are used for quota demonstration.
- **Payments:** Demo payment screens simulate mobile wallets and cards locally; zero real payment credentials or funds are collected.
- **Camera & NFC:** Used strictly on-device by the TTE Inspector mode to scan QR codes and read NFC tags.
- **Support Contact:** Mehedi IT Solution — `01788326333` (`https://mehediit.com`).

## 3. Google Play Data Safety / Apple App Privacy Summary
- **Data Collected:** None shared with third parties; demo booking state is stored locally or on the user-configured demo server.
- **Encryption in Transit:** Production flavors enforce HTTPS (`usesCleartextTraffic="false"`, strict ATS).
