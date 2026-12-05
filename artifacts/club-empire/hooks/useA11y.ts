// React side of components/a11yShell.ts (WP18). Both read WP04 flags (kill-switch aware).
import { useReducedMotion } from 'react-native-reanimated';
import { hudFontScale, reduceMotion } from '@/components/a11yShell';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';

/** maxFontSizeMultiplier for HUD text (A-DS-41); undefined with a11y.dynamicType OFF. */
export const useHudFontScale = (): number | undefined => hudFontScale(useFeatureFlag('a11y.dynamicType'));

/** True only when a11y.reduceMotion is ON and the user has Reduce Motion enabled (A-DS-40). */
export function useReduceMotion(): boolean {
  const flag = useFeatureFlag('a11y.reduceMotion');
  const os = useReducedMotion();
  return reduceMotion(flag, os);
}
