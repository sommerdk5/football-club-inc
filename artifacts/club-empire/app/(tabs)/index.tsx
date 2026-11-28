import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEPARTMENTS } from '@/game/config';
import { capacities, count, economy, leagueEligibility, matchSeconds, matchdayForecast, nextOpponent, recruitInterval, winChance } from '@/game/engine';
import { clock, money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Bar, Btn, Card, F, Muted, Screen, Stat, tap } from '@/components/ui';
import { DEPT_COLORS, Grounds } from '@/components/Grounds';
import { ClubForm } from '@/components/ClubForm';
import { FirstSteps } from '@/components/FirstSteps';
import { GroundUpgrade, type UpgradeTarget } from '@/components/GroundUpgrade';

export default function ClubScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { game, dispatch, onboarded, setOnboarded } = useGame();
  const [more, setMore] = useState(false);
  const [groundGesture, setGroundGesture] = useState(false);
  const [upgrade, setUpgrade] = useState<UpgradeTarget | null>(null);
  if (!game) return null;
  const eco = economy(game);
  const cap = capacities(game);
  const el = leagueEligibility(game);
  const total = count(game);
  const cost = game.config.recruitCost;
  const full = total >= cap.total;
  const auto = game.facilities.recruitment > 0;
  const frac = Math.max(0, Math.min(1, game.recruitProgress / recruitInterval(game)));
  const fc = matchdayForecast(game);
  const lastR = el.eligible ? game.league.reports[game.league.reports.length - 1] : undefined;
  const openClub = () => router.push({ pathname: '/business', params: { tab: 'club' } });

  return (
    <Screen title="Club grounds" scrollEnabled={!groundGesture}>
      {!el.eligible && (
        <Animated.View entering={FadeInDown.duration(260)}>
          <Pressable testID="senior-progress" accessibilityRole="button" accessibilityLabel={`Senior squad ${el.seniorCount} of ${el.minimum}. ${el.reason}`}
            onPress={() => { tap(); router.push('/squad'); }}
            style={({ pressed }) => ({ backgroundColor: c.goldSoft, borderRadius: 16, borderWidth: 1.5, borderColor: c.accent, padding: 12, gap: 6, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: F.b, fontSize: 11, letterSpacing: 1.4, color: c.primary }}>LEAGUE LOCKED · DIV {game.league.division}</Text>
              <Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground, fontVariant: ['tabular-nums'] }}>{el.seniorCount}/{el.minimum} Senior</Text>
            </View>
            <Bar value={el.seniorCount / Math.max(1, el.minimum)} color={c.primary} track="#14213D18" />
            <Text style={{ fontFamily: F.m, fontSize: 12, color: c.foreground }} numberOfLines={2}>{el.reason}</Text>
          </Pressable>
        </Animated.View>
      )}

      <View style={{ borderRadius: 22, overflow: 'hidden', alignItems: 'center', backgroundColor: c.sky, borderWidth: 1, borderColor: c.border, borderBottomWidth: 4 }}>
        <Grounds game={game}
          onPitch={() => setUpgrade({ kind: 'facility', key: 'pitch' })}
          onBuilding={key => setUpgrade({ kind: 'facility', key })}
          onStadium={key => setUpgrade({ kind: 'stadium', key: key ?? 'north' })}
          onBuildStadium={() => setUpgrade({ kind: 'build-stadium' })}
          onAcademy={() => router.push({ pathname: '/squad', params: { department: '3' } })}
          onGestureActive={setGroundGesture} />
        <View style={{ position: 'absolute', bottom: 8, left: 8, right: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }} pointerEvents="none">
          {DEPARTMENTS.map((d, i) => (
            <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFFBF0E6', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: DEPT_COLORS[i] }} />
              <Text style={{ fontFamily: F.s, fontSize: 11, color: c.foreground }}>{d} {count(game, i)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1.3, gap: 6 }}>
          <Btn testID="recruit" label="Sign a player" sub={`${money(cost)} · ${total}/${cap.total}`}
            disabled={full || game.cash < cost}
            reason={full ? 'Squad is at capacity. Add coaches, balls, kit, lockers or pitch in Business.' : `Need ${money(cost - game.cash)} more`}
            onPress={() => dispatch({ type: 'recruit' })} />
          {auto ? <Bar value={frac} color={c.turf} height={5} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Btn testID="upgrade-grounds" kind={full ? 'gold' : 'dark'} label="Upgrade" sub={full ? 'Add capacity' : 'Training ground'} onPress={openClub} />
        </View>
      </View>

      {onboarded && <FirstSteps game={game} />}

      <Pressable testID="toggle-details" accessibilityRole="button" accessibilityState={{ expanded: more }}
        onPress={() => { tap(); setMore(!more); }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.border, paddingHorizontal: 14, minHeight: 48, opacity: pressed ? 0.8 : 1 })}>
        <Text style={{ fontFamily: F.b, fontSize: 14, color: c.foreground }}>Finances and matchday</Text>
        <Text style={{ fontFamily: F.b, fontSize: 13, color: eco.net >= 0 ? c.positive : c.destructive }}>{eco.net >= 0 ? '+' : ''}{money(eco.net)}/min  {more ? 'Hide' : 'Show'}</Text>
      </Pressable>

      {more && (
        <Animated.View entering={FadeInDown.duration(240)} style={{ gap: 12 }}>
          <Card title="Per minute">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Stat label="Income" value={money(eco.income)} tone={c.positive} />
              <Stat label="Expenses" value={money(eco.expenses)} tone={c.destructive} />
              <Stat label="Net" value={money(eco.net)} tone={eco.net >= 0 ? c.positive : c.destructive} />
            </View>
            {!auto && <Muted>Build a Recruitment office in Business to sign players automatically.</Muted>}
            {eco.net < 0 && <Muted>You are losing money. Downsize staff or sell players in Squad and Business to recover.</Muted>}
          </Card>
          {el.eligible ? (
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
            </Card>
          ) : (
            <Card kicker="Matchday" title="No fixtures yet">
              <Muted>Fixtures start once {el.minimum} Senior players are registered. Fans {game.fans}, stadium capacity {fc.capacity}.</Muted>
            </Card>
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Btn small kind="dark" testID="go-league" label="League" onPress={() => router.push('/league')} /></View>
            <View style={{ flex: 1 }}><Btn small testID="go-stadium" label="Stadium" onPress={() => router.push('/business')} /></View>
          </View>
        </Animated.View>
      )}

      <GroundUpgrade target={upgrade} onClose={() => setUpgrade(null)} />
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
