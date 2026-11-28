import React from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEPARTMENTS } from '@/game/config';
import { capacities, count, economy, matchSeconds, matchdayForecast, nextOpponent, recruitInterval, winChance } from '@/game/engine';
import { clock, money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Bar, Btn, Card, F, Muted, Screen, Stat } from '@/components/ui';
import { DEPT_COLORS, Grounds } from '@/components/Grounds';
import { ClubForm } from '@/components/ClubForm';
import { FirstSteps } from '@/components/FirstSteps';

export default function ClubScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { game, dispatch, onboarded, setOnboarded } = useGame();
  if (!game) return null;
  const eco = economy(game);
  const cap = capacities(game);
  const total = count(game);
  const cost = game.config.recruitCost;
  const full = total >= cap.total;
  const auto = game.facilities.recruitment > 0;
  const p = game.recruitProgress;
  const fc = matchdayForecast(game);
  const lastR = game.league.reports[game.league.reports.length - 1];
  const frac = Math.max(0, Math.min(1, p / recruitInterval(game)));

  return (
    <Screen title="Club grounds">
      <Card kicker="Football Club Inc" title="Idle Football Tycoon">
        <Muted>Build a club. Build an empire.</Muted>
      </Card>
      <Card style={{ padding: 0, overflow: 'hidden', alignItems: 'center', backgroundColor: '#E6F0D6' }}>
        <Grounds game={game} onPitch={() => router.push('/squad')} onBuilding={() => router.push('/business')} onStadium={() => router.push('/business')} />
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {DEPARTMENTS.map((d, i) => (
          <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: DEPT_COLORS[i] }} />
            <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{d} {count(game, i)}</Text>
          </View>
        ))}
      </View>
      {onboarded && <FirstSteps game={game} />}
      <Card title="Recruit a child" right={<Text style={{ fontFamily: F.s, color: c.mutedForeground }}>{total}/{cap.total}</Text>}>
        <Btn testID="recruit" label={`Sign a Children player`} sub={money(cost)}
          disabled={full || game.cash < cost}
          reason={full ? 'Squad is at capacity. Add coaches, balls, kit, lockers or pitch in Business.' : `Need ${money(cost - game.cash)} more`}
          onPress={() => dispatch({ type: 'recruit' })} />
        {auto ? (
          <View style={{ gap: 6 }}>
            <Muted>Recruitment office signs players automatically{full ? ' (paused: no room)' : ''}.</Muted>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: c.muted, overflow: 'hidden' }}>
              <View style={{ width: `${frac * 100}%`, height: 8, backgroundColor: c.turf }} />
            </View>
          </View>
        ) : <Muted>Build a Recruitment office in Business to sign players automatically.</Muted>}
      </Card>
      <Card title="Per minute">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Stat label="Income" value={money(eco.income)} tone={c.positive} />
          <Stat label="Expenses" value={money(eco.expenses)} tone={c.destructive} />
          <Stat label="Net" value={money(eco.net)} tone={eco.net >= 0 ? c.positive : c.destructive} />
        </View>
        {eco.net < 0 && <Muted>You are losing money. Downsize staff or sell players in Squad and Business to recover.</Muted>}
      </Card>
      <Card kicker={`Division ${game.league.division} · Round ${game.league.round + 1}`} title={`Next: ${nextOpponent(game).name}`}
        right={<Text style={{ fontFamily: F.b, fontSize: 18, color: c.primary, fontVariant: ['tabular-nums'] }}>{clock(matchSeconds(game) - game.league.matchTimer)}</Text>}>
        <Bar value={game.league.matchTimer / matchSeconds(game)} color={c.primary} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Stat label="Win chance" value={`${Math.round(winChance(game) * 100)}%`} />
          <Stat label="Fans" value={String(game.fans)} tone={c.positive} />
          <Stat label="Crowd" value={`${fc.attendance}/${fc.capacity}`} tone={fc.demand > fc.capacity ? c.primary : c.foreground} />
        </View>
        {lastR && <Muted>Last: {lastR.gf}–{lastR.ga} vs {lastR.opponent}, {lastR.attendance} fans, {lastR.net >= 0 ? '+' : ''}{money(lastR.net)}.</Muted>}
        {fc.warnings[0] && <Text style={{ fontFamily: F.m, fontSize: 12, color: c.primary }}>{fc.warnings[0]}</Text>}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Btn small kind="dark" testID="go-league" label="League" onPress={() => router.push('/league')} /></View>
          <View style={{ flex: 1 }}><Btn small testID="go-stadium" label="Stadium" onPress={() => router.push('/business')} /></View>
        </View>
      </Card>

      <Modal visible={!onboarded} animationType="slide" presentationStyle="pageSheet" onRequestClose={setOnboarded}>
        <ScrollView style={{ backgroundColor: c.card }} contentContainerStyle={{ padding: 20, paddingTop: 28, paddingBottom: insets.bottom + 30, gap: 8 }}>
          <Text style={{ fontFamily: F.b, fontSize: 28, color: c.foreground }}>Found your club</Text>
          <Muted>Pick a name and colors. You can change all of this later in More.</Muted>
          <ClubForm initial={game.club} submitLabel="Open the gates"
            onSubmit={(club) => { dispatch({ type: 'club', club }); setOnboarded(); }}
            onSkip={setOnboarded} />
        </ScrollView>
      </Modal>
    </Screen>
  );
}
