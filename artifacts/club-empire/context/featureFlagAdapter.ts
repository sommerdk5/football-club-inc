// Flag adapter for the WP02 GameContext integration. WP04 (game/contracts) is not on this base,
// so this has the SAME name and signature as WP04's isFeatureEnabled and returns its compiled
// default (OFF for every flag). SWAP when batch 1 is combined: replace the body with
//   export { isFeatureEnabled } from '@/game/contracts';
// (one line; callers stay unchanged).

export type AdapterFlagName = 'save.partASections';

export function isFeatureEnabled(_name: AdapterFlagName | string): boolean {
  return false;
}
