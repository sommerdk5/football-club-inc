import { recordAdDiagnostic } from '@/components/adDiagnostics';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getAppleStoreEnvironment } from '@workspace/apple-store-environment';
import { adUnitsFor, liveAdsApproved, type AdUnits } from '@/components/adPolicy';
import { createAdsEnvironmentLookup } from '@/components/adEnvironment';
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
const readAdsEnvironment = createAdsEnvironmentLookup(getAppleStoreEnvironment, () => {
  recordAdDiagnostic('Unable to verify the App Store environment; ad requests are paused.');
});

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
      maxAdContentRating: ads.MaxAdContentRating.G,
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
      recordAdDiagnostic('UMP did not allow an ad request.');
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
    recordAdDiagnostic('Consent or SDK preparation failed.');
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

let lastLoggedResolvedEnvironment: 'sandbox' | 'production' | undefined;
let loggedUnapprovedMode = false;

export type AdConfiguration = { live: boolean; units: AdUnits };

/** Use one snapshot for the unit ID and the reward policy. Never request production-build ads on unknown. */
export async function getAdConfiguration(): Promise<AdConfiguration | null> {
  const flag = process.env.EXPO_PUBLIC_ADMOB_LIVE_ADS;
  if (!ADS_SUPPORTED) return null;
  if (__DEV__ || flag !== 'true') {
    if (!loggedUnapprovedMode) {
      loggedUnapprovedMode = true;
      recordAdDiagnostic(__DEV__ ? 'Development build: demo units only.' : 'Live flag off: demo units only.');
    }
    return { live: false, units: adUnitsFor(false) };
  }
  const environment = await readAdsEnvironment();
  if (environment === 'unknown') return null;
  if (lastLoggedResolvedEnvironment !== environment) {
    lastLoggedResolvedEnvironment = environment;
    recordAdDiagnostic('Verified StoreKit environment: ' + environment);
  }
  const live = liveAdsApproved(__DEV__, flag, environment);
  return { live, units: adUnitsFor(live) };
}

export async function getLiveAdsEnabled(): Promise<boolean> {
  return (await getAdConfiguration())?.live === true;
}
