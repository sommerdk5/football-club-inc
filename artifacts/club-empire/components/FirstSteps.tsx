import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { capacities, count, type Game } from '@/game/engine';
import { useColors } from '@/hooks/useColors';
import { Bar, Card, F, Muted } from '@/components/ui';

type Step = {
  id: string;
  title: string;
  detail: string;
  done: boolean;
  action: string;
  onPress: () => void;
};

export function FirstSteps({ game }: { game: Game }) {
  const c = useColors();
  const hasRoom = count(game) < capacities(game).total;
  const steps: Step[] = [
    {
      id: 'space',
      title: 'Make room for one more player',
      detail: 'Your squad is at capacity. Upgrade a training-ground facility to make space.',
      done: hasRoom,
      action: 'Open Training Ground',
      onPress: () => router.push({ pathname: '/business', params: { tab: 'club' } }),
    },
    {
      id: 'training',
      title: 'Train your first player',
      detail: 'Open Squad, select a player and train them to level 2.',
      done: game.players.some((p) => p.level >= 2),
      action: 'Open Squad',
      onPress: () => router.push('/squad'),
    },
    {
      id: 'match',
      title: 'Watch your first league result',
      detail: 'Your first fixture plays after five minutes with the app open.',
      done: game.league.reports.length > 0,
      action: 'Open League',
      onPress: () => router.push('/league'),
    },
  ];
  const complete = steps.filter((step) => step.done).length;
  if (complete === steps.length) return null;
  const current = steps.find((step) => !step.done)!;

  return (
    <Card title="Your first steps" kicker="Club guide" right={
      <Text style={{ fontFamily: F.b, color: c.primary, fontVariant: ['tabular-nums'] }}>{complete}/{steps.length}</Text>
    }>
      <Muted>Build a little momentum before your first match. You can follow these in any order.</Muted>
      <Bar value={complete / steps.length} color={c.turf} />
      <View style={{ gap: 8 }}>
        {steps.map((step, i) => (
          <View key={step.id} style={{
            flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 6,
            opacity: step.done ? 0.58 : 1,
          }}>
            <View style={{
              width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
              backgroundColor: step.done ? c.turf : step.id === current.id ? c.accent : c.muted,
            }}>
              <Text style={{ fontFamily: F.b, fontSize: 12, color: step.done ? '#FFFFFF' : c.foreground }}>
                {step.done ? '✓' : String(i + 1)}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{step.title}</Text>
              <Muted>{step.detail}</Muted>
              {!step.done && (
                <Pressable
                  testID={`first-step-${step.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={step.action}
                  onPress={step.onPress}
                  style={({ pressed }) => ({
                    alignSelf: 'flex-start', marginTop: 4, paddingVertical: 5, paddingHorizontal: 10,
                    borderRadius: 999, backgroundColor: c.navySoft, opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <Text style={{ fontFamily: F.b, fontSize: 12, color: c.secondaryForeground }}>{step.action}</Text>
                </Pressable>
              )}
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}
