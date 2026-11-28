import React from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { capacities, count, economy, price, type Game } from '@/game/engine';
import { money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Btn, Card, F, Muted, Screen, Seg, Stat } from '@/components/ui';
import { StadiumPanel } from '@/components/Stadium';
import { CashShop } from '@/components/CashShop';

type FacKey = keyof Game['facilities'];
type PriceKey = keyof Game['config']['prices'];

const FACS: { key: FacKey; price: PriceKey; name: string; note: string; cap?: 'coaches' | 'balls' | 'equipment' | 'lockers' | 'pitch'; downsize?: 'coaches' | 'scouts' | 'recruitment' }[] = [
  { key: 'coaches', price: 'coach', name: 'Coach', note: 'Raises player capacity. Paid a wage every minute.', cap: 'coaches', downsize: 'coaches' },
  { key: 'balls', price: 'balls', name: 'Ball pack', note: 'More balls, more players in training.', cap: 'balls' },
  { key: 'equipment', price: 'equipment', name: 'Kit & equipment', note: 'Raises capacity.', cap: 'equipment' },
  { key: 'lockers', price: 'locker', name: 'Locker room', note: 'Raises capacity.', cap: 'lockers' },
  { key: 'pitch', price: 'pitch', name: 'Pitch upgrade', note: 'Raises capacity. Adds floodlights to your ground.', cap: 'pitch' },
  { key: 'clubhouse', price: 'clubhouse', name: 'Clubhouse', note: 'Changing space for 10 players per level.' },
  { key: 'recruitment', price: 'recruitment', name: 'Recruitment office', note: 'Signs Children automatically. Optional cost.', downsize: 'recruitment' },
  { key: 'scouts', price: 'scout', name: 'Scout', note: 'Optional staff. Can be let go to save money.', downsize: 'scouts' },
];

export default function BusinessScreen() {
  const c = useColors();
  const { game, dispatch } = useGame();
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = params.tab === 'club' ? 'club' : params.tab === 'shop' ? 'shop' : 'stadium';
  if (!game) return null;
  const g = game;
  const eco = economy(g);
  const cap = capacities(g);
  const total = count(g);
  const capEntries = (['coaches', 'balls', 'equipment', 'lockers', 'pitch'] as const).map((k) => [k, cap[k]] as const);
  const limit = capEntries.reduce((a, b) => (b[1] < a[1] ? b : a));
  const labels: Record<string, string> = { coaches: 'Coaches', balls: 'Balls', equipment: 'Kit', lockers: 'Lockers', pitch: 'Pitch' };

  return (
    <Screen title="Business">
      <Seg testID="business-tab" options={['stadium', 'club', 'shop'] as const} value={tab} onChange={(value) => router.setParams({ tab: value })} labels={['Stadium', 'Training ground', 'Club shop']} />
      {tab === 'shop' ? <CashShop /> : tab === 'stadium' ? <StadiumPanel /> : <>
      <Card title="Money per minute">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Stat label="Fees in" value={money(eco.income)} tone={c.positive} />
          <Stat label="Costs" value={money(eco.expenses)} tone={c.destructive} />
          <Stat label="Net" value={money(eco.net)} tone={eco.net >= 0 ? c.positive : c.destructive} />
        </View>
        {[['Wages', eco.wages], ['Player maintenance', eco.maintenance], ['Facility upkeep', eco.upkeep]].map(([l, v]) => (
          <View key={l as string} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Muted>{l as string}</Muted>
            <Text style={{ fontFamily: F.s, color: c.foreground }}>{money(v as number)}</Text>
          </View>
        ))}
        {(eco.net < 0 || g.cash < 0) && <Muted>To recover from debt: let go of scouts, close recruitment, reduce coaches, or sell players in Squad.</Muted>}
      </Card>

      <Card title="Capacity" right={<Text style={{ fontFamily: F.b, color: total >= cap.total ? c.primary : c.foreground }}>{total}/{cap.total}</Text>}>
        {capEntries.map(([k, v]) => (
          <View key={k} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: F.s, color: k === limit[0] ? c.primary : c.foreground }}>{labels[k]}{k === limit[0] ? '  · limiting' : ''}</Text>
              <Text style={{ fontFamily: F.m, color: c.mutedForeground }}>{v} players</Text>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: c.muted, overflow: 'hidden' }}>
              <View style={{ height: 6, width: `${Math.min(100, (total / Math.max(1, v)) * 100)}%`, backgroundColor: k === limit[0] ? c.primary : c.turf }} />
            </View>
          </View>
        ))}
        <Muted>Your squad can only be as big as the smallest of these. Upgrade {labels[limit[0]]} to grow.</Muted>
      </Card>

      {FACS.map((f) => {
        const p = price(g, f.price);
        const n = g.facilities[f.key];
        return (
          <Card key={f.key} title={`${f.name}`} right={<Text style={{ fontFamily: F.b, color: c.primary }}>x{n}</Text>}>
            <Muted>{f.note}{f.cap ? ` Supports ${cap[f.cap]} players.` : ''}</Muted>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Btn testID={`buy-${f.key}`} label="Buy" sub={money(p)} disabled={g.cash < p} reason={`Need ${money(p - g.cash)} more`}
                  onPress={() => dispatch({ type: 'buy', key: f.key })} />
              </View>
              {f.downsize && (
                <View style={{ flex: 1 }}>
                  <Btn testID={`downsize-${f.key}`} kind="ghost" label={f.key === 'recruitment' ? 'Close one' : 'Let one go'} sub="cuts costs"
                    disabled={n <= 0} reason="Nothing to downsize"
                    onPress={() => dispatch({ type: 'downsize', key: f.downsize! })} />
                </View>
              )}
            </View>
          </Card>
        );
      })}
      </>}
    </Screen>
  );
}
