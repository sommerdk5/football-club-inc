// L3 age profile card on Squad › Senior (round 3, flag squad.ageProfile). Collapsed by default to
// one 44 pt row; open, it lists retirements within 1, 3 and 5 Senior seasons (certain vs expected)
// and the rule from the engine config. Display only: ageProfile() reads the existing seniors.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Game } from '@/game/engine';
import { useColors } from '@/hooks/useColors';
import { Card, F, tap } from '@/components/ui';
import { InfoNote } from '@/components/league';
import { ageProfile, ageSummary, ageSummaryA11y, horizonLabel, rowA11y, rowText, ruleText } from '@/components/squadView/ageProfile';

/** Session memory only (no save field). */
let openInSession = false;

export function AgeProfileCard({ game }: { game: Game }) {
  const c = useColors();
  const [open, setOpen] = useState(openInSession);
  const a = ageProfile(game);
  if (a.seniors === 0) return null;
  const toggle = () => { tap(); openInSession = !open; setOpen(!open); };
  return (
    <Card>
      <Pressable testID="age-profile" accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={`Age profile, ${a.seniors} seniors. ${ageSummaryA11y(a)}.`}
        accessibilityHint={open ? 'Hides the age profile' : 'Shows retirements within 1, 3 and 5 seasons'}
        onPress={toggle} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: F.b, fontSize: 12, letterSpacing: 1.2, color: c.primary }}>AGE PROFILE · {a.seniors} SENIORS</Text>
          <Text style={{ fontFamily: F.s, fontSize: 13, color: c.foreground }}>{ageSummary(a)}</Text>
        </View>
        <Text style={{ fontFamily: F.b, fontSize: 16, color: c.mutedForeground }}>{open ? '▾' : '▸'}</Text>
      </Pressable>
      {open && (
        <View testID="age-profile-rows">
          {a.rows.map((r) => (
            <View key={r.seasons} testID={`age-row-${r.seasons}`} accessible accessibilityLabel={rowA11y(r)}
              style={{ minHeight: 44, justifyContent: 'center', borderTopWidth: 1, borderColor: c.border, paddingVertical: 4 }}>
              <View>
                <Text style={{ fontFamily: F.s, fontSize: 13, color: c.foreground }}>{horizonLabel(r.seasons)}</Text>
                <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{rowText(r)}</Text>
              </View>
            </View>
          ))}
          <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground, paddingTop: 6 }}>
            Ages: {a.under} under {a.fromAge} · {a.veterans} aged {a.fromAge}+{a.oldest !== null ? ` · oldest ${a.oldest}` : ''}
          </Text>
          <InfoNote testID="age-profile-info" label="How retirement works" text={ruleText(a)} />
        </View>
      )}
    </Card>
  );
}
