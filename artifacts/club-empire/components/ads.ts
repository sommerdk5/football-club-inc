import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getAppleStoreEnvironment } from '@workspace/apple-store-environment';
import { adUnitsFor, liveAdsApproved, type AdUnits } from '@/components/adPolicy';
import { createConsentPreparer } from '@/components/adConsent';

type AdsModule = typeof import('react-native-google-mobile-ads');

/** Native AdMob exists only in an iOS development/TestFlight/App Store build, not Expo Go. */
export const ADS_SUPPORTED = Platform.OS === 'ios' && Constants.appOwnership !== 'expo';

/** Non-personalised only: no IDFA/ATT tracking, so the ATT prompt is never shown. */
export const AD_REQUEST_OPTIONS = { requestNonPersonalizedAdsOnly: true } as const;

let modulePromise: Promise<AdsModule> | null = null;
type ConsentState = {
  status: 'unknown' | 'checking' | 'ready' | 'blocked' | 'error';
  canRequestAds: boolean;
};
let consentState: ConsentState = { status: 'unknown', canRequestAds: false };
const consentListeners = new Set<() => void>();
let initialization: Promise<void> | null = null;
let liveAdsPromise: Promise<boolean> | null = null;

function publishConsentState(next: ConsentState) {
  consentState = next;
  consentListeners.forEach((listener) => listener());
}

export function getAdsConsentState(): ConsentState {
  return consentState;
}

export function subscribeAdsConsent(listener: () => void) {
  consentListeners.add(listener);
  return () => consentListeners.delete(listener);
}

export function loadAdsModule(): Promise<AdsModule> {
  if (!ADS_SUPPORTED) return Promise.reject(new Error('AdMob is not available in this runtime.'));
  modulePromise ??= import('react-native-google-mobile-ads');
  return modulePromise;
}

async function initializeAds() {
  if (initialization) return initialization;
  initialization = (async () => {
    const ads = await loadAdsModule();
    await ads.default().setRequestConfiguration({
      maxAdContentRating: ads.MaxAdContentRating.PG,
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    });
    await ads.default().initialize();
  })().catch((error) => {
    initialization = null;
    throw error;
  });
  return initialization;
}

const consentPreparer = createConsentPreparer(
  async () => {
    publishConsentState({ status: 'checking', canRequestAds: false });
    const ads = await loadAdsModule();
    const consent = await ads.AdsConsent.gatherConsent();
    if (!consent.canRequestAds) {
      publishConsentState({ status: 'blocked', canRequestAds: false });
    }
    return consent;
  },
  async () => {
    await initializeAds();
    publishConsentState({ status: 'ready', canRequestAds: true });
  },
);

/**
 * Runs UMP before every new ad session. Refusals and errors do not stay cached,
 * allowing a later retry after the user updates privacy choices.
 */
export function prepareAds(): Promise<boolean> {
  if (!ADS_SUPPORTED) return Promise.resolve(false);
  return consentPreparer.prepare().catch((error) => {
    publishConsentState({ status: 'error', canRequestAds: false });
    throw error;
  });
}

export async function privacyOptionsRequired(): Promise<boolean> {
  if (!ADS_SUPPORTED) return false;
  const ads = await loadAdsModule();
  const info = await ads.AdsConsent.getConsentInfo();
  return info.privacyOptionsRequirementStatus === ads.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
}

export async function showPrivacyOptions(): Promise<void> {
  if (!ADS_SUPPORTED) return;
  consentPreparer.reset();
  publishConsentState({ status: 'checking', canRequestAds: false });
  try {
    const ads = await loadAdsModule();
    await ads.AdsConsent.showPrivacyOptionsForm();
    const info = await ads.AdsConsent.getConsentInfo();
    if (!info.canRequestAds) {
      publishConsentState({ status: 'blocked', canRequestAds: false });
      return;
    }
    await initializeAds();
    publishConsentState({ status: 'ready', canRequestAds: true });
  } catch (error) {
    publishConsentState({ status: 'error', canRequestAds: false });
    throw error;
  }
}

/** StoreKit identifies TestFlight receipts as sandbox; unknown always uses demo units. */
export function getLiveAdsEnabled(): Promise<boolean> {
  if (!ADS_SUPPORTED || __DEV__ || process.env.EXPO_PUBLIC_ADMOB_LIVE_ADS !== 'true') {
    return Promise.resolve(false);
  }
  liveAdsPromise ??= getAppleStoreEnvironment()
    .then((environment) => liveAdsApproved(
      __DEV__,
      process.env.EXPO_PUBLIC_ADMOB_LIVE_ADS,
      environment,
    ))
    .catch(() => false);
  return liveAdsPromise;
}

export async function getAdUnits(): Promise<AdUnits> {
  return adUnitsFor(await getLiveAdsEnabled());
}
