// WP15: the two Club flags as React state (kill-switch changes re-render; WP04 contract).
import { useSyncExternalStore } from 'react';
import { isFeatureEnabled, subscribeFeatureFlags } from '@/game/contracts';
import { stageRules } from './stadiumStage';

const read = () => {
  const card = isFeatureEnabled('club.stadiumCard');
  // club.stadiumStages requires club.stadiumCard and the TUNING table (WP04 resolves both).
  const stages = card && isFeatureEnabled('club.stadiumStages') && stageRules() !== null;
  return card ? (stages ? 'card+stages' : 'card') : 'off';
};

export function useClubFlags(): { card: boolean; stages: boolean } {
  const v = useSyncExternalStore(subscribeFeatureFlags, read, read);
  return { card: v !== 'off', stages: v === 'card+stages' };
}

/** Non-React read (route guards). */
export const clubCardEnabled = () => isFeatureEnabled('club.stadiumCard');
