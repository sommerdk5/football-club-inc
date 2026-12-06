// React read path for WP04 feature flags. Re-renders when the kill-switch changes the effective
// state (game/contracts/featureFlags.ts). Flags are OFF unless the build lists them.
import { useSyncExternalStore } from 'react';
import { isFeatureEnabled, subscribeFeatureFlags } from '@/game/contracts/featureFlags';
import type { FlagName } from '@/game/contracts/flagRegistry';

export function useFeatureFlag(name: FlagName): boolean {
  const read = () => isFeatureEnabled(name);
  return useSyncExternalStore(subscribeFeatureFlags, read, read);
}
