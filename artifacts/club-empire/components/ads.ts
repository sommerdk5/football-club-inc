import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { adUnitsFor, liveAdsApproved } from '@/components/adPolicy';

type AdsModule = typeof import('react-native-google-mobile-ads');

export const LIVE_ADS = liveAdsApproved(__DEV__, process.env.EXPO_PUBLIC_ADMOB_LIVE_ADS);
export const AD_UNITS = adUnitsFor(LIVE_ADS);

/** Native AdMob exists only in an iOS development/TestFlight/App Store build, not Expo Go. */
export const ADS_SUPPORTED = Platform.OS === 'ios' && Constants.appOwnership !== 'expo';

/** Non-personalised only: no IDFA/ATT tracking, so the ATT prompt is never shown. */
export const AD_REQUEST_OPTIONS = { requestNonPersonalizedAdsOnly: true } as const;

let modulePromise: Promise<AdsModule> | null = null;
let preparePromise: Promise<boolean> | null = null;

export function loadAdsModule(): Promise<AdsModule> {
  if (!ADS_SUPPORTED) return Promise.reject(new Error('AdMob is not available in this runtime.'));
  modulePromise ??= import('react-native-google-mobile-ads');
  return modulePromise;
}

/**
 * Runs Google UMP consent once, then initialises the SDK only if consent allows
 * ad requests. Resolves to `canRequestAds`.
 */
export function prepareAds(): Promise<boolean> {
  if (!ADS_SUPPORTED) return Promise.resolve(false);
  preparePromise ??= (async () => {
    const ads = await loadAdsModule();
    const consent = await ads.AdsConsent.gatherConsent();
    if (!consent.canRequestAds) return false;
    await ads.default().setRequestConfiguration({
      // Age-appropriate content for a general-audience sports game.
      maxAdContentRating: ads.MaxAdContentRating.PG,
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    });
    await ads.default().initialize();
    return true;
  })().catch((cause) => {
    preparePromise = null;
    throw cause;
  });
  return preparePromise;
}

export async function privacyOptionsRequired(): Promise<boolean> {
  if (!ADS_SUPPORTED) return false;
  const ads = await loadAdsModule();
  const info = await ads.AdsConsent.getConsentInfo();
  return info.privacyOptionsRequirementStatus === ads.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
}

export async function showPrivacyOptions(): Promise<void> {
  const ads = await loadAdsModule();
  await ads.AdsConsent.showPrivacyOptionsForm();
}
