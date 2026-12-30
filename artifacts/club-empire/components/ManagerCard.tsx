// 3.0 prototype (flag manager.prototype): the manager panel on the Club screen. Send the manager to a
// station (the figure walks there on the map), hire/upgrade the Children coach, hire stall sellers.
// Rules live in game/manager.ts. Flag OFF: renders nothing.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { childrenPointsNeeded, moneyMult, type Game } from '@/game/engine';
import {
  childrenPointsPerMinute, coachPower, coachPrice, coachWage, MGR, MGR_STALLS, sellerPrice, STATION_LABEL, talentStars,
  type MgrStation,
} from '@/game/manager';
import { money, useGameActions, useGameSelector } from '@/context/GameContext';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { useColors } from '@/hooks/useColors';
import { Bar, Btn, Card, CostBtn, F, Muted } from '@/components/ui';

type MgrView = {
  pos: MgrStation; walking: boolean; coach: number; coachNext: number; wageNow: number; wageNext: number; power: number;
  sellers: string[]; shop: boolean; seller: number; sellerStock: Record<string, number>; rate: number;
  children: { id: number; name: string; stars: number; level: number; cap: number; progress: number }[];
};

function managerView(g: Game): MgrView | null {
  const m = g.mgr;
  if (!m) return null;
  const mm = moneyMult(g), now = g.activeSeconds;
  const children = g.players.filter(p => p.department === 0).sort((a, b) => b.level - a.level || a.id - b.id).slice(0, 6).map(p => {
    const cap = g.config.promotion[0];
    const progress = p.level >= cap ? 1 : Math.min(1, (m.xp[String(p.id)] ?? 0) / childrenPointsNeeded(g, p));
    return { id: p.id, name: p.name, stars: talentStars(g.identitySeed, p.id), level: p.level, cap, progress: Math.round(progress * 20) / 20 };
  });
  return {
    pos: m.pos, walking: now < m.arriveAt, coach: m.coach, coachNext: coachPrice(m.coach, mm),
    wageNow: coachWage(m.coach, mm), wageNext: coachWage(m.coach + 1, mm), power: coachPower(m.coach),
    sellers: m.sellers, shop: g.stadium.shop > 0, seller: sellerPrice(mm),
    sellerStock: Object.fromEntries(MGR_STALLS.map(k => [k, g.stock[k]])),
    rate: childrenPointsPerMinute(m, now, true), children,
  };
}
const sameView = (a: MgrView | null, b: MgrView | null) => JSON.stringify(a) === JSON.stringify(b);
const stars = (n: number) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
const perMin = (n: number) => `${money(n)}/min`;

export function ManagerCard() {
  const on = useFeatureFlag('manager.prototype');
  if (!on) return null;
  return <ManagerInner />;
}

function ManagerInner() {
  const c = useColors();
  const { dispatch, mgrTestJump } = useGameActions();
  const v = useGameSelector(managerView, sameView);
  const [jumping, setJumping] = useState(false);
  if (!v) return null;
  const here = (s: MgrStation) => v.pos === s;
  const status = `${v.walking ? 'Walking to' : 'Working at'} the ${STATION_LABEL[v.pos].toLowerCase()}`;
  const go = (s: MgrStation) => (
    <Btn small kind={here(s) ? 'ghost' : 'dark'} testID={`mgr-go-${s}`} label={here(s) ? (v.walking ? 'On the way' : 'Manager here') : 'Send manager'}
      disabled={here(s) || (s !== 'train0' && !v.shop)} reason={s !== 'train0' && !v.shop ? 'Build the fan shop first' : 'Your manager is already here'}
      onPress={() => dispatch({ type: 'mgr-move', to: s })} />
  );
  const row = (title: string, line: string, buttons: React.ReactNode) => (
    <View style={{ gap: 6, paddingVertical: 6, borderTopWidth: 1, borderColor: c.border }}>
      <Text style={{ fontFamily: F.b, fontSize: 14, color: c.foreground }}>{title}</Text>
      <Muted>{line}</Muted>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{buttons}</View>
    </View>
  );
  const trainLine = v.coach > 0
    ? `Coach level ${v.coach}: ${v.power.toFixed(1)} points/min for every child, also while you are away${here('train0') && !v.walking ? ' · manager helping: x2' : ''}. Wage ${perMin(v.wageNow)}.`
    : here('train0') && !v.walking ? 'No coach: your manager trains the children (1 point/min) while the app is open.' : 'No coach and no manager: the children are not training.';
  return (
    <Card title="Manager" kicker="Prototype 3.0">
      <Text testID="mgr-status" style={{ fontFamily: F.s, fontSize: 13, color: c.primary }}>{status}</Text>
      <Muted>A station without staff stands still. Your manager can work one station while the app is open; staff work all the time.</Muted>
      {row(STATION_LABEL.train0, trainLine, <>
        {go('train0')}
        <CostBtn small testID="mgr-coach" kind="primary" cost={v.coachNext}
          label={v.coach ? `Upgrade coach to Lv ${v.coach + 1}` : 'Hire Children coach'}
          sub={`${money(v.coachNext)} · wage ${perMin(v.wageNext)}`}
          onPress={() => dispatch({ type: 'mgr-coach' })} />
      </>)}
      <View style={{ gap: 4 }}>
        {v.children.map(ch => (
          <View key={ch.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontFamily: F.m, fontSize: 12, color: c.foreground, width: 120 }} numberOfLines={1}>{ch.name}</Text>
            <Text accessibilityLabel={`${ch.stars} of 5 talent stars`} style={{ fontSize: 12, color: c.accent, width: 62 }}>{stars(ch.stars)}</Text>
            <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground, width: 40 }}>Lv {ch.level}</Text>
            <View style={{ flex: 1 }}><Bar value={ch.level >= ch.cap ? 1 : ch.progress} color={ch.level >= ch.cap ? c.accent : c.primary} height={6} /></View>
          </View>
        ))}
        <Muted>Stars show talent: a 5-star child learns almost 3x faster than a 1-star child. Promote the best, let the rest go.</Muted>
      </View>
      {MGR_STALLS.map(k => {
        const seller = v.sellers.includes(k);
        const line = !v.shop ? 'Opens with the fan shop.'
          : seller ? `Seller hired: sells every matchday and keeps ${Math.round(MGR.commission * 100)} % commission${here(k) && !v.walking ? ' · manager helping: +50 % sales' : ''}. Stock ${v.sellerStock[k]}.`
          : here(k) && !v.walking ? `Your manager is selling here (no commission). Stock ${v.sellerStock[k]}.`
          : `No seller: nothing is sold here on matchday. Stock ${v.sellerStock[k]}.`;
        return <React.Fragment key={k}>{row(STATION_LABEL[k], line, <>
          {go(k)}
          {v.shop && !seller && <CostBtn small testID={`mgr-seller-${k}`} kind="primary" cost={v.seller} label="Hire seller" sub={`${money(v.seller)} · ${Math.round(MGR.commission * 100)} % commission`}
            onPress={() => dispatch({ type: 'mgr-seller', key: k })} />}
        </>)}</React.Fragment>;
      })}
      {!v.shop && (
        <Btn small kind="ghost" testID="mgr-test-jump" label={jumping ? 'Jumping…' : 'Test: jump to stadium and fan shop'} disabled={jumping}
          sub="Prototype only: plays the club forward (a few seconds)" onPress={() => { setJumping(true); setTimeout(() => { void mgrTestJump().finally(() => setJumping(false)); }, 60); }} />
      )}
    </Card>
  );
}
