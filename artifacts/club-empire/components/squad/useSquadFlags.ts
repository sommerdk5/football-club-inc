// WP16-lite: the two squad flags as React state (kill-switch re-renders; WP04 contract).
// squad.multiSelectUndo requires squad.directActions and TUNING ui.undoWindowSeconds (WP04).
import { useSyncExternalStore } from 'react';
import { isFeatureEnabled, subscribeFeatureFlags } from '@/game/contracts';
import { undoWindowMs } from '@/game/squad/queue';

const read = () => {
  const direct = isFeatureEnabled('squad.directActions');
  const undo = direct && isFeatureEnabled('squad.multiSelectUndo') && undoWindowMs() !== null;
  return direct ? (undo ? 'direct+undo' : 'direct') : 'off';
};

export function useSquadFlags(): { direct: boolean; undo: boolean } {
  const v = useSyncExternalStore(subscribeFeatureFlags, read, read);
  return { direct: v !== 'off', undo: v === 'direct+undo' };
}
