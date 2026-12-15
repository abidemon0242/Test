# MovieBox-style app — Rewards module

This folder is a separate app workspace. Existing website files in the repository root are intentionally untouched.

## Reward design

- Daily check-in: **500 points** (internal app points, not MovieBox tokens).
- Streak bonus: **1,000 extra points** when a user completes a 7-day streak.
- Reward catalogue:
  - 1-day app Premium: 2,500 points
  - 7-day app Premium: 12,000 points
  - 30-day app Premium: 40,000 points
- One check-in per authenticated account per UTC calendar day.
- Every balance change is recorded in an immutable ledger.
- Redemption is deducted server-side and cannot create MovieBox membership or MovieBox tokens.

## Backend

Cloudflare Worker + D1. The API expects an HS256 JWT in the Authorization header. The token must be issued by your app's trusted authentication service; never accept a user ID supplied in a request body.

### Setup

1. Create a Cloudflare D1 database.
2. Apply `migrations/0001_rewards.sql`.
3. Configure `DB` in the Worker and set the `JWT_SECRET` secret in Cloudflare.
4. Deploy this Worker.
5. Integrate your app's real authentication provider so it issues JWTs with a stable `sub` claim.

No API keys or secrets belong in this repository.

### Endpoints

- `GET /api/rewards/me` — points balance, streak and catalogue.
- `POST /api/rewards/check-in` — claim the daily 500 points and eligible 7-day streak bonus.
- `POST /api/rewards/redeem` — redeem an app Premium pass using points.

### Important

This is the first backend slice, not a finished APK or a production-ready full app. Mission rewards, referrals and the Flutter rewards screen should be added after authentication is connected and tested. The server must verify mission completion itself; never award points merely because a client says a task was completed.
