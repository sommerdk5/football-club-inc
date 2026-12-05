// WP14a: the `history.hub` flag (WP04 register) as React state; a kill-switch re-renders.
import { useSyncExternalStore } from 'react';
import { isFeatureEnabled, subscribeFeatureFlags } from '@/game/contracts';

const read = () => isFeatureEnabled('history.hub');

export const useHistoryFlag = (): boolean => useSyncExternalStore(subscribeFeatureFlags, read, read);

/** Non-React read (route guards, entry hooks). */
export const historyHubEnabled = read;
