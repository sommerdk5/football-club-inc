// F6 (history.trophyRoomV2): vector trophies drawn in code (react-native-svg), no external assets or
// licences. Cup = league title, shield with arrow = promotion, medal = badge ladder. Metals follow
// the division's prestige (gold Division 1, silver 2–5, bronze 6+). Static: no animation, so Reduce
// Motion has nothing to stop. The shapes are decorative; the tile around them carries the label.
import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { Metal } from '@/game/history/trophyRoom';

export type ArtMetal = Metal | 'locked';
/** fill / edge (≥ 3:1 against the light card) / ink (details) / shine. */
export const METALS: Record<ArtMetal, { fill: string; edge: string; ink: string; shine: string }> = {
  gold: { fill: '#F4C430', edge: '#9C7300', ink: '#5C4300', shine: '#FFE58A' },
  silver: { fill: '#D5DAE3', edge: '#6B7486', ink: '#3A4356', shine: '#F6F7FA' },
  bronze: { fill: '#D89A62', edge: '#8A5226', ink: '#4F2C10', shine: '#F2CCA6' },
  locked: { fill: '#E3E3CF', edge: '#8A8E7E', ink: '#6E7262', shine: '#F2F2E6' },
};

const STAR = 'M24 10.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z';

/** League title cup. `star` marks a Division 1 title. */
export function CupArt({ size = 48, metal, star = false }: { size?: number; metal: ArtMetal; star?: boolean }) {
  const m = METALS[metal];
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M14 12 H8.5 C8.5 19.5 11 23 16 24" fill="none" stroke={m.edge} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M34 12 H39.5 C39.5 19.5 37 23 32 24" fill="none" stroke={m.edge} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M13 6 H35 V17 C35 25.5 30.5 30 24 30 C17.5 30 13 25.5 13 17 Z" fill={m.fill} stroke={m.edge} strokeWidth={1.6} />
      <Path d="M17.5 9.5 V17.5 C17.5 20.5 18.6 23 20.5 24.6" fill="none" stroke={m.shine} strokeWidth={2.2} strokeLinecap="round" />
      {star && <Path d={STAR} fill={m.ink} />}
      <Rect x={21.5} y={30} width={5} height={5.5} fill={m.fill} stroke={m.edge} strokeWidth={1.2} />
      <Rect x={15} y={35} width={18} height={4.5} rx={1.4} fill={m.fill} stroke={m.edge} strokeWidth={1.2} />
      <Rect x={12} y={39.5} width={24} height={5} rx={1.4} fill="#14213D" />
    </Svg>
  );
}

/** Promotion shield with an up arrow. */
export function PromotionArt({ size = 48, metal }: { size?: number; metal: ArtMetal }) {
  const m = METALS[metal];
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M24 4 L39 9.5 V22 C39 32 32.5 39.5 24 44 C15.5 39.5 9 32 9 22 V9.5 Z" fill={m.fill} stroke={m.edge} strokeWidth={1.8} />
      <Path d="M13 12 V22 C13 28 15.5 33 19 36" fill="none" stroke={m.shine} strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M24 13 L32 22.5 H27.5 V33 H20.5 V22.5 H16 Z" fill={m.ink} />
    </Svg>
  );
}

/** Badge medal: ribbon, disc and a star; `locked` before the first tier. */
export function MedalArt({ size = 44, metal }: { size?: number; metal: ArtMetal }) {
  const m = METALS[metal];
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <G>
        <Path d="M14 3 H22 L27 17 H19 Z" fill={metal === 'locked' ? '#B3B7A8' : '#1B7A43'} />
        <Path d="M34 3 H26 L21 17 H29 Z" fill={metal === 'locked' ? '#CDD0C4' : '#14213D'} />
      </G>
      <Circle cx={24} cy={29} r={14} fill={m.fill} stroke={m.edge} strokeWidth={1.8} />
      <Circle cx={24} cy={29} r={10} fill="none" stroke={m.edge} strokeWidth={1} strokeDasharray="2 2" />
      <Path d={STAR} fill={m.ink} transform="translate(0 11.5)" />
    </Svg>
  );
}

/** Metal of a badge from its ABSOLUTE tier (bronze, silver, then gold from tier 3), so appending
 *  tiers to a ladder (badges.extended) never makes an earned medal look lower. */
export function badgeMetal(tier: number): ArtMetal {
  return tier <= 0 ? 'locked' : tier === 1 ? 'bronze' : tier === 2 ? 'silver' : 'gold';
}
