import { requireNativeModule } from 'expo-modules-core';

type AppleStoreEnvironmentNativeModule = {
  isSandbox(): Promise<boolean>;
};

/**
 * TestFlight is a StoreKit sandbox receipt; App Store installs are production.
 * Unknown, unsupported or unavailable native environments fail closed.
 */
export async function isAppleSandboxRuntime(): Promise<boolean> {
  try {
    const nativeModule =
      requireNativeModule<AppleStoreEnvironmentNativeModule>('AppleStoreEnvironment');
    return (await nativeModule.isSandbox()) === true;
  } catch {
    return false;
  }
}
