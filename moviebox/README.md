# CineShelf — independent media player and rewards workspace

CineShelf is an independent Android media-player MVP. It searches Internet Archive records, applies a basic Public Domain / Creative Commons licence-metadata filter, supports compatible MP4 playback, and saves MP4 files in app-private storage. It does not copy MovieBox branding, unlock MovieBox content, or change third-party subscriptions or tokens.

## Account-free rewards

The app does not require email, password, Firebase, or a user account. On first use, it creates a random installation ID and exchanges it for a signed anonymous session. The server stores the points wallet, check-ins, reward ledger, and app-Premium redemption records in Cloudflare D1.

- Daily check-in: 500 app points; the daily reward resets at midnight Bangladesh time (Asia/Dhaka).
- Every 7-day consecutive streak: 1,000 bonus points.
- App Premium — 1 day: 300 points.
- App Premium — 7 days: 1,000 points.
- The 30-day redemption has been removed.

Points and passes exist only inside CineShelf. They are not MovieBox tokens or membership. The current MVP records the app-Premium entitlement; it does not unlock third-party or separately licensed media. Do not advertise benefits that are not implemented.

The anonymous installation ID is not a phone number or hardware fingerprint. It is stored in app preferences; clearing app data or reinstalling may create a new rewards profile. Because there is no account recovery, points cannot be restored after that reset. Anonymous IDs can also be copied or reset, so this basic model is not strong anti-abuse or anti-cheat protection.

## Deploy the rewards service

1. Create a Cloudflare D1 database named `cineshelf-rewards`.
2. Apply `rewards/migrations/0001_rewards.sql` to that database.
3. Replace the placeholder `database_id` in `rewards/worker/wrangler.toml`.
4. From the `rewards/worker` directory, set a private signing secret with `npx wrangler secret put SESSION_SECRET`. Use a securely generated random value of at least 32 characters. Do not commit it or paste it into chat.
5. Deploy the Worker with `npx wrangler deploy`.
6. Set the GitHub Actions repository variable `REWARDS_API_URL` to the deployed Worker base URL. Without this variable, app browsing and playback still work, but rewards remain unavailable.

## Android build

The GitHub Actions workflow creates a clean Flutter Android project, builds a debug APK, and uploads it as `cineshelf-personal-debug-apk`. A successful workflow run is required before the APK can be treated as installable.

## Current limitations

This is an MVP, not a production-verified streaming service. Licence metadata is only an initial filter; verify the actual item licence and terms before use. The current app supports basic catalogue search, MP4 playback, and app-private downloads. It does not yet provide a full commercial catalogue, subtitle selection, adaptive multi-quality streaming, Android TV UI, or a fully implemented set of Premium-only features.
