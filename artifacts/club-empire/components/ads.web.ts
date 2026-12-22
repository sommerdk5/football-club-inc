// Native AdMob code must never enter the web dependency graph.
import { type AdUnits } from '@/components/adPolicy';

export const ADS_SUPPORTED = false;
export const AD_REQUEST_OPTIONS = { requestNonPersonalizedAdsOnly: true } as const;
const consentState = { status: 'blocked' as const, canRequestAds: false };

export function loadAdsModule(): Promise<never> {
  return Promise.reject(new Error('AdMob is not available on web.'));
}
export async function prepareAds() { return false; }
export async function privacyOptionsRequired() { return false; }
export async function showPrivacyOptions() {}
export async function getLiveAdsEnabled() { return false; }
export async function getAdConfiguration(): Promise<{ live: boolean; units: AdUnits } | null> { return null; }
export function getAdsConsentState() { return consentState; }
export function subscribeAdsConsent(_listener: () => void) { return () => {}; }
