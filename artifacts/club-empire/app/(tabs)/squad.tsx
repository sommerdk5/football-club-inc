import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DEPARTMENTS } from '@/game/config';
import { price, saleValue, teamCount, upgradeCost, type Game, type Player } from '@/game/engine';
import { money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Btn, Card, F, Muted, Screen, Seg, tap } from '@/components/ui';
import { DEPT_COLORS } from '@/components/Grounds';

type Amt = 1 | 5 | 10 | 'max';
const AMTS: readonly Amt[] = [1, 5, 10, 'max'];

function costFor(g: Game, ps: Player[], amt: Amt): number | null {
  if (amt === 'max' || ps.length === 0) return null;
  let sum = 0;
  for (const p of ps) for (let i = 0; i < amt; i++) sum += upgradeCost(g, { ...p, level: p.level + i });
  return sum;
}

export default function SquadScreen() {
  const c = useColors();
  const { game, dispatch } = useGame();
  const [dept, setDept] = useState(0);
  const [view, setView] = useState<'department' | 'team'>('department');
  const [amt, setAmt] = useState<Amt>(1);
  const [sel, setSel] = useState<number | null>(null);
  if (!game) return null;
  const g = game;
  const cfg = g.config;
  const unlocked = g.unlocked[dept];
  const players = g.players.filter((p) => p.department === dept).sort((a, b) => b.level - a.level);
  const selected = g.players.find((p) => p.id === sel) ?? null;
  const isLast = dept >= DEPARTMENTS.length - 1;
  const nextUnlocked = !isLast && g.unlocked[dept + 1];
  const eligible = isLast ? [] : players.filter((p) => p.level >= (cfg.promotion[dept] ?? Infinity));
  const teams = g.teams[dept] ?? 0;

  const upgradeBtn = (ps: Player[], label: string, id: string) => {
    const cost = costFor(g, ps, amt);
    const first = ps.length ? Math.min(...ps.map((p) => upgradeCost(g, p))) : 0;
    const none = ps.length === 0;
    const poor = cost !== null ? g.cash < cost : g.cash < first;
    return (
      <Btn testID={id} small kind="dark" label={`${label} x${amt === 'max' ? 'MAX' : amt}`}
        sub={none ? 'No players' : cost !== null ? money(cost) : `from ${money(first)}`}
        disabled={none || poor} reason={none ? 'No players here yet' : `Need ${money((cost ?? first) - g.cash)} more`}
        onPress={() => dispatch({ type: 'upgrade', ids: ps.map((p) => p.id), amount: amt })} />
    );
  };

  const promoReason = isLast ? 'Senior is the top department' : !nextUnlocked ? `Unlock ${DEPARTMENTS[dept + 1]} first` : `Reach level ${cfg.promotion[dept]} to promote`;

  const row = (p: Player) => {
    const on = p.id === sel;
    return (
      <Pressable key={p.id} testID={`player-${p.id}`} onPress={() => { tap(); setSel(on ? null : p.id); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, backgroundColor: on ? c.muted : 'transparent' }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: DEPT_COLORS[p.department], alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.b, fontSize: 13, color: p.department >= 3 ? '#FFF8EC' : c.foreground }}>{p.level}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.s, fontSize: 15, color: c.foreground }}>{p.name}</Text>
          <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>Team {p.team + 1} · next level {money(upgradeCost(g, p))}</Text>
        </View>
        {!isLast && p.level >= cfg.promotion[dept] && <Text style={{ fontFamily: F.b, fontSize: 11, color: c.positive }}>READY</Text>}
      </Pressable>
    );
  };

  return (
    <Screen title="Squad">
      <Seg options={[0, 1, 2, 3, 4] as const} value={dept as 0 | 1 | 2 | 3 | 4} onChange={(d) => { setDept(d); setSel(null); }} labels={[...DEPARTMENTS]} />
      {!unlocked ? (
        <Card title={`${DEPARTMENTS[dept]} is locked`}>
          <Muted>Open this department to promote players into it.</Muted>
          <Btn testID="unlock" label={`Unlock ${DEPARTMENTS[dept]}`} sub={money(price(g, 'department'))}
            disabled={g.cash < price(g, 'department')} reason={`Need ${money(price(g, 'department') - g.cash)} more`}
            onPress={() => dispatch({ type: 'unlock', department: dept })} />
        </Card>
      ) : (
        <>
          <Seg options={['department', 'team'] as const} value={view} onChange={setView} labels={['Department view', 'Team view']} />
          <Card title="Upgrade amount"><Seg options={AMTS} value={amt} onChange={setAmt} labels={['x1', 'x5', 'x10', 'Max']} /></Card>

          {selected && selected.department === dept && (
            <Card title={selected.name} right={<Text style={{ fontFamily: F.b, color: c.primary }}>Lv {selected.level}</Text>}>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {upgradeBtn([selected], 'Train', 'upgrade-player')}
                <Btn small testID="promote-player" label={isLast ? 'Top level' : `Promote to ${DEPARTMENTS[dept + 1]}`}
                  disabled={!eligible.some((p) => p.id === selected.id) || !nextUnlocked} reason={promoReason}
                  onPress={() => { dispatch({ type: 'promote', ids: [selected.id] }); setSel(null); }} />
                {(() => { const v = saleValue(g, selected); return (
                  <Btn small kind="ghost" testID="sell-player" label={v > 0 ? 'Sell' : 'Release'} sub={v > 0 ? money(v) : 'free'}
                    onPress={() => { dispatch({ type: 'sell', id: selected.id }); setSel(null); }} />); })()}
              </View>
            </Card>
          )}

          <Card title={`${DEPARTMENTS[dept]} · ${players.length} players`}>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {upgradeBtn(players, 'Train all', 'upgrade-dept')}
              <Btn small testID="promote-all" label={`Promote eligible (${eligible.length})`}
                disabled={eligible.length === 0 || !nextUnlocked} reason={eligible.length ? promoReason : isLast ? promoReason : `No one has reached level ${cfg.promotion[dept]} yet`}
                onPress={() => dispatch({ type: 'promote', ids: eligible.map((p) => p.id) })} />
            </View>
            {!isLast && <Muted>Promotion at level {cfg.promotion[dept]}. Fees grow in higher departments.</Muted>}
          </Card>

          {view === 'department' ? (
            <Card>
              {players.length === 0 ? <Muted>{dept === 0 ? 'No children yet. Sign one from the Club tab.' : `Promote ${DEPARTMENTS[dept - 1]} players to fill this department.`}</Muted> : players.map(row)}
            </Card>
          ) : (
            <>
              {Array.from({ length: teams }).map((_, t) => {
                const tp = players.filter((p) => p.team === t);
                return (
                  <Card key={t} title={`Team ${t + 1}`} right={<Text style={{ fontFamily: F.s, color: c.mutedForeground }}>{teamCount(g, dept, t)}/{cfg.teamSize[dept]}</Text>}>
                    {upgradeBtn(tp, `Train Team ${t + 1}`, `upgrade-team-${t}`)}
                    {tp.length === 0 ? <Muted>Empty team.</Muted> : tp.map(row)}
                  </Card>
                );
              })}
              <Btn testID="buy-team" kind="gold" label={`Add team to ${DEPARTMENTS[dept]}`} sub={money(price(g, 'team'))}
                disabled={g.cash < price(g, 'team')} reason={`Need ${money(price(g, 'team') - g.cash)} more`}
                onPress={() => dispatch({ type: 'team', department: dept })} />
            </>
          )}
        </>
      )}
    </Screen>
  );
}
