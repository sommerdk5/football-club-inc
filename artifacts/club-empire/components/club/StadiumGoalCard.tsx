// Round 3 L1 (flag club.stadiumGoal): compact, collapsible stadium goal card for the Club screen.
// Flag OFF: renders nothing (the Club screen is unchanged). Numbers: stadiumGoal() (engine formulas).
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { money, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { Bar, Btn, F, tap } from '@/components/ui';
import { fs } from '@/components/typography';
import { STAND_NAMES } from '@/components/Stadium';
import { PAYBACK_REASON, formatPlayTime, soldOutLine, stadiumGoal } from './stadiumGoal';

const n = (v: number) => Math.round(v).toLocaleString('en-US');

export function StadiumGoalCard() {
  const on = useFeatureFlag('club.stadiumGoal');
  return on ? <StadiumGoalBody /> : null;
}

function StadiumGoalBody() {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const v = stadiumGoal(game);
  const target = v.next ? v.next.price : v.built ? 0 : v.stadiumPrice;
  // Cash changes every tick: select only the whole-percent saved so the card re-renders rarely.
  const saved = useGameSelector((g) => (target > 0 ? Math.floor(Math.max(0, Math.min(1, g.cash / target)) * 100) : 0));
  const goal = v.next
    ? `${STAND_NAMES[v.next.key]} level ${v.next.level}: +${n(v.next.seats)} seats for ${money(v.next.price)}`
    : `Build the stadium for ${money(v.stadiumPrice)}`;
  const payback = v.payback.kind === 'minutes' ? `pays back in ${formatPlayTime(v.payback.minutes)} of play` : PAYBACK_REASON[v.payback.reason];
  const headline = v.built ? `${n(v.attendance)} / ${n(v.capacity)} seats` : 'No stadium yet';
  const label = `Stadium goal. ${headline}. ${soldOutLine(v)}. Next: ${goal}. ${payback}. ${saved}% saved.`;

  return (
    <View testID="stadium-goal" style={{ backgroundColor: c.card, borderRadius: c.radius + 4, borderWidth: 1, borderColor: c.border, borderBottomWidth: 3, padding: 12, gap: 8 }}>
      <Pressable testID="stadium-goal-toggle" accessibilityRole="button" accessibilityLabel={label}
        accessibilityState={{ expanded: open }} accessibilityHint={open ? 'Hides the details' : 'Shows capacity, income and payback details'}
        onPress={() => { tap(); setOpen(!open); }}
        style={({ pressed }) => ({ minHeight: 44, gap: 6, opacity: pressed ? 0.8 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="football-outline" size={18} color={c.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.2, color: c.primary }}>STADIUM GOAL</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.b, fontSize: 15, color: c.foreground }}>{headline} · {soldOutLine(v)}</Text>
          </View>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={c.mutedForeground} />
        </View>
        <Text numberOfLines={2} style={{ fontFamily: F.m, fontSize: fs(12), color: c.foreground }}>
          Next: {goal} · {payback}
        </Text>
        {target > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}><Bar value={saved / 100} color={saved >= 100 ? c.positive : c.accent} height={6} /></View>
          <Text style={{ fontFamily: F.s, fontSize: fs(12), color: c.mutedForeground, fontVariant: ['tabular-nums'] }}>{saved >= 100 ? 'Affordable' : `${saved}% saved`}</Text>
        </View>}
      </Pressable>

      {open && (
        <View testID="stadium-goal-details" style={{ gap: 6 }}>
          <Row k="Capacity" v={v.built ? `${n(v.capacity)} seats` : '—'} />
          <Row k="Ticket demand" v={`${n(v.demand)} fans per matchday`} />
          <Row k="Sold out" v={soldOutLine(v)} />
          <Row k="Next expansion" v={v.next ? `${STAND_NAMES[v.next.key]} level ${v.next.level} · +${n(v.next.seats)} seats · ${money(v.next.price)}` : `Stadium · ${money(v.stadiumPrice)}`} />
          <Row k="Extra fans seated" v={v.next ? `${n(v.extraFans)} of ${n(v.next.seats)} new seats` : '—'} />
          <Row k="Extra income" v={v.perMatchday !== null && v.perMinute !== null && v.extraFans > 0
            ? `${v.perMatchday >= 0 ? '+' : ''}${money(v.perMatchday)} per matchday (≈ ${v.perMinute >= 0 ? '+' : ''}${money(v.perMinute)}/min)` : '—'} />
          <Row k="Payback" v={v.payback.kind === 'minutes' ? `${formatPlayTime(v.payback.minutes)} of play` : `— (${PAYBACK_REASON[v.payback.reason]})`} />
          <Text style={{ fontFamily: F.r, fontSize: fs(12), color: c.mutedForeground, lineHeight: 17 }}>
            Extra tickets plus food and merch margin, minus cleaning and any extra running costs, at today's demand, stock and stewards, from the game's own matchday figures. Fan growth from happier fans is not counted. Matchdays are only played while you play.
          </Text>
          <Btn small kind="dark" testID="stadium-goal-open" label="Open Stadium" onPress={() => router.push({ pathname: '/business', params: { tab: 'stadium' } })} />
        </View>
      )}
    </View>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
      <Text style={{ fontFamily: F.m, fontSize: fs(12), color: c.mutedForeground }}>{k}</Text>
      <Text style={{ flex: 1, textAlign: 'right', fontFamily: F.s, fontSize: fs(12), color: c.foreground, fontVariant: ['tabular-nums'] }}>{v}</Text>
    </View>
  );
}
