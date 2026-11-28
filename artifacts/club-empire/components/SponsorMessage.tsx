import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Text, View } from 'react-native';
import { TEST_AD_CREDIT_ID, TEST_AD_REWARD_CASH } from '@workspace/api-zod';
import { fmtDuration, money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Btn, F, Muted } from '@/components/ui';
import { getShopSession, shopRequest, syncVerifiedCredits } from '@/components/shopApi';
import { SPONSOR_MESSAGE_COOLDOWN_MS, sponsorMessageMode } from '@/components/adPolicy';
import { getAdState, setAdState, subscribeAdState } from '@/components/adState';
import {
  AD_REQUEST_OPTIONS,
  AD_UNITS,
  ADS_SUPPORTED,
  LIVE_ADS,
  loadAdsModule,
  prepareAds,
  privacyOptionsRequired,
  showPrivacyOptions,
} from '@/components/ads';

type RewardedAdInstance = import('react-native-google-mobile-ads').RewardedAd;

/**
 * Optional sponsor message: watch a rewarded ad for a small cash bonus once every
 * 24 hours. Ad-free owners collect the same bonus on the same cooldown without an ad.
 * `adFree` is the store-verified status; when omitted, the last verified status is used.
 */
export function SponsorMessage({ adFree: adFreeProp }: { adFree?: boolean }) {
  const c = useColors();
  const { claimSponsorMessage, applyVerifiedShopCredit, sponsorMessageClaimedAt } = useGame();
  const rememberedAdFree = useSyncExternalStore(subscribeAdState, () => getAdState().adFree);
  const adFree = adFreeProp ?? rememberedAdFree;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [privacyRequired, setPrivacyRequired] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (adFreeProp !== undefined) setAdState({ adFree: adFreeProp });
  }, [adFreeProp]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!ADS_SUPPORTED) return;
    prepareAds()
      .then(() => privacyOptionsRequired())
      .then(setPrivacyRequired)
      .catch(() => {});
    return () => { cleanupRef.current?.(); cleanupRef.current = null; };
  }, []);

  const mode = sponsorMessageMode(adFree, sponsorMessageClaimedAt, now);
  const remaining = SPONSOR_MESSAGE_COOLDOWN_MS - (now - sponsorMessageClaimedAt);

  const collectAdFree = async () => {
    if (busy) return;
    setBusy(true);
    const saved = await claimSponsorMessage('ad_free');
    setNote(saved ? `Sponsor bonus added: ${money(TEST_AD_REWARD_CASH)}.` : 'The sponsor bonus could not be saved.');
    setBusy(false);
  };

  /** Live ads: cash is only granted after AdMob's signed server-side callback arrives. */
  const awaitVerifiedReward = async () => {
    const session = await getShopSession();
    for (let attempt = 0; attempt < 15; attempt++) {
      const applied = await syncVerifiedCredits(
        session,
        applyVerifiedShopCredit,
        (productId) => productId === TEST_AD_CREDIT_ID,
      );
      if (applied.includes(TEST_AD_CREDIT_ID)) return true;
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
    return false;
  };

  const watch = async () => {
    if (!ADS_SUPPORTED || busy || mode !== 'watch_ad' || getAdState().purchaseInProgress) return;
    setBusy(true);
    setNote('Preparing the sponsor message…');
    const finish = () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
      setAdState({ rewardedShowing: false });
      setBusy(false);
    };
    try {
      if (!(await prepareAds())) {
        setNote('No ad was requested because your privacy choices do not allow it.');
        setBusy(false);
        return;
      }
      const session = await getShopSession();
      // The server issues a one-time nonce and enforces the same 24-hour cooldown.
      const nonce = await shopRequest<{ appUserId: string; nonce: string }>('/ads/nonce', session, { method: 'POST' });
      const ads = await loadAdsModule();
      const ad: RewardedAdInstance = ads.RewardedAd.createForAdRequest(AD_UNITS.rewarded, {
        ...AD_REQUEST_OPTIONS,
        serverSideVerificationOptions: { userId: nonce.appUserId, customData: nonce.nonce },
      });
      let earned = false;
      const removers = [
        ad.addAdEventListener(ads.RewardedAdEventType.LOADED, () => {
          setAdState({ rewardedShowing: true });
          ad.show().catch(() => {
            setNote('The sponsor message could not be opened. No reward was added.');
            finish();
          });
        }),
        ad.addAdEventListener(ads.RewardedAdEventType.EARNED_REWARD, () => { earned = true; }),
        ad.addAdEventListener(ads.AdEventType.ERROR, () => {
          setNote('No sponsor message is available right now. No reward was added.');
          finish();
        }),
        ad.addAdEventListener(ads.AdEventType.CLOSED, () => {
          setAdState({ rewardedShowing: false });
          if (!earned) {
            setNote('The sponsor message was closed early, so no reward was added.');
            finish();
            return;
          }
          if (LIVE_ADS) {
            setNote('Verifying the reward with the server…');
            awaitVerifiedReward()
              .then((ok) => setNote(ok
                ? `Verified sponsor reward added: ${money(TEST_AD_REWARD_CASH)}.`
                : 'The reward is still being verified. It will be added when the shop syncs.'))
              .catch(() => setNote('The reward is still being verified. It will be added when the shop syncs.'))
              .finally(finish);
          } else {
            claimSponsorMessage('test_sdk_earned')
              .then((ok) => setNote(ok ? `Test sponsor reward added: ${money(TEST_AD_REWARD_CASH)}.` : 'The reward could not be saved.'))
              .finally(finish);
          }
        }),
      ];
      cleanupRef.current = () => removers.forEach((remove) => remove());
      ad.load();
    } catch (cause) {
      setNote(cause instanceof Error ? cause.message : 'The sponsor message is unavailable. No reward was added.');
      finish();
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <Muted>
        {adFree
          ? `Ad removal is active: collect the sponsor bonus of ${money(TEST_AD_REWARD_CASH)} once every 24 hours without watching an ad.`
          : `Optional: watch a short sponsor message for ${money(TEST_AD_REWARD_CASH)} once every 24 hours. It never blocks progress.`}
      </Muted>
      {mode === 'cooling_down' && (
        <Muted>Next sponsor bonus in {fmtDuration(Math.max(0, remaining / 1000))}.</Muted>
      )}
      {mode === 'collect_ad_free' && (
        <Btn
          testID="collect-sponsor-message"
          label={busy ? 'Collecting…' : 'Collect sponsor bonus'}
          sub={`+${money(TEST_AD_REWARD_CASH)}`}
          disabled={busy}
          onPress={() => { void collectAdFree(); }}
        />
      )}
      {mode === 'watch_ad' && (ADS_SUPPORTED ? (
        <Btn
          testID="watch-sponsor-message"
          label={busy ? 'Preparing…' : 'Watch sponsor message'}
          sub={`+${money(TEST_AD_REWARD_CASH)}`}
          disabled={busy}
          reason="A sponsor message is loading"
          onPress={() => { void watch(); }}
        />
      ) : (
        <Muted>Sponsor messages need the native iOS app; they are not available in Expo Go.</Muted>
      ))}
      {!LIVE_ADS && ADS_SUPPORTED && !adFree && <Muted>Test ads only. No live ads are enabled in this build.</Muted>}
      {privacyRequired && (
        <Btn
          small
          kind="ghost"
          testID="ad-privacy-choices"
          label="Ad privacy choices"
          onPress={() => { void showPrivacyOptions().catch(() => {}); }}
        />
      )}
      {note && <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{note}</Text>}
    </View>
  );
}
