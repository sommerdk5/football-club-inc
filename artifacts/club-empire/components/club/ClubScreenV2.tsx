// WP15: the Club screen behind `club.stadiumCard` (A-UX-35-38) and `club.stadiumStages`
// (A-UX-40-43). Rendered by app/(tabs)/index.tsx when the flag is on (entry hook: see
// CLAUDE_REVIEW/impl/kontrakter/wp15-entry.md); with the flag off the RC screen is unchanged.
// Layout rule (A-UX-37): nothing is drawn on top of anything pressable. No absolute overlays:
// the stage badge sits above the map and the department legend below it.
import React, { memo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEPARTMENTS } from '@/game/config';
import { capacities, count, economy, leagueEligibility, matchSeconds, matchdayForecast, nextOpponent, recruitInterval, recruitPrice, winChance } from '@/game/engine';
import { clock, fmtDuration, money, useGameActions, useGameSelector, useGameUi } from '@/context/GameContext';
import { groundsViewEqual, sameIgnoringTick } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { Bar, Btn, Card, CostBtn, F, Muted, Screen, Stat, tap } from '@/components/ui';
import { SurfaceStatusBar } from '@/components/SurfaceStatusBar';
import { DEPT_COLORS, Grounds } from '@/components/Grounds';
import { ClubForm } from '@/components/ClubForm';
import { ownsOffice } from '@/game/offices';
import { GroundUpgrade, type UpgradeTarget } from '@/components/GroundUpgrade';
import { nextStepCard, sinceYouLeft } from './clubModel';
import { StageBadge } from './StageBadge';
import { StageSheet } from './StageSheet';
import { useClubFlags } from './useClubFlags';
import { useStadiumStage } from './useStadiumStage';
import { StadiumGoalCard } from './StadiumGoalCard';
import { fs } from '@/components/typography';
import { DockSignButton, NextGoalCard, useRoadFirst } from '@/components/FirstSteps';
import { DailyRewardCard } from '@/components/DailyRewardCard';
import { ManagerCard } from '@/components/ManagerCard';

/** Minimum height of the stadium window (A-UX-36). */
export const STADIUM_WINDOW_MIN = 300;

function RecruitProgress() {
  const c = useColors();
  const frac = useGameSelector((g) => Math.max(0, Math.min(1, g.recruitProgress / recruitInterval(g))));
  return <Bar value={frac} color={c.turf} height={5} />;
}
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
export const ClubGroundsMap = memo(function ClubGroundsMap(props: GroundsHandlers) {
  const game = useGameSelector((g) => g, groundsViewEqual);
  return <Grounds game={game} {...props} />;
});

export function ClubScreenV2() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const flags = useClubFlags();
  const { dispatch, setOnboarded, dismissOfflineSummary } = useGameActions();
  const { onboarded, offlineSummary, offlineTimeSource } = useGameUi();
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const [more, setMore] = useState(false);
  const [groundGesture, setGroundGesture] = useState(false);
  const [upgrade, setUpgrade] = useState<UpgradeTarget | null>(null);
  const stage = useStadiumStage(game, flags.stages);
  const eco = economy(game);
  const cap = capacities(game);
  const el = leagueEligibility(game);
  const total = count(game);
  const cost = useGameSelector(recruitPrice);
  const full = total >= cap.total;
  const recOwned = ownsOffice(game, 'recruitment');
  const auto = recOwned && !game.recruitmentPaused;
  const fc = matchdayForecast(game);
  const lastR = el.eligible ? game.league.reports[game.league.reports.length - 1] : undefined;
  // F1 (round 3, onboarding.roadFirst): the next goal moves above the map; OFF = unchanged.
  const roadFirst = useRoadFirst();
  const next = onboarded && !roadFirst ? nextStepCard(game, stage.view) : null;
  const away = offlineSummary ? sinceYouLeft(offlineSummary, offlineTimeSource, fmtDuration) : null;

  // A-DS-03: the dock (the existing Sign / Upgrade buttons) is fixed above the tab bar on Club only;
  // Screen keeps the match banner above its top edge so it never covers these buttons.
  const dock = (
    <View testID="club-dock" style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1.3, gap: 6 }}>
        {roadFirst ? <DockSignButton game={game} cost={cost} total={total} cap={cap.total} /> : (
          <CostBtn testID="recruit" label="Sign a player" sub={`${cost === 0 ? 'Free rescue' : money(cost)} · ${total}/${cap.total}`} cost={cost}
            disabled={full} reason="Squad is at capacity. Add coaches, balls, kit, lockers or pitch in Business."
            onPress={() => dispatch({ type: 'recruit' })} />
        )}
        {/* Review 2.0.0 D3: the auto-signing bar only while it can progress (not at capacity), labelled. */}
        {auto && !full ? (
          <View testID="auto-signing" accessible accessibilityLabel="Automatic signing progress" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>Auto-signing</Text>
            <View style={{ flex: 1 }}><RecruitProgress /></View>
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1 }}>
        <Btn testID="upgrade-grounds" kind="primary" label="Upgrade" sub={full ? 'Add capacity' : 'Training ground'} onPress={() => router.push({ pathname: '/business', params: { tab: 'club' } })} />
      </View>
    </View>
  );

  return (
    <Screen title="Club grounds" scrollEnabled={!groundGesture} dock={dock}>
      {away && (
        <Card title={away.title} kicker="Offline progress · 2-hour limit">
          <Text style={{ fontFamily: F.b, fontSize: 20, color: c.foreground }}>Net change: {away.amount}</Text>
          {away.lines.map(l => <Muted key={l}>{l}</Muted>)}
          <Btn testID="dismiss-offline-summary" kind="ghost" label="Continue" onPress={dismissOfflineSummary} />
        </Card>
      )}

      {onboarded && <DailyRewardCard />}

      {onboarded && <ManagerCard />}

      {roadFirst && onboarded && <NextGoalCard game={game} stage={stage.view} />}

      {/* Stadium card (A-UX-35/36): header row, map window >= 300 pt, legend below the map. */}
      <View testID="stadium-card" style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: c.sky, borderWidth: 1, borderColor: c.border, borderBottomWidth: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, backgroundColor: c.card }}>
          <View style={{ flex: 1 }}>
            {stage.view ? <StageBadge view={stage.view} /> : <Text style={{ fontFamily: F.b, fontSize: 14, color: c.foreground }}>Your grounds</Text>}
          </View>
          <Pressable testID="stadium-fullscreen" accessibilityRole="button" accessibilityLabel="Open the grounds full screen"
            onPress={() => { tap(); router.push('/stadium'); }}
            style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', backgroundColor: c.secondary, opacity: pressed ? 0.8 : 1 })}>
            <Text style={{ fontFamily: F.b, fontSize: 13, color: c.secondaryForeground }}>Full screen</Text>
          </Pressable>
        </View>
        <View style={{ minHeight: STADIUM_WINDOW_MIN, alignItems: 'center', justifyContent: 'center' }}>
          <ClubGroundsMap
            onPitch={() => setUpgrade({ kind: 'facility', key: 'pitch' })}
            onBuilding={key => setUpgrade({ kind: 'facility', key })}
            onOffice={key => setUpgrade({ kind: 'office', key })}
            onStadium={key => setUpgrade({ kind: 'stadium', key: key ?? 'north' })}
            onBuildStadium={() => setUpgrade({ kind: 'build-stadium' })}
            onAcademy={() => router.push({ pathname: '/squad', params: { department: '3' } })}
            onGestureActive={setGroundGesture} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', padding: 8, backgroundColor: c.card }}>
          {DEPARTMENTS.map((d, i) => (
            <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: DEPT_COLORS[i] }} />
              <Text style={{ fontFamily: F.s, fontSize: fs(11), color: c.foreground }}>{d} {count(game, i)}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Status above the dock (A-UX-36/37): in the scroll content, never under the dock's buttons. */}
      {!el.eligible && (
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
      )}

      {next && (
        <Card kicker={next.kicker} title={next.title}>
          {next.progress && <Bar value={next.progress.done / next.progress.total} color={c.turf} />}
          <Muted>{next.detail}</Muted>
          <Btn testID="club-next-step" kind="dark" small label={next.action} onPress={() => router.push(next.route as never)} />
        </Card>
      )}

      <StadiumGoalCard />

      <Muted>Offline income, costs and automatic recruitment count for up to 2 hours per absence, equally for every club.</Muted>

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
            <Card kicker={`Division ${game.league.division} · Round ${game.league.round + 1}`} title={`Next: ${nextOpponent(game).name}`} right={<KickoffClock />}>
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
      <StageSheet view={stage.sheet} onClose={stage.closeSheet} />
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
