# CineShelf — Flutter Android MVP

An independent Android media player with no mandatory account or sign-in. It does not connect to MovieBox accounts, tokens, subscriptions, private APIs, or paid-content bypasses.

Included: Internet Archive catalogue search, a basic Public Domain / Creative Commons licence-metadata filter, network MP4 playback, app-private offline downloads, and anonymous server-backed rewards.

## Rewards

On first use, the app creates a random installation ID and requests a signed anonymous session from the Cloudflare Worker. It does not ask for an email address, password, phone number, or hardware identifier. Wallet balances, daily check-ins, streak bonuses, and redemption records are stored in Cloudflare D1.

- Daily check-in: 500 app points.
- 7-day consecutive streak: 1,000 bonus points.
- App Premium — 1 day: 300 points.
- App Premium — 7 days: 1,000 points.
- 30-day redemption removed.

The anonymous profile is tied to app data on that installation. Clearing app data or reinstalling can create a new profile; there is no account recovery. This design is convenient but is not strong anti-abuse protection.

## Build

The GitHub Actions workflow creates the Android wrapper and builds a debug APK. Set the repository Actions variable `REWARDS_API_URL` to the deployed Cloudflare Worker URL to enable rewards. Without it, catalogue browsing, playback, and downloads still work.

## Rights and limitations

Licence metadata is an initial filter, not a legal guarantee. Confirm each item's licence and terms before use or redistribution. The current MVP supports basic search, compatible MP4 playback, and app-private downloads. It does not include a licensed commercial catalogue, subtitles, adaptive multi-quality streaming, TV UI, or implemented Premium-only features. Premium redemptions currently record app-only entitlements and do not unlock third-party media.
