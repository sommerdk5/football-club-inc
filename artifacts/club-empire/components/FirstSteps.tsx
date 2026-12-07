import React, { useMemo, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { capacities, count, economy, leagueEligibility, recruitPrice, type Game } from '@/game/engine';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { money, useGameActions, useGameSelector } from '@/context/GameContext';
import { Bar, Btn, Card, CostBtn, F, Muted, tap } from '@/components/ui';
import { fs } from '@/components/typography';
import { cashLock, dockKey, dockTapAllowed, goalKey, goalStageHint, guardSeen, makeRoom, makeRoomAction, nextGoal, withRecruitPrice, type GoalCta, type StageHint, type TapGuard } from '@/components/onboardingGoal';

type Step = { id: string; title: string; detail: string; done: boolean; action: string; onPress: () => void };

export function FirstSteps({ game }: { game: Game }) {
  const c = useColors();
  const el = leagueEligibility(game);
  const used = count(game), cap = capacities(game).total;
  const fits = used <= cap;
  const steps: Step[] = [
    {
      id: 'space', title: 'Training ground fits your squad',
      detail: `${used}/${cap} places used. Upgrade a training-ground facility to add capacity.`,
      done: fits, action: 'Open Training Ground',
      onPress: () => router.push({ pathname: '/business', params: { tab: 'club' } }),
    },
    {
      id: 'training', title: 'Train your first player',
      detail: 'Open Squad, pick a player and train them to level 2.',
      done: game.players.some((p) => p.level >= 2), action: 'Open Squad',
      onPress: () => router.push('/squad'),
    },
    {
      id: 'stadium', title: 'Build your Senior stadium',
      detail: 'A one-time game-cash investment, with stands purchased separately.',
      done: game.stadiumOwned, action: 'Open stadium',
      onPress: () => router.push({ pathname: '/business', params: { tab: 'stadium' } }),
    },
    {
      id: 'senior', title: `Build a Senior squad of ${el.minimum}`,
      detail: el.eligible ? 'Your Senior team is registered for league football.' : `${el.seniorCount}/${el.minimum} Senior players. ${el.reason}`,
      done: el.eligible, action: 'Open Squad',
      onPress: () => router.push('/squad'),
    },
    {
      id: 'match', title: 'Watch your first league result',
      detail: el.eligible ? 'Your Senior team kicks off while the app is open.' : 'Unlocks once your Senior team is registered.',
      done: el.eligible && game.league.reports.length > 0, action: 'Open League',
      onPress: () => router.push('/league'),
    },
  ];
  const complete = steps.filter((s) => s.done).length;
  if (complete === steps.length) return null;
  const current = steps.find((s) => !s.done)!;

  return (
    <Card title="Road to league football" kicker="Club guide" right={
      <Text style={{ fontFamily: F.b, color: c.primary, fontVariant: ['tabular-nums'] }}>{complete}/{steps.length}</Text>
    }>
      <Bar value={complete / steps.length} color={c.turf} />
      <View style={{ gap: 4 }}>
        {steps.map((step, i) => {
          const isCur = step.id === current.id;
          return (
            <View key={step.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 5, opacity: step.done ? 0.55 : 1 }}>
              <View style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: step.done ? c.turf : isCur ? c.accent : c.muted, transform: [{ rotate: '45deg' }] }}>
                <Text style={{ fontFamily: F.b, fontSize: fs(11), color: step.done ? c.chalk : c.foreground, transform: [{ rotate: '-45deg' }] }}>
                  {step.done ? 'OK' : String(i + 1)}
                </Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground, textDecorationLine: step.done ? 'line-through' : 'none' }}>{step.title}</Text>
                {!step.done && <Muted>{step.detail}</Muted>}
                {isCur && (
                  <Pressable testID={`first-step-${step.id}`} accessibilityRole="button" accessibilityLabel={step.action}
                    hitSlop={{ top: 4, bottom: 4 }} onPress={() => { tap(); step.onPress(); }}
                    style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 4, minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 999, backgroundColor: c.secondary, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
                    <Text style={{ fontFamily: F.b, fontSize: 13, color: c.secondaryForeground }}>{step.action}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

// ---------------------------------------------------------------------------------------------
// F1 (round 3, flag onboarding.roadFirst): next-goal card and the dock's sign button.
// Pure logic in components/onboardingGoal.ts (game/onboarding-road.check.ts). Flag OFF: nothing
// below is rendered; the Club screens keep FirstSteps / the WP15 next-step card and the RC button.
// ---------------------------------------------------------------------------------------------

/** Whether the F1 presentation is on (kill-switch aware). */
export const useRoadFirst = () => useFeatureFlag('onboarding.roadFirst');

/** Live lock line of a goal action: follows cash every tick, but returns a string (re-renders only when it changes). */
function useCashLock(cta: GoalCta): string | null {
  const cost = cta.kind === 'action' ? cta.cost : 0;
  return useGameSelector((g) => (cta.kind === 'action' ? cashLock(cost, g.cash, economy(g).net) : null));
}

/**
 * The ONE next goal, shown at the top of the Club screen (above the map) so it is visible at once.
 * Kicker "Road to league football · n/5" with its progress bar, the goal, why it matters, and one
 * button that runs the existing action (or opens the screen). A locked button says why and what
 * unlocks it on a visible line, not only in a toast.
 */
export function NextGoalCard({ game, stage = null }: { game: Game; stage?: StageHint }) {
  const c = useColors();
  const { dispatch } = useGameActions();
  // The goal ignores cash (no flicker); only the lock line below follows the tick.
  // I-6: the stadium goal card (club.stadiumGoal) owns stadium guidance; no second, conflicting hint.
  const stadiumCard = useFeatureFlag('club.stadiumGoal');
  const goal = useMemo(() => nextGoal(game, goalStageHint(stage, stadiumCard)), [game, stage, stadiumCard]);
  // A signing is priced live (rescue recruits are free while in debt), as the dock shows it.
  const signPrice = useGameSelector((g) => (goal.cta.kind === 'action' && goal.cta.action.type === 'recruit' ? recruitPrice(g) : -1));
  const cta = signPrice >= 0 ? withRecruitPrice(goal.cta, signPrice) : goal.cta;
  const lock = useCashLock(cta);
  const locked = goal.blocked ?? lock;
  // Final review M1: the button changes meaning in place (e.g. "Sign a player" → "+ Coaches" when the
  // squad fills); ignore taps for DOCK_SWITCH_GUARD_MS after its action changes, as the dock does.
  const seen = useRef<TapGuard | null>(null);
  seen.current = guardSeen(seen.current, goalKey({ id: goal.id, cta }), Date.now());
  const run = () => {
    if (!dockTapAllowed(seen.current!.at, Date.now())) return;
    if (cta.kind === 'action') dispatch(cta.action); else router.push(cta.route as never);
  };
  return (
    <View testID="next-goal" accessible={false}
      style={{ backgroundColor: c.card, borderRadius: c.radius + 4, borderWidth: 1.5, borderColor: c.accent, borderBottomWidth: 3, padding: 12, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Feather name="flag" size={14} color={c.primary} />
        <Text style={{ flex: 1, fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.2, color: c.primary }} numberOfLines={1}>{goal.kicker.toUpperCase()}</Text>
      </View>
      {goal.progress && <Bar value={goal.progress.done / goal.progress.total} color={c.turf} height={6} />}
      <Text testID="next-goal-title" accessibilityRole="header" style={{ fontFamily: F.b, fontSize: 17, color: c.foreground }} numberOfLines={2}>{goal.title}</Text>
      <Text style={{ fontFamily: F.m, fontSize: 13, color: c.mutedForeground }} numberOfLines={2}>{goal.detail}</Text>
      {locked && (
        <View testID="next-goal-locked" style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
          <Feather name="lock" size={13} color={c.foreground} style={{ marginTop: 2 }} />
          <Text style={{ flex: 1, fontFamily: F.m, fontSize: 13, color: c.foreground }} numberOfLines={3}>{locked}</Text>
        </View>
      )}
      {cta.kind === 'action'
        ? <CostBtn testID="next-goal-cta" kind="dark" small label={cta.label} cost={cta.cost} disabled={!!goal.blocked} reason={goal.blocked ?? undefined}
            short={() => lock ?? ''} onPress={run} />
        : <Btn testID="next-goal-cta" kind="dark" small label={cta.label} onPress={run} />}
    </View>
  );
}

/**
 * Dock "Sign a player" with F1: while the squad has room it is the RC button. When the squad is full
 * the grey dead button becomes "Make room" (the engine's own capacity purchase, same price as the
 * HUD "+ X" chip and Business), and its caption says why: "Squad full 5/5".
 */
export function DockSignButton({ game, cost, total, cap }: { game: Game; cost: number; total: number; cap: number }) {
  const { dispatch } = useGameActions();
  const net = useGameSelector((g) => economy(g).net);
  // Review R1: the button changes meaning in place; ignore taps for a moment after it does.
  const mode = total < cap ? 'sign' : 'room';
  const r = mode === 'room' ? makeRoom(game) : null;
  const seen = useRef<TapGuard | null>(null);
  seen.current = guardSeen(seen.current, dockKey(mode, cost, r), Date.now());
  const guarded = (fn: () => void) => () => { if (dockTapAllowed(seen.current!.at, Date.now())) fn(); };
  if (mode === 'sign') {
    return <CostBtn testID="recruit" label="Sign a player" sub={`${cost === 0 ? 'Free rescue' : money(cost)} · ${total}/${cap}`} cost={cost}
      onPress={guarded(() => dispatch({ type: 'recruit' }))} />;
  }
  if (!r) return null;
  return <CostBtn testID="make-room" kind="primary" label="Make room" sub={`${r.label} ${money(r.cost)} · ${total}/${cap}`} cost={r.cost}
    short={(shortfall) => cashLock(r.cost, r.cost - shortfall, net) ?? ''}
    onPress={guarded(() => dispatch(makeRoomAction(game)))} />;
}
