// 2.0.2 (flag daily.reward): daily reward card on the Club screen. Shown only while today's reward can be
// claimed; rules in game/dailyReward.ts. Flag OFF: renders nothing.
import React, { useState } from 'react';
import { View } from 'react-native';
import { money, useGameActions, useGameSelector } from '@/context/GameContext';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { useColors } from '@/hooks/useColors';
import { Btn, Card, Muted } from '@/components/ui';
import { DAILY_MINUTES, DAILY_STREAK_DAYS, dailyStatus, type DailyStatus } from '@/game/dailyReward';

const sameStatus = (a: DailyStatus, b: DailyStatus) => JSON.stringify(a) === JSON.stringify(b);

export function DailyRewardCard() {
  const on = useFeatureFlag('daily.reward');
  if (!on) return null;
  return <DailyRewardInner />;
}

function DailyRewardInner() {
  const c = useColors();
  const { claimDailyReward } = useGameActions();
  const status = useGameSelector((g) => dailyStatus(g, Date.now()), sameStatus);
  const [busy, setBusy] = useState(false);
  if (!status.available) return null;
  return (
    <Card title="Daily reward" kicker={`Day ${status.day} of ${DAILY_STREAK_DAYS}`}>
      <Muted>Come back every day for a bigger reward. Missing a day starts again at day 1.</Muted>
      <View accessibilityLabel={`Streak: day ${status.day} of ${DAILY_STREAK_DAYS}`} style={{ flexDirection: 'row', gap: 4 }}>
        {DAILY_MINUTES.map((m, i) => (
          <View key={m} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < status.day ? c.accent : c.border }} />
        ))}
      </View>
      <Btn testID="claim-daily-reward" label={busy ? 'Collecting…' : 'Collect daily reward'}
        sub={`+${money(status.cash)} (${status.minutes} min of income)`} disabled={busy}
        onPress={() => { setBusy(true); void claimDailyReward().finally(() => setBusy(false)); }} />
    </Card>
  );
}
