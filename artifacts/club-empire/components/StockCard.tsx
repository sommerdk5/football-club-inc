import React from 'react';
import { Text, View } from 'react-native';
import { GOODS, expectedDemand, goodBuyPrice, goodSellPrice, matchdayForecast, refillPlan, stockCapacity, stockSpace, type Game, type GoodKey } from '@/game/engine';
import { money, useGameActions, useGameSelector } from '@/context/GameContext';
import { stockViewEqual } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { Btn, Card, CostBtn, F, Muted } from '@/components/ui';
import { fs } from '@/components/typography';

const AMOUNTS = [10, 100, 500] as const;

// Quantity actually bought for an order (orders stop at storage space).
const orderUnits = (g: Game, k: GoodKey, n: number) => Math.min(n, stockSpace(g, k));

function GoodRow({ g, k, name, i }: { g: Game; k: GoodKey; name: string; i: number }) {
  const c = useColors();
  const { dispatch } = useGameActions();
  const cap = stockCapacity(g, k), have = g.stock[k], want = expectedDemand(g, k);
  const short = want > have;
  return (
    <View style={{ gap: 6, paddingTop: 10, borderTopWidth: i ? 1 : 0, borderColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Text style={{ flex: 1, fontFamily: F.b, fontSize: 15, color: c.foreground }}>{name}</Text>
        <Text style={{ fontFamily: F.s, fontSize: 12, color: c.mutedForeground, fontVariant: ['tabular-nums'] }}>buy {money(goodBuyPrice(g, k))} · sell {money(goodSellPrice(g, k))}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ flex: 1, fontFamily: F.m, fontSize: 12, color: short ? c.destructive : c.mutedForeground, fontVariant: ['tabular-nums'] }}>
          {have}/{cap} in stock · ~{want} wanted next match{short ? ' · will sell out' : ''}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {AMOUNTS.map((n) => {
          const units = orderUnits(g, k, n), cost = units * goodBuyPrice(g, k);
          return (
            <View key={n} style={{ flex: 1 }}>
              <CostBtn small testID={`stock-${k}-${n}`} label={`×${n}`} sub={units ? money(cost) : 'full'}
                cost={cost} disabled={cap <= 0 || units <= 0}
                reason={cap <= 0 ? 'Build storage first.' : 'Storage is full.'}
                onPress={() => dispatch({ type: 'stock', key: k, amount: n })} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function StockCard() {
  const c = useColors();
  const { dispatch } = useGameActions();
  // The refill plan depends on cash, so this card re-renders when the plan changes, not every tick.
  const g = useGameSelector((x) => x, stockViewEqual);
  const f = matchdayForecast(g), plan = refillPlan(g);
  const units = plan.units.reduce((n, x) => n + x.units, 0);
  const groups = [['food', 'Food stalls', g.stadium.food], ['shop', 'Fan shop', g.stadium.shop]] as const;
  return (
    <Card kicker="Matchday stock" title="Stalls and shop" right={<Text style={{ fontFamily: F.s, color: c.mutedForeground }}>~{f.attendance} fans</Text>}>
      <Muted>Buy goods with game cash before kick-off. They sell automatically on Senior matchdays only, limited by demand, stock, stewards and outlets. Sell-outs lose sales and upset fans; unsold stock keeps.</Muted>
      <Btn testID="stock-refill" label={plan.fullCost <= 0 ? 'All stock full' : plan.complete ? 'Refill all' : 'Refill what cash allows'}
        sub={units ? `${units} items · ${money(plan.cost)}${plan.complete ? '' : ` of ${money(plan.fullCost)}`}` : undefined}
        disabled={units <= 0} reason={plan.fullCost <= 0 ? 'Every store is full, or build food stalls and a fan shop first.' : 'Not enough cash to restock anything.'}
        onPress={() => dispatch({ type: 'refill' })} />
      {groups.map(([kind, title, level]) => (
        <View key={kind} style={{ gap: 4 }}>
          <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.4, color: c.mutedForeground, marginTop: 6 }}>{title.toUpperCase()}</Text>
          {level <= 0 ? <Muted>{kind === 'food' ? 'Build a food stall to stock food and drinks.' : 'Build a fan shop to stock merchandise.'}</Muted>
            : GOODS.filter((x) => x.kind === kind).map((x, i) => <GoodRow key={x.key} g={g} k={x.key} name={x.name} i={i} />)}
        </View>
      ))}
    </Card>
  );
}
