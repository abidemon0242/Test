# MovieBox Personal — Flutter MVP

Independent media browser; it does not connect to MovieBox accounts, tokens, subscriptions, private APIs, or paid-content bypasses.

Included: Internet Archive film discovery, declared public-domain / Creative Commons licence filtering, network playback, app-private offline downloads, Firebase email/password authentication, and an in-app rewards page.

## Build configuration
The GitHub Actions workflow generates the Android platform wrapper and builds a debug APK. Add repository Actions variables:
- FIREBASE_PROJECT_ID
- FIREBASE_API_KEY
- FIREBASE_APP_ID
- FIREBASE_MESSAGING_SENDER_ID
- REWARDS_API_URL

Without Firebase values, browse/play/download work but sign-in and rewards remain disabled. Rewards also require the Cloudflare Worker and D1 database to be deployed and configured with the same Firebase project ID.

## Rights and limitations
Licence metadata is a first-pass filter, not a legal guarantee. Confirm item-level terms before reuse or redistribution. Offline files remain in app-private storage. The app does not scrape MovieBox, unlock subscriptions, remove third-party ads, or bypass access controls.
