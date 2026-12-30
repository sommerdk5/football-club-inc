import { recordAdDiagnostic } from '@/components/adDiagnostics';
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Text, View } from 'react-native';
import {
  useClaimAdFreeSponsorReward,
  useGetSponsorRewardStatus,
} from '@workspace/api-client-react';
import { TEST_AD_CREDIT_ID } from '@workspace/api-zod';
import { SPONSOR_INCOME_MINUTES, sponsorRewardCash } from '@/game/sponsorReward';
import { fmtDuration, money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { Btn, F, Muted } from '@/components/ui';
import { getShopSession, shopRequest, shopSessionManager, syncVerifiedCredits } from '@/components/shopApi';
import { isProductionBuild, showTestAdsNotice, SPONSOR_MESSAGE_COOLDOWN_MS, sponsorMessageMode } from '@/components/adPolicy';
import { getAdState, setAdState, subscribeAdState } from '@/components/adState';
import {
  AD_REQUEST_OPTIONS,
  ADS_SUPPORTED,
  getAdConfiguration,
  getAdsConsentState,
  getLiveAdsEnabled,
  loadAdsModule,
  prepareAds,
  privacyOptionsRequired,
  subscribeAdsConsent,
  showPrivacyOptions,
} from '@/components/ads';

type RewardedAdInstance = import('react-native-google-mobile-ads').RewardedAd;


// Build-time values (inlined by babel-preset-expo): a production build never shows test-ad wording.
const PRODUCTION_BUILD = isProductionBuild(process.env.EXPO_PUBLIC_ADMOB_LIVE_ADS, process.env.EXPO_PUBLIC_DOMAIN);

/**
 * Optional sponsor message: watch a rewarded ad for a small cash bonus once every
 * 24 hours. Ad-free owners collect the same bonus on the same cooldown without an ad.
 * `adFree` is the store-verified status; when omitted, the last verified status is used.
 */
export function SponsorMessage({ adFree: adFreeProp }: { adFree?: boolean }) {
  const c = useColors();
  const { claimSponsorMessage, applyVerifiedShopCredit, sponsorMessageClaimedAt, game } = useGame();
  // 2.0.2 (sponsor.incomeReward): 10 min of income instead of $20. OFF: the flat $20, as before.
  const incomeReward = useFeatureFlag('sponsor.incomeReward');
  const rewardCash = sponsorRewardCash(game, incomeReward);
  const rewardText = incomeReward ? `${money(rewardCash)} (${SPONSOR_INCOME_MINUTES} min of income)` : money(rewardCash);
  const sponsorStatusQuery = useGetSponsorRewardStatus({ query: { retry: false } });
  const adFreeClaimMutation = useClaimAdFreeSponsorReward({ mutation: { retry: false } });
  const rememberedAdFree = useSyncExternalStore(subscribeAdState, () => getAdState().adFree);
  const adFree = adFreeProp ?? rememberedAdFree;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [privacyRequired, setPrivacyRequired] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [consentState, setConsentState] = useState(getAdsConsentState);
  const [liveAds, setLiveAds] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const cleanupRef = useRef<(() => void) | null>(null);
  const serverStatus = sponsorStatusQuery.data;
  const serverStatusError = sponsorStatusQuery.isError
    ? 'Sponsor bonus status is temporarily unavailable. Try again.'
    : null;
  const serverStatusLoading = sponsorStatusQuery.isLoading || sponsorStatusQuery.isFetching;

  useEffect(() => {
    if (adFreeProp !== undefined) setAdState({ adFree: adFreeProp });
  }, [adFreeProp]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAdsConsent(() => setConsentState(getAdsConsentState()));
    if (!ADS_SUPPORTED) return unsubscribe;
    void getLiveAdsEnabled().then(setLiveAds);
    void refreshPrivacy();
    return () => {
      unsubscribe();
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const serverLastClaimedAt = serverStatus?.lastClaimedAt
    ? Date.parse(serverStatus.lastClaimedAt)
    : 0;
  const lastClaimedAt = Math.max(
    sponsorMessageClaimedAt,
    Number.isFinite(serverLastClaimedAt) ? serverLastClaimedAt : 0,
  );
  const mode = sponsorMessageMode(adFree, lastClaimedAt, now);
  const remaining = SPONSOR_MESSAGE_COOLDOWN_MS - (now - lastClaimedAt);

  async function refreshPrivacy() {
    try {
      await prepareAds();
      setPrivacyRequired(await privacyOptionsRequired());
      setPrivacyError(null);
    } catch {
      setPrivacyError('Ad privacy settings could not be checked. Ads are paused. Try again.');
      try {
        setPrivacyRequired(await privacyOptionsRequired());
      } catch {
        setPrivacyRequired(false);
      }
    }
  }

  const retryPrivacy = async () => {
    setPrivacyError(null);
    await refreshPrivacy();
  };

  const openPrivacyOptions = async () => {
    setPrivacyError(null);
    try {
      await showPrivacyOptions();
      setPrivacyRequired(await privacyOptionsRequired());
    } catch {
      setPrivacyError('Ad privacy choices could not be opened. Ads are paused. Try again.');
    }
  };

  const refreshServerStatus = async () => {
    await sponsorStatusQuery.refetch();
  };

  const collectAdFree = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const session = await getShopSession();
      await adFreeClaimMutation.mutateAsync();
      const applied = await syncVerifiedCredits(
        session,
        applyVerifiedShopCredit,
        (productId) => productId === TEST_AD_CREDIT_ID,
      );
      setNote(applied.includes(TEST_AD_CREDIT_ID)
        ? `Sponsor bonus added: ${money(rewardCash)}.`
        : 'The verified bonus will be added when the shop next syncs.');
      await refreshServerStatus();
    } catch (cause) {
      setNote(cause instanceof Error
        ? cause.message
        : 'The ad-free sponsor bonus could not be verified. No reward was added.');
    } finally {
      setBusy(false);
    }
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
      const configuration = await getAdConfiguration();
      if (!configuration) {
        setNote('The App Store installation could not be verified yet. Try again in a minute.');
        finish();
        return;
      }
      const { live, units: adUnits } = configuration;
      // The server issues a one-time nonce and enforces the same 24-hour cooldown.
      // A session the server no longer recognises (401) is retired and replaced once.
      const { value: nonce } = await (await shopSessionManager()).withSession((session) =>
        shopRequest<{ appUserId: string; nonce: string }>('/ads/nonce', session, { method: 'POST' }));
      const ads = await loadAdsModule();
      const ad: RewardedAdInstance = ads.RewardedAd.createForAdRequest(adUnits.rewarded, {
        ...AD_REQUEST_OPTIONS,
        serverSideVerificationOptions: { userId: nonce.appUserId, customData: nonce.nonce },
      });
      let earned = false;
      const removers = [
        ad.addAdEventListener(ads.AdEventType.OPENED, () => {
          recordAdDiagnostic('Rewarded opened (not a reported impression).');
        }),
        ad.addAdEventListener(ads.RewardedAdEventType.LOADED, () => {
          recordAdDiagnostic('Rewarded ad loaded.');
          setAdState({ rewardedShowing: true });
          ad.show().catch((error) => {
            recordAdDiagnostic('Rewarded ad show failed:', error?.code ?? 'unknown');
            setNote('The sponsor message could not be opened. No reward was added.');
            finish();
          });
        }),
        ad.addAdEventListener(ads.RewardedAdEventType.EARNED_REWARD, () => { earned = true; }),
        ad.addAdEventListener(ads.AdEventType.ERROR, (error) => {
          recordAdDiagnostic('Rewarded ad load failed:', error?.code ?? 'unknown');
          setNote('No sponsor message is available right now. No reward was added.');
          finish();
        }),
        ad.addAdEventListener(ads.AdEventType.IMPRESSION, () => {
          recordAdDiagnostic('Rewarded ad impression callback received from SDK.');
        }),
        ad.addAdEventListener(ads.AdEventType.PAID, () => {
          recordAdDiagnostic('Rewarded ad paid callback.');
        }),
        ad.addAdEventListener(ads.AdEventType.CLOSED, () => {
          recordAdDiagnostic('Rewarded ad closed.');
          setAdState({ rewardedShowing: false });
          if (!earned) {
            setNote('The sponsor message was closed early, so no reward was added.');
            finish();
            return;
          }
          if (live) {
            setNote('Verifying the reward with the server…');
            awaitVerifiedReward()
              .then(async (ok) => {
                setNote(ok
                  ? `Verified sponsor reward added: ${money(rewardCash)}.`
                  : 'The reward is still being verified. It will be added when the shop syncs.');
                await refreshServerStatus();
              })
              .catch(() => setNote('The reward is still being verified. It will be added when the shop syncs.'))
              .finally(finish);
          } else {
            claimSponsorMessage('test_sdk_earned')
              .then((ok) => setNote(ok ? `Test sponsor reward added: ${money(rewardCash)}.` : 'The reward could not be saved.'))
              .finally(finish);
          }
        }),
      ];
      cleanupRef.current = () => removers.forEach((remove) => remove());
      recordAdDiagnostic(`Rewarded request: ${configuration.live ? 'live' : 'demo'}, unit ${adUnits.rewarded.split('/').pop()}.`);
      ad.load();
    } catch (cause) {
      setNote(cause instanceof Error ? cause.message : 'The sponsor message is unavailable. No reward was added.');
      void refreshServerStatus();
      finish();
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <Muted>
        {adFree
          ? `Ad removal is active: collect the sponsor bonus of ${rewardText} once every 24 hours without watching an ad.`
          : `Optional: watch a short sponsor message for ${rewardText} once every 24 hours. It never blocks progress.`}
      </Muted>
      {mode === 'cooling_down' && (
        <Muted>Next sponsor bonus in {fmtDuration(Math.max(0, remaining / 1000))}.</Muted>
      )}
      {serverStatusLoading && <Muted>Checking sponsor bonus availability…</Muted>}
      {serverStatusError && (
        <>
          <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{serverStatusError}</Text>
          <Btn small kind="ghost" label="Retry bonus status" onPress={() => { void refreshServerStatus(); }} />
        </>
      )}
      {adFree && serverStatus && !serverStatus.adFreeEntitled && (
        <Muted>Ad removal is active, but this shop identity has not received a matching verified purchase event yet. Restore the purchase and retry the check.</Muted>
      )}
      {mode === 'collect_ad_free' && (
        <Btn
          testID="collect-sponsor-message"
          label={busy ? 'Collecting…' : serverStatusLoading ? 'Checking purchase…' : serverStatus?.adFreeEntitled ? 'Collect sponsor bonus' : 'Check ad-free purchase'}
          sub={`+${money(rewardCash)}`}
          disabled={busy || serverStatusLoading}
          onPress={() => {
            if (serverStatus?.adFreeEntitled) void collectAdFree();
            else void refreshServerStatus();
          }}
        />
      )}
      {mode === 'watch_ad' && (ADS_SUPPORTED ? (
        <Btn
          testID="watch-sponsor-message"
          label={busy ? 'Preparing…' : 'Watch sponsor message'}
          sub={`+${money(rewardCash)}`}
          disabled={busy}
          reason="A sponsor message is loading"
          onPress={() => { void watch(); }}
        />
      ) : (
        <Muted>Sponsor messages need the native iOS app; they are not available in Expo Go.</Muted>
      ))}
      {showTestAdsNotice({ productionBuild: PRODUCTION_BUILD, adsSupported: ADS_SUPPORTED, liveAds, adFree: !!adFree }) && <Muted>Test ads only. No live ads are enabled in this build.</Muted>}
      {privacyRequired && (
        <Btn
          small
          kind="ghost"
          testID="ad-privacy-choices"
          label="Ad privacy choices"
          onPress={() => { void openPrivacyOptions(); }}
        />
      )}
      {ADS_SUPPORTED && consentState.status !== 'ready' && !privacyRequired && (
        <Btn
          small
          kind="ghost"
          testID="retry-ad-consent"
          label={consentState.status === 'checking' ? 'Checking ad privacy…' : 'Retry ad privacy setup'}
          disabled={consentState.status === 'checking'}
          onPress={() => { void retryPrivacy(); }}
        />
      )}
      {privacyError && <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{privacyError}</Text>}
      {note && <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{note}</Text>}
    </View>
  );
}
