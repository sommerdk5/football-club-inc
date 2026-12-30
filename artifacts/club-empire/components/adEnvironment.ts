import type { StoreKitEnvironment } from './adPolicy';

const RETRY_DELAY_MS = 60_000;

/** Cache only verified results. Coalesce concurrent checks and back off on temporary failures. */
export function createAdsEnvironmentLookup(
  read: () => Promise<StoreKitEnvironment>,
  onUnknown: () => void,
  now = () => Date.now(),
) {
  let confirmed: 'production' | 'sandbox' | undefined;
  let retryAfter = 0;
  let pending: Promise<StoreKitEnvironment> | undefined;
  return (): Promise<StoreKitEnvironment> => {
    if (confirmed) return Promise.resolve(confirmed);
    if (pending) return pending;
    if (now() < retryAfter) return Promise.resolve('unknown');
    pending = Promise.resolve()
      .then(read)
      .catch(() => 'unknown' as const)
      .then((result) => {
        if (result === 'production' || result === 'sandbox') {
          confirmed = result;
        } else {
          retryAfter = now() + RETRY_DELAY_MS;
          onUnknown();
        }
        return result;
      })
      .finally(() => { pending = undefined; });
    return pending;
  };
}
