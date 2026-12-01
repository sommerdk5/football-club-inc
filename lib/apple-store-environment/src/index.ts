import { requireNativeModule } from 'expo-modules-core';

type AppleStoreEnvironmentNativeModule = {
  getEnvironment(): Promise<string>;
  isSandbox(): Promise<boolean>;
};

export type AppleStoreEnvironment = 'sandbox' | 'production' | 'unknown';

/**
 * TestFlight is a StoreKit sandbox receipt; App Store installs are production.
 * Unknown, unsupported or unavailable native environments fail closed.
 */
export async function getAppleStoreEnvironment(): Promise<AppleStoreEnvironment> {
  try {
    const nativeModule =
      requireNativeModule<AppleStoreEnvironmentNativeModule>('AppleStoreEnvironment');
    const environment = await nativeModule.getEnvironment();
    if (environment === 'sandbox' || environment === 'production') return environment;
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

export async function isAppleSandboxRuntime(): Promise<boolean> {
  return (await getAppleStoreEnvironment()) === 'sandbox';
}
