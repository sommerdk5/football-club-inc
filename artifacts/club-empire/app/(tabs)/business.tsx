import React from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CAPACITY_KEYS, capacities, capacityBottlenecks, count, economy, moneyMult, price, type Game, type CapacityKey } from '@/game/engine';
import { money, PauseWhenBlurred, useGameActions, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { Btn, Card, CostBtn, F, Muted, Screen, Seg, Stat } from '@/components/ui';
import { StadiumPanel } from '@/components/Stadium';
import { CashShop } from '@/components/CashShop';
import { OfficeList } from '@/components/OfficePanel';
import { confirmDestructive } from '@/components/confirm';

type FacKey = keyof Game['facilities'];
type PriceKey = keyof Game['config']['prices'];

const FACS: { key: FacKey; price: PriceKey; name: string; note: string; cap?: CapacityKey; downsize?: 'coaches' }[] = [
  { key: 'coaches', price: 'coach', name: 'Coach', note: 'Raises player capacity. Paid a wage every minute.', cap: 'coaches', downsize: 'coaches' },
  { key: 'balls', price: 'balls', name: 'Ball pack', note: 'More balls, more players in training.', cap: 'balls' },
  { key: 'equipment', price: 'equipment', name: 'Kit & equipment', note: 'Raises capacity.', cap: 'equipment' },
  { key: 'lockers', price: 'locker', name: 'Locker room', note: 'Raises capacity.', cap: 'lockers' },
  { key: 'pitch', price: 'pitch', name: 'Training pitch', note: 'Adds one visible training pitch and capacity for 10 players.', cap: 'pitch' },
  { key: 'clubhouse', price: 'clubhouse', name: 'Clubhouse', note: 'Shared club space for 10 players per level.', cap: 'clubhouse' },
  { key: 'social', price: 'social', name: 'SoMe center', note: 'Social media team. Earns game cash every minute; more per level.' },
];

export default function BusinessRoute() {
  return <PauseWhenBlurred><BusinessScreen /></PauseWhenBlurred>;
}

function BusinessScreen() {
  const c = useColors();
  const { dispatch } = useGameActions();
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = params.tab === 'club' ? 'club' : params.tab === 'shop' ? 'shop' : 'stadium';
  // Cash is only read through CostBtn and the debt flag below, which follow it themselves.
  const g = useGameSelector((x) => x, sameIgnoringTick);
  const inDebt = useGameSelector((x) => x.cash < 0);
  const eco = economy(g);
  const cap = capacities(g);
  const total = count(g);
  const capEntries = CAPACITY_KEYS.map((k) => [k, cap[k]] as const);
  const limits = capacityBottlenecks(g);
  const labels: Record<CapacityKey, string> = { coaches: 'Coaches', balls: 'Balls', equipment: 'Kit', lockers: 'Changing rooms', pitch: 'Pitch', clubhouse: 'Clubhouse' };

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
        {eco.social > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Muted>SoMe center income</Muted><Text style={{ fontFamily: F.s, color: c.positive }}>{money(eco.social)}</Text></View>}
        {[['Wages', eco.wages], ['Player maintenance', eco.maintenance], ['Facility upkeep', eco.upkeep]].map(([l, v]) => (
          <View key={l as string} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Muted>{l as string}</Muted>
            <Text style={{ fontFamily: F.s, color: c.foreground }}>{money(v as number)}</Text>
          </View>
        ))}
        {(eco.net < 0 || inDebt) && <Muted>To recover from debt: pause automatic recruitment, reduce coaches, or sell players in Squad.</Muted>}
      </Card>

      <Card title="Capacity" right={<Text style={{ fontFamily: F.b, color: total >= cap.total ? c.destructive : c.foreground }}>{total}/{cap.total}</Text>}>
        {capEntries.map(([k, v]) => (
          <View key={k} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: F.s, color: limits.includes(k) ? c.destructive : c.foreground }}>{labels[k]}{limits.includes(k) ? ' · limiting' : ''}</Text>
              <Text style={{ fontFamily: F.m, color: c.mutedForeground }}>{total}/{v}</Text>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: c.muted, overflow: 'hidden' }}>
              <View style={{ height: 6, width: `${Math.min(100, (total / Math.max(1, v)) * 100)}%`, backgroundColor: limits.includes(k) ? c.alert : c.turf }} />
            </View>
          </View>
        ))}
        <Muted>Shared across all departments: each player uses one place in each resource. One coach supports five players. Teams form automatically, for free.</Muted>
        <Muted>To raise capacity, upgrade {limits.map(k => labels[k]).join(' + ')}. All tied limits must increase.</Muted>
        {limits.map(key => (
          <CostBtn key={key} testID={`capacity-upgrade-${key}`} small label={`Upgrade ${labels[key]}`}
            sub={money(price(g, FACS.find(f => f.key === key)!.price))}
            cost={price(g, FACS.find(f => f.key === key)!.price)}
            short={() => 'Earn more membership income to afford this upgrade.'}
            onPress={() => dispatch({ type: 'buy', key })} />
        ))}
      </Card>

      {FACS.map((f) => {
        const p = price(g, f.price);
        const n = g.facilities[f.key];
        return (
          <Card key={f.key} title={`${f.name}`} right={<Text style={{ fontFamily: F.b, color: c.primary }}>x{n}</Text>}>
            <Muted>{f.note}{f.cap ? ` Supports ${cap[f.cap]} players.` : ''}{f.key === 'social' ? ` Now ${money(eco.social)}/min, +${money(g.config.socialIncome * moneyMult(g))}/min per level.` : ''}</Muted>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <CostBtn testID={`buy-${f.key}`} label="Buy" sub={money(p)} cost={p}
                  onPress={() => dispatch({ type: 'buy', key: f.key })} />
              </View>
              {f.downsize && (
                <View style={{ flex: 1 }}>
                  <Btn testID={`downsize-${f.key}`} kind="ghost" label="Let one go" sub="cuts costs"
                    disabled={n <= 0} reason="Nothing to downsize"
                    onPress={() => confirmDestructive(`Let one ${f.name.toLowerCase()} go?`, 'This cuts running costs but lowers player capacity.', 'Let go',
                      () => dispatch({ type: 'downsize', key: f.downsize! }))} />
                </View>
              )}
            </View>
          </Card>
        );
      })}
      <OfficeList />
      </>}
    </Screen>
  );
}
