import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { capacities, count, leagueEligibility, type Game } from '@/game/engine';
import { useColors } from '@/hooks/useColors';
import { Bar, Card, F, Muted, tap } from '@/components/ui';
import { fs } from '@/components/typography';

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
