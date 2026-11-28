---
name: AdMob decisions
description: Rules for test vs live ads, rewarded sponsor message, interstitial pacing, ATT and consent in Football Club Inc
---
- Live ad units only in release builds with EXPO_PUBLIC_ADMOB_LIVE_ADS=true; the owner has not approved live ads (as of 2026-11-28). Production App ID with Google demo units is the test setup.
  **Why:** owner requires test ads in development and TestFlight until explicit approval.
- Rewarded ad = optional "sponsor message" (+$20, 24h). It is separate from the in-game sponsor bonus, which must stay free and unchanged. Ad-free owners collect it directly on the same cooldown.
  **Why:** the owner banned new gameplay changes; live rewards only after a signed SSV server callback.
- Interstitial after every 2nd senior match, only at an idle pause; never during a purchase or action; never for ad-free owners. No banners.
- Non-personalised ads only, so no ATT prompt. Adding personalised ads requires adding ATT first.
**How to apply:** keep these when touching ads, the shop or the sponsor UI.
