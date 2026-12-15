# MovieBox Personal — Flutter MVP

Independent media browser; it does not connect to MovieBox accounts, tokens, subscriptions, private APIs, or paid-content bypasses.

Included: Internet Archive film discovery, declared public-domain / Creative Commons licence filtering, network playback, app-private offline downloads, and optional Firebase email/password authentication.

Build: GitHub Actions creates the Android wrapper and builds a debug APK. Add Actions variables FIREBASE_PROJECT_ID, FIREBASE_API_KEY, and FIREBASE_APP_ID, FIREBASE_MESSAGING_SENDER_ID to enable sign-in. Without them, browse/play/download remain available but account features are disabled.

Rights note: licence metadata is a first-pass filter, not a legal guarantee. Confirm item-level terms before reuse or redistribution. The app does not scrape MovieBox or bypass access controls.
