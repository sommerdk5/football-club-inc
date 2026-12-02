export type AdsConsentResult = { canRequestAds: boolean };

/**
 * Small injectable consent gate so a denied or failed UMP check never initializes
 * the ads SDK, and a later retry can run the check again.
 */
export function createConsentPreparer(
  gatherConsent: () => Promise<AdsConsentResult>,
  initializeAds: () => Promise<void>,
) {
  let prepared: Promise<boolean> | null = null;

  return {
    prepare(): Promise<boolean> {
      if (prepared) return prepared;
      prepared = (async () => {
        const consent = await gatherConsent();
        if (!consent.canRequestAds) {
          prepared = null;
          return false;
        }
        await initializeAds();
        return true;
      })().catch((error) => {
        prepared = null;
        throw error;
      });
      return prepared;
    },
    reset() {
      prepared = null;
    },
  };
}
