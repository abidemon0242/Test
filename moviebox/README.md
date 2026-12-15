# MovieBox Personal — app and rewards workspace

The Flutter MVP is in app/. It browses Internet Archive records, filters to items declaring public-domain or Creative Commons licensing, supports playback, and saves compatible MP4 files in app-private storage. This is an independent app, not a MovieBox client and not a way to alter MovieBox tokens, subscriptions, or paid access.

## Rewards
- Daily check-in: 500 app points.
- 7-day streak bonus: 1,000 points.
- 1-day app Premium: 300 points.
- 7-day app Premium: 1,000 points.
- 30-day app Premium: 4,000 points.

These points and Premium passes exist only in this app. They do not grant MovieBox membership.

## Rewards backend setup
1. Create a Cloudflare D1 database and apply rewards/migrations/0001_rewards.sql.
2. Set the D1 binding in rewards/worker/wrangler.toml and replace its placeholder database ID.
3. Set FIREBASE_PROJECT_ID in the Worker environment to the Firebase project used by the app.
4. Deploy the Worker. It verifies Firebase Authentication ID tokens using Google's published RS256 signing keys.
5. Enable Email/Password sign-in in Firebase Authentication.
6. Set GitHub Actions repository variables FIREBASE_PROJECT_ID, FIREBASE_API_KEY, FIREBASE_APP_ID, FIREBASE_MESSAGING_SENDER_ID, and REWARDS_API_URL. Do not commit credentials.

## Android build
The GitHub Actions workflow builds a debug APK. It creates a clean Android wrapper in the runner, copies the Flutter source, and uploads the APK as a workflow artifact. Firebase variables are optional for browsing and playback; sign-in and rewards need the Firebase and Worker configuration.

## Important limitations
This is an MVP, not a production-verified release. The catalogue's licence metadata is only an initial filter; check item-level licence terms before use. It currently supports basic search, MP4 playback and app-private downloads, not a full commercial streaming catalogue, subtitle system, TV UI, or adaptive multi-quality playback. Complete a successful CI build and end-to-end tests before installing it.
