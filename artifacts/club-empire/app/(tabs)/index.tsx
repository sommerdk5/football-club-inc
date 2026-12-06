import React, { memo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEPARTMENTS } from '@/game/config';
import { capacities, count, economy, leagueEligibility, matchSeconds, matchdayForecast, nextOpponent, recruitInterval, recruitPrice, winChance } from '@/game/engine';
import { clock, fmtDuration, money, PauseWhenBlurred, useGameActions, useGameSelector, useGameUi } from '@/context/GameContext';
import { groundsViewEqual, sameIgnoringTick } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { Bar, Btn, Card, CostBtn, F, Muted, Screen, Stat, tap } from '@/components/ui';
import { SurfaceStatusBar } from '@/components/SurfaceStatusBar';
import { DEPT_COLORS, Grounds } from '@/components/Grounds';
import { ClubForm } from '@/components/ClubForm';
import { DockSignButton, FirstSteps, NextGoalCard, useRoadFirst } from '@/components/FirstSteps';
import { ownsOffice } from '@/game/offices';
import { GroundUpgrade, type UpgradeTarget } from '@/components/GroundUpgrade';
import { fs } from '@/components/typography';
import { ClubScreenV2 } from '@/components/club/ClubScreenV2';
import { useClubFlags } from '@/components/club/useClubFlags';
import { StadiumGoalCard } from '@/components/club/StadiumGoalCard';

// WP15 entry (kontrakter/wp15-entry.md): club.stadiumCard OFF (default) = the RC ClubScreen unchanged.
export default function ClubRoute() {
  const { card } = useClubFlags();
  return <PauseWhenBlurred>{card ? <ClubScreenV2 /> : <ClubScreen />}</PauseWhenBlurred>;
}

/** Automatic recruitment progress: follows the tick on its own. */
function RecruitProgress() {
  const c = useColors();
  const frac = useGameSelector((g) => Math.max(0, Math.min(1, g.recruitProgress / recruitInterval(g))));
  return <Bar value={frac} color={c.turf} height={5} />;
}

/** Kick-off countdown in the matchday card: follows the tick on its own. */
function KickoffClock() {
  const c = useColors();
  const left = useGameSelector((g) => clock(matchSeconds(g) - g.league.matchTimer));
  return <Text style={{ fontFamily: F.b, fontSize: 18, color: c.primary, fontVariant: ['tabular-nums'] }}>{left}</Text>;
}
function KickoffBar() {
  const c = useColors();
  const frac = useGameSelector((g) => g.league.matchTimer / matchSeconds(g));
  return <Bar value={frac} color={c.primary} />;
}

type GroundsHandlers = Omit<React.ComponentProps<typeof Grounds>, 'game'>;
/** The SVG map re-renders only when something it draws changes (see groundsViewEqual), not every tick. */
const ClubGrounds = memo(function ClubGrounds(props: GroundsHandlers) {
  const game = useGameSelector((g) => g, groundsViewEqual);
  return <Grounds game={game} {...props} />;
});

function ClubScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { dispatch, setOnboarded, dismissOfflineSummary } = useGameActions();
  const { onboarded, offlineSummary, offlineTimeSource } = useGameUi();
  // Everything below except the small tick-driven parts above: re-render on real changes only.
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const [more, setMore] = useState(false);
  const [groundGesture, setGroundGesture] = useState(false);
  const [upgrade, setUpgrade] = useState<UpgradeTarget | null>(null);
  // F1 (round 3): onboarding.roadFirst OFF = this screen exactly as before.
  const roadFirst = useRoadFirst();
  const eco = economy(game);
  const cap = capacities(game);
  const el = leagueEligibility(game);
  const total = count(game);
  // recruitPrice reads tick fields (cash, activeSeconds via the rescue cooldown), which
  // `game` above deliberately ignores; select it on its own so a rescue recruit appears
  // (and disappears) live. A number, so this only re-renders when the price flips.
  const cost = useGameSelector(recruitPrice);
  const full = total >= cap.total;
  const recOwned = ownsOffice(game, 'recruitment');
  const auto = recOwned && !game.recruitmentPaused;
  const fc = matchdayForecast(game);
  const lastR = el.eligible ? game.league.reports[game.league.reports.length - 1] : undefined;
  const openClub = () => router.push({ pathname: '/business', params: { tab: 'club' } });

  return (
    <Screen title="Club grounds" scrollEnabled={!groundGesture}>
      {offlineSummary && (
        <Card title="Welcome back" kicker="Offline progress · 2-hour limit">
          <Muted>Time counted: {fmtDuration(offlineSummary.seconds)} of {fmtDuration(offlineSummary.elapsedSeconds)} away.</Muted>
          <Text style={{ fontFamily: F.b, fontSize: 20, color: c.foreground }}>
            Net change: {money(offlineSummary.amount)}
          </Text>
          <Muted>Income {money(offlineSummary.income)} · Operating costs {money(offlineSummary.expenses)}</Muted>
          <Muted>New players: {offlineSummary.recruited} · Recruitment cost {money(offlineSummary.recruitmentCost)}</Muted>
          {offlineSummary.waived > 0 && <Muted>Offline costs never push cash below zero: {money(offlineSummary.waived)} was waived.</Muted>}
          {offlineSummary.discardedSeconds > 0 && <Muted>The 2-hour limit was reached. Remaining time gives no income, costs or recruits.</Muted>}
          {offlineSummary.clockChanged && <Muted>The clock moved backwards. Previously settled time was not counted again.</Muted>}
          <Muted>{offlineTimeSource === 'server' ? 'Time checked with the server.' : 'No server time available; using the device clock.'} No matches or seasons run offline.</Muted>
          <Btn testID="dismiss-offline-summary" kind="ghost" label="Continue" onPress={dismissOfflineSummary} />
        </Card>
      )}
      {/* Slot: next goal (F1, onboarding.roadFirst): first thing under the HUD, above the map. */}
      {roadFirst && onboarded && <NextGoalCard game={game} />}
      <Muted>Offline income, costs and automatic recruitment count for up to 2 hours per absence, equally for every club.</Muted>
      {!el.eligible && (
        <Animated.View entering={FadeInDown.duration(260)}>
          <Pressable testID="senior-progress" accessibilityRole="button" accessibilityLabel={`Senior squad ${el.seniorCount} of ${el.minimum}. ${el.reason}`}
            onPress={() => { tap(); router.push('/squad'); }}
            style={({ pressed }) => ({ backgroundColor: c.goldSoft, borderRadius: 16, borderWidth: 1.5, borderColor: c.accent, padding: 12, gap: 6, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.4, color: c.navySoft }}>SENIOR LEAGUE LOCKED · DIV {game.league.division}</Text>
              <Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground, fontVariant: ['tabular-nums'] }}>{el.seniorCount}/{el.minimum} Senior</Text>
            </View>
            <Bar value={el.seniorCount / Math.max(1, el.minimum)} color={c.primary} track="#14213D18" />
            <Text style={{ fontFamily: F.m, fontSize: 12, color: c.foreground }} numberOfLines={2}>{el.reason}</Text>
          </Pressable>
        </Animated.View>
      )}

      <View style={{ borderRadius: 22, overflow: 'hidden', alignItems: 'center', backgroundColor: c.sky, borderWidth: 1, borderColor: c.border, borderBottomWidth: 4 }}>
        <ClubGrounds
          onPitch={() => setUpgrade({ kind: 'facility', key: 'pitch' })}
          onBuilding={key => setUpgrade({ kind: 'facility', key })}
          onOffice={key => setUpgrade({ kind: 'office', key })}
          onStadium={key => setUpgrade({ kind: 'stadium', key: key ?? 'north' })}
          onBuildStadium={() => setUpgrade({ kind: 'build-stadium' })}
          onAcademy={() => router.push({ pathname: '/squad', params: { department: '3' } })}
          onGestureActive={setGroundGesture} />
        <View style={{ position: 'absolute', bottom: 8, left: 8, right: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }} pointerEvents="none">
          {DEPARTMENTS.map((d, i) => (
            <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFFBF0E6', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: DEPT_COLORS[i] }} />
              <Text style={{ fontFamily: F.s, fontSize: fs(11), color: c.foreground }}>{d} {count(game, i)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1.3, gap: 6 }}>
          {roadFirst ? <DockSignButton game={game} cost={cost} total={total} cap={cap.total} /> : (
            <CostBtn testID="recruit" label="Sign a player" sub={`${cost === 0 ? 'Free rescue' : money(cost)} · ${total}/${cap.total}`} cost={cost}
              disabled={full}
              reason="Squad is at capacity. Add coaches, balls, kit, lockers or pitch in Business."
              onPress={() => dispatch({ type: 'recruit' })} />
          )}
          {auto ? <RecruitProgress /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Btn testID="upgrade-grounds" kind="primary" label="Upgrade" sub={full ? 'Add capacity' : 'Training ground'} onPress={openClub} />
        </View>
      </View>

      {/* RC guide list (flag OFF only; with F1 the next-goal card above replaces it). */}
      {onboarded && !roadFirst && <FirstSteps game={game} />}
      <StadiumGoalCard />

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
            {!auto && <Muted>{recOwned ? 'Automatic recruitment is paused. Resume it from the Recruitment Office on the grounds or in Business.' : 'Build the Recruitment Office in Business to sign players automatically.'}</Muted>}
            {eco.net < 0 && <Muted>You are losing money. Downsize staff or sell players in Squad and Business to recover.</Muted>}
          </Card>
          {el.eligible ? (
            <Card kicker={`Division ${game.league.division} · Round ${game.league.round + 1}`} title={`Next: ${nextOpponent(game).name}`}
              right={<KickoffClock />}>
              <KickoffBar />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <Stat label="Win chance" value={`${Math.round(winChance(game) * 100)}%`} />
                <Stat label="Fans" value={String(game.fans)} tone={c.positive} />
                <Stat label="Crowd" value={`${fc.attendance}/${fc.capacity}`} tone={fc.demand > fc.capacity ? c.destructive : c.foreground} />
              </View>
              {lastR && <Muted>Last: {lastR.gf}–{lastR.ga} vs {lastR.opponent}, {lastR.attendance} fans, {lastR.net >= 0 ? '+' : ''}{money(lastR.net)}.</Muted>}
              {fc.warnings[0] && <Text style={{ fontFamily: F.m, fontSize: 12, color: c.destructive }}>{fc.warnings[0]}</Text>}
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
        <SurfaceStatusBar surface="pageSheet" />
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
