import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import type { Game } from '@/game/engine';
import { Btn, Crest, F, tap } from '@/components/ui';
import { fs } from '@/components/typography';

const KIT = ['#E4482F', '#14213D', '#F4C430', '#3FA35B', '#4F7CFF', '#8C5CF0', '#FF8A3D', '#2BB3A8', '#FFFBF0', '#1B1B1F'];
// Spoken names for the kit swatches (VoiceOver would otherwise read nothing).
const KIT_NAMES: Record<string, string> = {
  '#E4482F': 'Red', '#14213D': 'Navy', '#F4C430': 'Yellow', '#3FA35B': 'Green', '#4F7CFF': 'Blue',
  '#8C5CF0': 'Purple', '#FF8A3D': 'Orange', '#2BB3A8': 'Teal', '#FFFBF0': 'White', '#1B1B1F': 'Black',
};
const CRESTS = ['shield', 'round', 'diamond'];

export function ClubForm({ initial, submitLabel, onSubmit, onSkip }: { initial: Game['club']; submitLabel: string; onSubmit: (c: Game['club']) => void; onSkip?: () => void }) {
  const c = useColors();
  const [name, setName] = useState(initial.name);
  const [shortName, setShort] = useState(initial.shortName);
  const [crest, setCrest] = useState(initial.crest);
  const [primary, setPrimary] = useState(initial.primary);
  const [secondary, setSecondary] = useState(initial.secondary);
  const valid = name.trim().length >= 2 && shortName.trim().length >= 2;
  const input = { backgroundColor: c.background, borderWidth: 1, borderColor: c.border, borderRadius: 12, padding: 12, fontFamily: F.s, fontSize: 16, color: c.foreground };
  const label = { fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.2, color: c.mutedForeground };
  const swatches = (val: string, set: (v: string) => void, id: string, group: string) => (
    <View accessibilityRole="radiogroup" accessibilityLabel={group} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {/* hitSlop 4 = half the 8pt gap: 38pt targets without neighbouring swatches overlapping. */}
      {KIT.map((k) => (
        <Pressable key={k} testID={`${id}-${k}`} accessibilityRole="radio" accessibilityLabel={`${group}: ${KIT_NAMES[k] ?? k}`}
          accessibilityState={{ selected: val === k, checked: val === k }} hitSlop={4} onPress={() => { tap(); set(k); }} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: k, borderWidth: val === k ? 3 : 1, borderColor: val === k ? c.primary : c.border }} />
      ))}
    </View>
  );
  return (
    <View style={{ gap: 12 }}>
      <View style={{ alignItems: 'center' }}>
        <Crest crest={crest} primary={primary} secondary={secondary} label={shortName || '?'} size={84} />
      </View>
      <Text style={label}>CLUB NAME</Text>
      <TextInput accessibilityLabel="Club name" value={name} onChangeText={setName} maxLength={28} style={input} placeholder="Riverside Rovers" placeholderTextColor={c.mutedForeground} testID="club-name" />
      <Text style={label}>SHORT NAME</Text>
      <TextInput accessibilityLabel="Short name" value={shortName} onChangeText={(t) => setShort(t.toUpperCase())} maxLength={4} autoCapitalize="characters" style={input} placeholder="RVR" placeholderTextColor={c.mutedForeground} testID="club-short" />
      <Text style={label}>CREST</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Crest" style={{ flexDirection: 'row', gap: 12 }}>
        {CRESTS.map((k) => (
          <Pressable key={k} accessibilityRole="radio" accessibilityLabel={`Crest: ${k}`}
            accessibilityState={{ selected: crest === k, checked: crest === k }} onPress={() => { tap(); setCrest(k); }} style={{ padding: 6, borderRadius: 14, borderWidth: 2, borderColor: crest === k ? c.primary : 'transparent' }} testID={`crest-${k}`}>
            <Crest crest={k} primary={primary} secondary={secondary} label={shortName || '?'} size={48} />
          </Pressable>
        ))}
      </View>
      <Text style={label}>PRIMARY COLOR</Text>
      {swatches(primary, setPrimary, 'primary', 'Primary color')}
      <Text style={label}>SECONDARY COLOR</Text>
      {swatches(secondary, setSecondary, 'secondary', 'Secondary color')}
      <Btn label={submitLabel} disabled={!valid} reason="Name and short name need at least 2 characters" testID="club-save"
        onPress={() => onSubmit({ ...initial, name: name.trim(), shortName: shortName.trim(), crest, primary, secondary })} />
      {onSkip && <Btn label="Skip, use default club" kind="ghost" onPress={onSkip} testID="club-skip" />}
    </View>
  );
}
