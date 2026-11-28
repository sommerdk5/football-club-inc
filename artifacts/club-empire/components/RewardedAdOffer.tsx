import React, { useEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { TEST_AD_REWARD_CASH } from '@workspace/api-zod';
import { money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Btn, F, Muted } from '@/components/ui';
import { shopRequest, type ShopSession } from '@/components/shopApi';

type RewardedAdInstance = import('react-native-google-mobile-ads').RewardedAd;

export function RewardedAdOffer({ session }: { session: ShopSession | null }) {
  const c = useColors();
  const { claimTestAdReward: claimReward, testAdAvailable } = useGame();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const adRef = useRef<RewardedAdInstance | null>(null);
  const listenersRef = useRef<(() => void)[]>([]);
  const canShowTestAd =
    __DEV__ &&
    Platform.OS === 'ios' &&
    Constants.appOwnership !== 'expo' &&
    !!session;

  useEffect(() => () => {
    listenersRef.current.forEach((remove) => remove());
    listenersRef.current = [];
    adRef.current = null;
  }, []);

  const watch = async () => {
    if (!canShowTestAd || !session || busy) return;
    if (!testAdAvailable) {
      setNote('One optional test-ad reward is available every 24 hours.');
      return;
    }

    setBusy(true);
    setNote('Preparing an optional test ad…');
    try {
      const ads = await import('react-native-google-mobile-ads');
      await ads.AdsConsent.gatherConsent();
      const consent = await ads.AdsConsent.getConsentInfo();
      if (!consent.canRequestAds) {
        setNote('No ad request was made because consent does not allow it.');
        setBusy(false);
        return;
      }

      const nonce = await shopRequest<{ appUserId: string; nonce: string }>(
        '/ads/nonce',
        session,
        { method: 'POST' },
      );
      await ads.default().initialize();
      const ad = ads.RewardedAd.createForAdRequest(ads.TestIds.REWARDED, {
        requestNonPersonalizedAdsOnly: true,
        serverSideVerificationOptions: {
          userId: nonce.appUserId,
          customData: nonce.nonce,
        },
      });
      adRef.current = ad;

      const removeListeners = () => {
        listenersRef.current.forEach((remove) => remove());
        listenersRef.current = [];
        adRef.current = null;
        setBusy(false);
      };
      let earned = false;

      listenersRef.current.push(
        ad.addAdEventListener(ads.RewardedAdEventType.LOADED, () => {
          setNote('The test ad is ready.');
          ad.show().catch(() => {
            setNote('The test ad could not be opened. No reward was added.');
            removeListeners();
          });
        }),
        ad.addAdEventListener(ads.RewardedAdEventType.EARNED_REWARD, async () => {
          earned = true;
          const credited = await claimReward();
          setNote(credited ? `Test reward added: ${money(TEST_AD_REWARD_CASH)}.` : 'The test reward could not be saved.');
        }),
        ad.addAdEventListener(ads.AdEventType.ERROR, () => {
          setNote('The test ad is unavailable right now. No reward was added.');
          removeListeners();
        }),
        ad.addAdEventListener(ads.AdEventType.CLOSED, () => {
          if (!earned) setNote('No reward was earned. You can try again later.');
          removeListeners();
        }),
      );
      ad.load();
    } catch {
      setNote('The optional test ad is unavailable. No reward was added.');
      setBusy(false);
    }
  };

  if (Platform.OS !== 'ios') {
    return <Muted>Rewarded ads are not enabled outside the iOS-first test.</Muted>;
  }

  if (!__DEV__) {
    return <Muted>Live ads are disabled. Only test ads are configured for development.</Muted>;
  }

  if (Constants.appOwnership === 'expo') {
    return <Muted>AdMob test ads need an iOS development build; they are not available in Expo Go.</Muted>;
  }

  return (
    <View style={{ gap: 8 }}>
      <Muted>
        Optional test ad only. It never blocks progression, and the test build allows one small reward every 24 hours.
      </Muted>
      {testAdAvailable ? (
        <Btn
          testID="watch-test-ad"
          kind="ghost"
          label={busy ? 'Preparing test ad…' : 'Watch optional test ad'}
          sub={`+${money(TEST_AD_REWARD_CASH)}`}
          disabled={busy || !session}
          reason={!session ? 'Create a shop session first' : 'A test ad is loading'}
          onPress={() => { void watch(); }}
        />
      ) : (
        <Muted>The optional test-ad reward has already been claimed in this 24-hour period.</Muted>
      )}
      {note && <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{note}</Text>}
    </View>
  );
}
