import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useGame } from '@/context/GameContext';
import { countNewSeniorMatches, interstitialDecision, INTERSTITIAL_EVERY_SENIOR_MATCHES } from '@/components/adPolicy';
import {
  getAdState,
  loadMatchesSinceInterstitial,
  loadRememberedAdFree,
  rememberAdFree,
  saveMatchesSinceInterstitial,
} from '@/components/adState';
import { getExistingShopSession, shopRequest } from '@/components/shopApi';
import {
  AD_REQUEST_OPTIONS,
  ADS_SUPPORTED,
  getAdUnits,
  getAdsConsentState,
  loadAdsModule,
  prepareAds,
  subscribeAdsConsent,
} from '@/components/ads';

type InterstitialInstance = import('react-native-google-mobile-ads').InterstitialAd;

/**
 * Shows an interstitial after every second senior match, only once the match
 * result has closed and the player is idle, never during a purchase or rewarded ad.
 * Renders nothing.
 */
export function InterstitialPacer() {
  const { game, banner } = useGame();
  const lastSeenEvent = useRef<number | null>(null);
  const matches = useRef(0);
  const loaded = useRef(false);
  const retryAfter = useRef(0);
  const canRequest = useRef(false);
  const ad = useRef<{ instance: InterstitialInstance; ready: boolean; showing: boolean; cleanup: () => void } | null>(null);
  const bannerVisible = useRef(false);
  bannerVisible.current = !!banner;

  // Restore pacing, ad-free status and consent once.
  useEffect(() => {
    if (!ADS_SUPPORTED) return;
    const unsubscribeConsent = subscribeAdsConsent(() => {
      canRequest.current = getAdsConsentState().canRequestAds;
      if (!canRequest.current && ad.current && !ad.current.showing) {
        ad.current.cleanup();
        ad.current = null;
      }
    });
    void (async () => {
      await loadRememberedAdFree();
      // A refunded Remove Ads purchase revokes the remembered ad-free status
      // before the shop is next opened. Only an explicit server-verified refund
      // revokes; any error keeps the remembered status.
      if (getAdState().adFree) {
        try {
          const session = await getExistingShopSession();
          if (session) {
            const result = await shopRequest<{ adFreeRevoked?: boolean }>('/reversals', session);
            if (result?.adFreeRevoked === true) await rememberAdFree(false);
          }
        } catch {
          // Offline or no shop service: keep the remembered status.
        }
      }
      matches.current = await loadMatchesSinceInterstitial();
      loaded.current = true;
      try {
        canRequest.current = await prepareAds();
      } catch {
        canRequest.current = false;
      }
    })();
    return () => {
      unsubscribeConsent();
      ad.current?.cleanup();
      ad.current = null;
    };
  }, []);

  // Count new senior match reports. Matches settled while the app was closed do not count.
  const eventId = game?.eventId ?? -1;
  useEffect(() => {
    if (!ADS_SUPPORTED || !game) return;
    const last = lastSeenEvent.current;
    lastSeenEvent.current = game.eventId;
    if (last === null || game.eventId < last) return;
    const fresh = countNewSeniorMatches(game.events, last);
    if (!fresh || !loaded.current) return;
    if (getAdState().adFree) {
      matches.current = 0;
    } else {
      matches.current = Math.min(99, matches.current + fresh);
    }
    void saveMatchesSinceInterstitial(matches.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  // Preload after the first match, show at the next natural pause once due.
  useEffect(() => {
    if (!ADS_SUPPORTED) return;
    const id = setInterval(() => {
      const state = getAdState();
      const current = ad.current;
      if (current?.showing) return;
      if (state.adFree) {
        if (current) { current.cleanup(); ad.current = null; }
        return;
      }
      if (!canRequest.current) return;
      if (!current && matches.current >= INTERSTITIAL_EVERY_SENIOR_MATCHES - 1 && Date.now() >= retryAfter.current) {
        void preload();
        return;
      }
      const decision = interstitialDecision({
        matchesSinceLast: matches.current,
        adFree: state.adFree,
        canRequestAds: canRequest.current,
        appActive: AppState.currentState === 'active',
        matchBannerVisible: bannerVisible.current,
        purchaseInProgress: state.purchaseInProgress,
        rewardedShowing: state.rewardedShowing,
        msSinceInteraction: Date.now() - state.lastInteractionAt,
      });
      if (decision === 'show' && current?.ready) {
        current.showing = true;
        current.instance.show().catch(() => {
          current.cleanup();
          ad.current = null;
        });
      }
    }, 1_000);
    return () => clearInterval(id);
  }, []);

  async function preload() {
    if (ad.current) return;
    try {
      const ads = await loadAdsModule();
      if (ad.current) return;
      const units = await getAdUnits();
      if (!canRequest.current) return;
      const instance = ads.InterstitialAd.createForAdRequest(units.interstitial, AD_REQUEST_OPTIONS);
      const removers: (() => void)[] = [];
      const entry = {
        instance,
        ready: false,
        showing: false,
        cleanup: () => { removers.forEach((remove) => remove()); removers.length = 0; },
      };
      ad.current = entry;
      removers.push(
        instance.addAdEventListener(ads.AdEventType.LOADED, () => { entry.ready = true; }),
        instance.addAdEventListener(ads.AdEventType.ERROR, () => {
          // Keep the match count; retry after a pause instead of every tick.
          retryAfter.current = Date.now() + 60_000;
          entry.cleanup();
          if (ad.current === entry) ad.current = null;
        }),
        instance.addAdEventListener(ads.AdEventType.CLOSED, () => {
          matches.current = 0;
          void saveMatchesSinceInterstitial(0);
          entry.cleanup();
          if (ad.current === entry) ad.current = null;
        }),
      );
      instance.load();
    } catch {
      ad.current = null;
      retryAfter.current = Date.now() + 60_000;
    }
  }

  return null;
}
