import { useColorScheme } from 'react-native';
import colors from '@/constants/colors';
import { SEMANTIC } from '@/constants/tokens';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';

/**
 * Returns the design tokens for the current color scheme.
 *
 * The returned object contains all color tokens for the active palette
 * plus scheme-independent values like `radius`.
 *
 * Falls back to the light palette when no dark key is defined in
 * constants/colors.ts (the scaffold ships light-only by default).
 * When a sibling web artifact's dark tokens are synced into a `dark`
 * key, this hook will automatically switch palettes based on the
 * device's appearance setting.
 */
export function useColors() {
  const scheme = useColorScheme();
  const palette =
    scheme === 'dark' && 'dark' in colors
      ? (colors as Record<string, typeof colors.light>).dark
      : colors.light;
  // WP06b (A-DS-21, ui.designTokensV2): +income text on light = turf #1B7A43 (CHANGED in tokens v1.1).
  // OFF: the RC palette object unchanged.
  const tokensV2 = useFeatureFlag('ui.designTokensV2');
  return tokensV2 ? { ...palette, positive: SEMANTIC.positive, radius: colors.radius } : { ...palette, radius: colors.radius };
}
