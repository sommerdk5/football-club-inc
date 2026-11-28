// Native AdMob code must never enter the web dependency graph.
import { adUnitsFor } from '@/components/adPolicy';

export const LIVE_ADS = false;
export const AD_UNITS = adUnitsFor(false);
export const ADS_SUPPORTED = false;
export const AD_REQUEST_OPTIONS = { requestNonPersonalizedAdsOnly: true } as const;

export function loadAdsModule(): Promise<never> {
  return Promise.reject(new Error('AdMob is not available on web.'));
}
export async function prepareAds() { return false; }
export async function privacyOptionsRequired() { return false; }
export async function showPrivacyOptions() {}
