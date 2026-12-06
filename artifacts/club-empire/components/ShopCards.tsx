// F5 shop cards (flag shop.cardsV2; round 3, product review 2.0.0 issue 7). Layout only: every
// button, price string and handler comes from CashShop.tsx unchanged (the same Btn elements are
// placed here or in the RC rows), so the purchase, restore and quote paths are identical with the
// flag ON or OFF (game/shop-cards.check.ts). Store prices are shown exactly as the store gives them.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { F } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { TAP_MIN, TYPE } from '@/constants/tokens';
import { HUD_MAX_FONT_SCALE } from '@/components/a11yShell';
import { PACK_CARD, PACK_VISUALS, SHOP_ICON, packCardA11y, type ShopIconName } from '@/components/shopCardsModel';

const cap = HUD_MAX_FONT_SCALE;

export function ShopIcon({ name, size = 40, tone = 'turf' }: { name: ShopIconName; size?: number; tone?: 'turf' | 'gold' | 'navy' }) {
  const c = useColors();
  const bg = tone === 'gold' ? c.goldSoft : tone === 'navy' ? c.secondary : c.primarySoft;
  const fg = tone === 'navy' ? c.secondaryForeground : tone === 'gold' ? c.foreground : c.primary;
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name={name} size={Math.round(size * 0.5)} color={fg} />
    </View>
  );
}

/** Pack size as 1–5 filled bars: relative size only, never a value claim. */
function SizeBars({ tier }: { tier: number }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 3, alignItems: 'flex-end' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {[1, 2, 3, 4, 5].map(i => (
        <View key={i} style={{ width: 5, height: 4 + i * 2, borderRadius: 2, backgroundColor: i <= tier ? c.primary : c.border }} />
      ))}
    </View>
  );
}

export function BestValueBadge() {
  const c = useColors();
  return (
    <View testID="best-value-badge" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ alignSelf: 'flex-start', backgroundColor: c.accent, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text maxFontSizeMultiplier={cap} style={{ fontFamily: F.b, fontSize: TYPE.caption.size, lineHeight: TYPE.caption.line, letterSpacing: 0.6, color: c.accentForeground }}>BEST VALUE</Text>
    </View>
  );
}

/**
 * One cash pack. `contents` is CashShop's income line, `action` its unchanged Review button.
 * Two rows so the name keeps the full text width at 320 pt and 1.3× (review R1): the price and the
 * button sit on their own row below and wrap onto two lines if they do not fit side by side.
 * VoiceOver reads one label with name, best value, contents and price (R2); the badge and the price
 * text are not read separately.
 */
export function ShopPackCard({ packKey, name, price, contents, contentsA11y, bestValue, action }: {
  packKey: string; name: string; price: string | undefined; contents: string; contentsA11y?: string; bestValue: boolean; action: React.ReactNode;
}) {
  const c = useColors();
  const v = PACK_VISUALS[packKey] ?? { icon: SHOP_ICON.cash, tier: 1 };
  return (
    <View
      testID={`cash-pack-${packKey}`}
      style={{
        gap: PACK_CARD.rowGap, padding: PACK_CARD.padding, borderRadius: c.radius,
        backgroundColor: c.card, borderWidth: bestValue ? PACK_CARD.border : 1, borderColor: bestValue ? c.accent : c.border,
        margin: bestValue ? 0 : PACK_CARD.border - 1,
      }}
    >
      <View
        testID={`cash-pack-${packKey}-info`}
        accessible
        accessibilityLabel={packCardA11y(name, contentsA11y ?? contents, price, bestValue)}
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: PACK_CARD.gap }}
      >
        <View style={{ width: PACK_CARD.icon, alignItems: 'center', gap: 6 }}>
          <ShopIcon name={v.icon} tone={bestValue ? 'gold' : 'turf'} size={PACK_CARD.icon} />
          <SizeBars tier={v.tier} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          {bestValue && <BestValueBadge />}
          <Text maxFontSizeMultiplier={cap} style={{ fontFamily: F.s, fontSize: TYPE.body.size, lineHeight: TYPE.body.line, color: c.foreground }}>{name}</Text>
          <Text testID={`cash-pack-${packKey}-income`} maxFontSizeMultiplier={cap} style={{ fontFamily: F.r, fontSize: TYPE.footnote.size, lineHeight: TYPE.footnote.line, color: c.mutedForeground }}>{contents}</Text>
        </View>
      </View>
      <View testID={`cash-pack-${packKey}-buy-row`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 6 }}>
        <Text
          testID={`cash-pack-${packKey}-price`}
          importantForAccessibility="no"
          accessibilityElementsHidden
          maxFontSizeMultiplier={cap}
          style={{ flexShrink: 1, fontFamily: F.b, fontSize: TYPE.headline.size, lineHeight: TYPE.headline.line, color: c.foreground }}
        >
          {price ?? 'Price unavailable'}
        </Text>
        {action}
      </View>
    </View>
  );
}

/** Card heading with an icon (Remove ads, Sponsor message). */
export function ShopSectionHeader({ icon, kicker, title }: { icon: ShopIconName; kicker?: string; title: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <ShopIcon name={icon} tone="navy" size={36} />
      <View style={{ flex: 1 }}>
        {kicker && <Text maxFontSizeMultiplier={cap} style={{ fontFamily: F.s, fontSize: TYPE.caption.size, letterSpacing: 1.2, color: c.primary }}>{kicker.toUpperCase()}</Text>}
        <Text accessibilityRole="header" maxFontSizeMultiplier={cap} style={{ fontFamily: F.b, fontSize: TYPE.headline.size, lineHeight: TYPE.headline.line, color: c.foreground }}>{title}</Text>
      </View>
    </View>
  );
}

/** "Purchase info and terms": collapsed by default, one tap (44 pt) away; nothing is removed. */
export function ShopTermsSection({ children }: { children: React.ReactNode }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderTopWidth: 1, borderColor: c.border, paddingTop: 4, gap: 8 }}>
      <Pressable
        testID="shop-terms-toggle"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel="Purchase info and terms"
        onPress={() => setOpen(o => !o)}
        style={{ minHeight: TAP_MIN, flexDirection: 'row', alignItems: 'center', gap: 8 }}
      >
        <Feather name={SHOP_ICON.terms} size={16} color={c.mutedForeground} />
        <Text maxFontSizeMultiplier={cap} style={{ flex: 1, fontFamily: F.s, fontSize: TYPE.footnote.size, color: c.foreground }}>Purchase info and terms</Text>
        <Feather name={open ? 'chevron-up' : 'chevron-down'} size={18} color={c.mutedForeground} />
      </Pressable>
      {open && <View testID="shop-terms" style={{ gap: 8 }}>{children}</View>}
    </View>
  );
}
