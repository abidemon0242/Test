# MovieBox-style app — Rewards module

This folder is a separate app workspace. Existing website files in the repository root are intentionally untouched.

## Reward design

- Daily check-in: **500 points** (internal app points, not MovieBox tokens).
- Streak bonus: **1,000 extra points** when a user completes a 7-day streak.
- Reward catalogue:
  - 1-day app Premium: 300 points
  - 7-day app Premium: 1,000 points
  - 30-day app Premium: 4,000 points
- One check-in per authenticated account per UTC calendar day.
- Every balance change is recorded in an immutable ledger.
- Redemption is deducted server-side and cannot create MovieBox membership or MovieBox tokens.

## Backend

Cloudflare Worker + D1. The API verifies Firebase Authentication ID tokens (RS256) against Google's published signing keys. Set FIREBASE_PROJECT_ID to the same Firebase project used by the Android app. User IDs are read only from the verified token; never accept a user ID supplied in a request body.

### Setup

1. Create a Cloudflare D1 database.
2. Apply `rewards/migrations/0001_rewards.sql`.
3. Configure `DB` in the Worker and set the `JWT_SECRET` secret in Cloudflare.
4. Replace the placeholder D1 database ID in `rewards/worker/wrangler.toml`.
5. Deploy the Worker.
6. Integrate your app's real authentication provider so it issues JWTs with a stable `sub` claim.

No API keys or secrets belong in this repository.

### API endpoints

- `GET /api/rewards/me` — points balance, streak and catalogue.
- `POST /api/rewards/check-in` — claim the daily 500 points and eligible 7-day streak bonus.
- `POST /api/rewards/redeem` — redeem an app Premium pass using points.

## Flutter UI

The starter UI and HTTP client are in `rewards/flutter/lib/`. Add the `http` package to the eventual Flutter app, create a `RewardsApi` using the deployed Worker URL and your existing secure access-token provider, then open `RewardsScreen(api: api)`.

## Not finished yet

The code is an MVP and still requires a real D1 database, Worker deployment, Firebase project configuration, Android build verification, and end-to-end testing before production use. Missions, referrals, and any viewing-based tasks should be added only when the server can verify completion independently; never award points merely because a client says a task was completed.

**Scope:** Points and Premium passes work only inside this app. They do not generate MovieBox redeem tokens or grant MovieBox membership.
