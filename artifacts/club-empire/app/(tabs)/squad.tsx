import React, { memo, useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { DEPARTMENTS } from '@/game/config';
import { atCap, economy, retiringPlayers, saleValue, seniorAge, seniorWage, seniorWageAt, unlockPrice, upgradeCost, upcomingWageRise, type Game, type Player } from '@/game/engine';
import { money, PauseWhenBlurred, useGameActions, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { seasonWord } from '@/components/seasonText';
import { Btn, Card, CostBtn, F, Muted, Screen, Seg, tap } from '@/components/ui';
import { DEPT_COLORS } from '@/components/Grounds';
import { PlayerNationality } from '@/components/PlayerNationality';
import { confirmDestructive } from '@/components/confirm';
import { COUNTRY_LABELS } from '@/game/playerNames';
import { DepartmentLeague } from '@/components/DepartmentLeague';
import { TeamOverview } from '@/components/TeamOverview';
import { careerLine, careerOf, formatLabel, leagueName, promotionWarning, squadTeams, topScorerRace } from '@/game/league/views';
import { fs } from '@/components/typography';
import { FitSeg } from '@/components/squadView/FitSeg';
import { AgeProfileCard } from '@/components/squadView/AgeProfileCard';

type Amt = 1 | 5 | 10 | 'max';
const AMTS: readonly Amt[] = [1, 5, 10, 'max'];

function costFor(g: Game, ps: Player[], amt: Amt): number | null {
  if (amt === 'max' || ps.length === 0) return null;
  let sum = 0;
  for (const p of ps) for (let i = 0; i < amt; i++) {
    const step = { ...p, level: p.level + i };
    if (atCap(g, step)) break;
    sum += upgradeCost(g, step);
  }
  return sum;
}

type RowProps = {
  id: number; name: string; nationality?: string; department: number; level: number;
  detail: string; retiring: boolean; veteranNote: string | null; ready: boolean; on: boolean;
  /** C1: league-tracked path from Children (never assumed). */
  homegrown: boolean; career: string | null;
  /** TF-A-06 (ui.nameFit): the HOMEGROWN badge moves to the detail line, the name gets the row. */
  nameFit?: boolean;
  onToggle: (id: number) => void;
};

/**
 * One squad row. Memoised on primitive props so the per-second game tick only
 * re-renders rows whose visible content changed (the game object is cloned every tick).
 */
const PlayerRow = memo(function PlayerRow({ id, name, nationality, department, level, detail, retiring, veteranNote, ready, on, homegrown, career, nameFit, onToggle }: RowProps) {
  const c = useColors();
  return (
    <Pressable testID={`player-${id}`} accessibilityRole="button"
      accessibilityLabel={`${name}, ${COUNTRY_LABELS[nationality ?? 'ZZ']}, level ${level}${homegrown ? ', homegrown' : ''}. ${detail}.${career ? ` ${career}.` : ''}`}
      accessibilityState={{ expanded: on }} onPress={() => { tap(); onToggle(id); }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, backgroundColor: on ? c.muted : 'transparent' }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: DEPT_COLORS[department], alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.b, fontSize: 13, color: department >= 3 ? '#FFF8EC' : c.foreground }}>{level}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text numberOfLines={2} style={{ flex: 1, fontFamily: F.s, fontSize: 15, color: c.foreground }}>{name}</Text>
          {homegrown && !nameFit && (
            <View style={{ backgroundColor: c.turfSoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Text style={{ fontFamily: F.b, fontSize: fs(10), letterSpacing: 0.8, color: c.primaryEdge }}>HOMEGROWN</Text>
            </View>
          )}
          <PlayerNationality nationality={nationality} />
        </View>
        {homegrown && nameFit && (
          <View style={{ alignSelf: 'flex-start', backgroundColor: c.turfSoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1, marginVertical: 1 }}>
            <Text style={{ fontFamily: F.b, fontSize: 12, letterSpacing: 0.8, color: c.primaryEdge }}>HOMEGROWN</Text>
          </View>
        )}
        <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>{detail}</Text>
        {career && <Text numberOfLines={2} style={{ fontFamily: F.m, fontSize: fs(11), color: c.mutedForeground }}>{career}</Text>}
        {retiring && <Text style={{ fontFamily: F.s, fontSize: fs(11), color: c.destructive }}>Retires after this season</Text>}
        {veteranNote !== null && <Text style={{ fontFamily: F.m, fontSize: fs(11), color: c.mutedForeground }}>{veteranNote}</Text>}
      </View>
      {ready && <Text style={{ fontFamily: F.b, fontSize: fs(11), color: c.positive }}>READY</Text>}
    </Pressable>
  );
});

export default function SquadRoute() {
  return <PauseWhenBlurred><SquadScreen /></PauseWhenBlurred>;
}

function SquadScreen() {
  const c = useColors();
  const cal = useFeatureFlag('calendar.clubCalendar'); // WP05 S9; OFF = RC text
  const simple = useFeatureFlag('league.simplified'); // F4: department tabs never clip; OFF = RC Seg
  const wageCurve = useFeatureFlag('economy.wageCurveV2');
  const managerProto = useFeatureFlag('manager.prototype'); // 2.0.2: wage at the next level; OFF = 2.0.0 text
  const nameFit = useFeatureFlag('ui.nameFit'); // TF-A-06; OFF = RC row
  const agesOn = useFeatureFlag('squad.ageProfile'); // L3; OFF = no card
  const { dispatch } = useGameActions();
  // Cash is only read by the CostBtns, which follow it themselves.
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const params = useLocalSearchParams<{ department?: string; view?: string }>();
  const requestedDepartment = Number(params.department ?? 0);
  const dept = Number.isInteger(requestedDepartment) && requestedDepartment >= 0 && requestedDepartment < DEPARTMENTS.length ? requestedDepartment : 0;
  const setDept = (value: number) => router.setParams({ department: String(value) });
  const [view, setView] = useState<'department' | 'team'>(params.view === 'team' ? 'team' : 'department');
  const [amt, setAmt] = useState<Amt>(1);
  const [sel, setSel] = useState<number | null>(null);
  const toggleSel = useCallback((id: number) => setSel((cur) => (cur === id ? null : id)), []);
  const g = game;
  const cfg = g.config;
  const unlocked = g.unlocked[dept];
  const players = g.players.filter((p) => p.department === dept).sort((a, b) => b.level - a.level);
  const selected = g.players.find((p) => p.id === sel) ?? null;
  const isLast = dept >= DEPARTMENTS.length - 1;
  const nextUnlocked = !isLast && g.unlocked[dept + 1];
  const eligible = isLast ? [] : players.filter((p) => p.level >= (cfg.promotion[dept] ?? Infinity));
  const teams = g.teams[dept] ?? 0;
  // 07 §3.5: warn before a promotion takes a registered team below its format (no hard lock).
  const allWarning = eligible.length && nextUnlocked ? promotionWarning(g, eligible.map((p) => p.id)) : null;
  const oneWarning = selected && nextUnlocked && eligible.some((p) => p.id === selected.id) ? promotionWarning(g, [selected.id]) : null;
  const warnText = (w: string | null) => w && (
    <Text accessibilityRole="alert" style={{ fontFamily: F.s, fontSize: 12, color: c.destructive }}>⚠ {w}</Text>
  );

  const upgradeBtn = (ps: Player[], label: string, id: string) => {
    const cost = costFor(g, ps, amt);
    const trainable = ps.filter(p => !atCap(g, p));
    const first = trainable.length ? Math.min(...trainable.map((p) => upgradeCost(g, p))) : 0;
    const none = trainable.length === 0;
    // 3.0 prototype: Children train at the training ground (Club screen), not for cash.
    if (managerProto && ps.length && ps.every(p => p.department === 0)) {
      return <Btn testID={id} small kind="ghost" label="Trains at the training ground" sub="Send your manager or hire a coach (Club)" disabled reason="Children train at the training ground on the Club screen" onPress={() => {}} />;
    }
    return (
      <CostBtn testID={id} small kind="primary" label={`${label} x${amt === 'max' ? 'MAX' : amt}`}
        sub={none ? 'Promote to develop further' : cost !== null ? `up to ${money(cost)}` : `from ${money(first)}`}
        cost={first} disabled={none} reason="No trainable players here. Promote players at their level limit."
        onPress={() => dispatch({ type: 'upgrade', ids: ps.map((p) => p.id), amount: amt })} />
    );
  };

  const promoReason = isLast ? 'Senior is the top department' : !nextUnlocked ? `Unlock ${DEPARTMENTS[dept + 1]} first` : `Reach level ${cfg.promotion[dept]} to promote`;

  // Open point 5: league teams come from the league's own allocation (who actually plays).
  const leagueTeams = squadTeams(g);
  const row = (p: Player) => {
    const cl = careerLine(g, p.id);
    return (
    <PlayerRow key={p.id} id={p.id} name={p.name} nationality={p.nationality} department={p.department} level={p.level}
      homegrown={!!cl?.homegrown} career={cl?.text ?? null} nameFit={nameFit}
      detail={p.department === 4 ? `Age ${seniorAge(g, p)} · wage ${money(seniorWage(g, p))}/min${wageCurve ? ` (Lv ${p.level + 1}: ${money(seniorWageAt(g, p, p.level + 1))}/min)` : ''} · next level ${money(upgradeCost(g, p))}` : `${leagueTeams.get(p.department)?.label.get(p.id) ?? `Team ${p.team + 1}`} · next level ${money(upgradeCost(g, p))}`}
      retiring={p.department === 4 && !!p.retiring}
      veteranNote={p.department === 4 && !p.retiring && seniorAge(g, p) >= cfg.retirementFromAge - 1 ? `Veteran · may retire from ${cfg.retirementFromAge}, by 38 at the latest` : null}
      ready={!isLast && p.level >= cfg.promotion[dept]} on={p.id === sel} onToggle={toggleSel} />
    );
  };
  const playersOf = (ids: number[]) => ids.map((id) => g.players.find((p) => p.id === id)).filter((p): p is Player => !!p);
  // Per-team training (pre-L1 "Train Team n"): same CostBtn, cost and dispatch as before.
  const renderTrain = (ids: number[], label: string, testID: string) => upgradeBtn(playersOf(ids), label, testID);
  // Team view: the selected player's card opens right under its row (in context).
  const renderRoster = (ids: number[]) => playersOf(ids).map((p) => (p.id === sel
    ? <React.Fragment key={p.id}>{row(p)}{selectedCard ?? <View key="card-wait" />}</React.Fragment>
    : row(p)));
  // Team view lists every department: selecting a player elsewhere switches the department.
  useEffect(() => { if (view === 'team' && selected && selected.department !== dept) setDept(selected.department); }, [view, selected, dept]);
  const selCareer = selected ? careerOf(g, selected.id) : null;
  const race = topScorerRace(g, dept);

  const selectedCard = selected && selected.department === dept ? (<>
            <Card title={selected.name} right={<Text style={{ fontFamily: F.b, color: c.primary }}>Lv {selected.level}</Text>}>
              <PlayerNationality nationality={selected.nationality} showLabel />
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {upgradeBtn([selected], 'Train', 'upgrade-player')}
                <Btn small testID="promote-player" label={isLast ? 'Top level' : `Promote to ${DEPARTMENTS[dept + 1]}`}
                  disabled={!eligible.some((p) => p.id === selected.id) || !nextUnlocked} reason={promoReason}
                  onPress={() => { dispatch({ type: 'promote', ids: [selected.id] }); setSel(null); }} />
                {(() => { const v = saleValue(g, selected); return (
                  <Btn small kind="danger" testID="sell-player" label={v > 0 ? 'Sell' : 'Release'} sub={v > 0 ? money(v) : 'free'}
                    onPress={() => {
                      const id = selected.id;
                      confirmDestructive(
                        v > 0 ? `Sell ${selected.name}?` : `Release ${selected.name}?`,
                        v > 0 ? `You receive ${money(v)}. The player leaves your club for good.` : 'The player leaves your club for good. No transfer fee is paid.',
                        v > 0 ? 'Sell' : 'Release',
                        () => { dispatch({ type: 'sell', id }); setSel(null); },
                      );
                    }} />); })()}
              </View>
              {warnText(oneWarning)}
              {selCareer ? (
                <View testID="player-career" accessible accessibilityLabel={selCareer.a11y} style={{ gap: 4, borderTopWidth: 1, borderColor: c.border, paddingTop: 8 }}>
                  <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.2, color: c.primaryEdge }}>{selCareer.homegrown ? 'HOMEGROWN · CAREER' : 'CAREER'}</Text>
                  <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{selCareer.trail}</Text>
                  {selCareer.stints.map((st) => (
                    <Text key={st.key} style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>
                      {st.dept}{st.team ? ` (${st.team})` : ''} · from {seasonWord(cal, st.from)} · {st.apps} {st.apps === 1 ? 'match' : 'matches'}, {st.goals} {st.goals === 1 ? 'goal' : 'goals'}
                    </Text>
                  ))}
                  {selCareer.season && <Text style={{ fontFamily: F.m, fontSize: 12, color: c.foreground }}>{selCareer.season}</Text>}
                  {!selCareer.fullPath && <Muted>Tracked since the league first saw this player; earlier steps are not recorded.</Muted>}
                </View>
              ) : <Muted>Career tracking starts at the next matchday.</Muted>}
            </Card>
</>) : null;
  return (
    <Screen title="Squad">
      {simple
        ? <FitSeg testID="squad-dept" options={[0, 1, 2, 3, 4] as const} value={dept as 0 | 1 | 2 | 3 | 4} onChange={(d) => { setDept(d); setSel(null); }} labels={DEPARTMENTS} inset={28} />
        : <Seg options={[0, 1, 2, 3, 4] as const} value={dept as 0 | 1 | 2 | 3 | 4} onChange={(d) => { setDept(d); setSel(null); }} labels={[...DEPARTMENTS]} />}
      {!unlocked ? (
        <Card title={`${DEPARTMENTS[dept]} is locked`}>
          <Muted>Open this department to promote players into it.</Muted>
          <Muted>Requires a level {cfg.promotion[dept - 1]} {DEPARTMENTS[dept - 1]} player and clubhouse, changing rooms and pitch level {dept + 1}.</Muted>
          <CostBtn testID="unlock" label={`Unlock ${DEPARTMENTS[dept]}`} sub={money(unlockPrice(g, dept))}
            cost={unlockPrice(g, dept)}
            onPress={() => dispatch({ type: 'unlock', department: dept })} />
        </Card>
      ) : (
        <>
          {!isLast && view === 'department' && <DepartmentLeague game={g} d={dept} />}
          {isLast && view === 'department' && agesOn && <AgeProfileCard game={g} />}
          <Seg testID="squad-view" options={['department', 'team'] as const} value={view} onChange={setView} labels={['Department view', 'Team view']} />
          {view === 'team' && <TeamOverview game={g} openDept={dept} renderRoster={renderRoster} renderTrain={renderTrain} />}
          <Card title="Upgrade amount"><Seg options={AMTS} value={amt} onChange={setAmt} labels={['x1', 'x5', 'x10', 'Max']} /></Card>

          {view === 'department' && selectedCard}

          {view === 'department' && <Card title={`${DEPARTMENTS[dept]} · ${players.length} players`}>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {upgradeBtn(players, 'Train all', 'upgrade-dept')}
              <Btn small testID="promote-all" label={`Promote eligible (${eligible.length})`}
                disabled={eligible.length === 0 || !nextUnlocked} reason={eligible.length ? promoReason : isLast ? promoReason : `No one has reached level ${cfg.promotion[dept]} yet`}
                onPress={() => dispatch({ type: 'promote', ids: eligible.map((p) => p.id) })} />
            </View>
            {warnText(allWarning)}
            {race && (
              <View accessible accessibilityLabel={race.a11y} style={{ gap: 2 }}>
                <Text style={{ fontFamily: F.s, fontSize: 13, color: c.foreground }}>
                  <Text style={{ fontFamily: F.b, color: c.primaryEdge }}>TOP SCORER SO FAR </Text>{race.name} · {race.text}
                </Text>
                <Muted>Top Scorer of the Season: most league goals; ties go to fewer matches.</Muted>
              </View>
            )}
            {!isLast && <Muted>Free promotion at level {cfg.promotion[dept]}. Membership income: {money(cfg.fees[dept])} per player/min. Plays in the {leagueName(dept)} ({formatLabel(dept)}); the best players play automatically.</Muted>}
            {isLast && <Muted>Your only league squad. Maximum 25 seniors; your best 11 determine match strength.</Muted>}
            {isLast && players.length > 0 && (() => {
              const out = retiringPlayers(g);
              return (<>
                <Muted>Senior wages {money(economy(g).seniorWages)}/min. Each senior gets a {Math.round(cfg.seniorWageRaise * 100)}% raise and turns a year older after every season: +{money(upcomingWageRise(g))}/min from next season.</Muted>
                {out.length > 0 && <Text style={{ fontFamily: F.s, fontSize: 12, color: c.destructive }}>{out.length} retiring after this season: {out.map((p) => p.name).join(', ')}. Develop replacements in time.</Text>}
              </>);
            })()}
            <Muted>{teams} {teams === 1 ? 'team' : 'teams'} · up to {cfg.teamSize[dept]} players each. Teams form automatically for free when resources allow.</Muted>
          </Card>}

          {view === 'department' && (
            <Card>
              {players.length === 0 ? <Muted>{dept === 0 ? 'No children yet. Sign one from the Club tab.' : `Promote ${DEPARTMENTS[dept - 1]} players to fill this department.`}</Muted> : players.map(row)}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}
