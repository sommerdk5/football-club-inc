import React from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { economy } from '@/game/engine';
import { money, useGame } from '@/context/GameContext';

export const F = {
  r: 'Inter_400Regular',
  m: 'Inter_500Medium',
  s: 'Inter_600SemiBold',
  b: 'Inter_700Bold',
};

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

export function Crest({ crest, primary, secondary, label, size = 44 }: { crest: string; primary: string; secondary: string; label: string; size?: number }) {
  const shape =
    crest === 'round' ? <Circle cx={50} cy={50} r={44} fill={primary} stroke={secondary} strokeWidth={8} /> :
    crest === 'diamond' ? <Path d="M50 4 L96 50 L50 96 L4 50 Z" fill={primary} stroke={secondary} strokeWidth={8} strokeLinejoin="round" /> :
    <Path d="M10 8 H90 V48 C90 74 70 88 50 96 C30 88 10 74 10 48 Z" fill={primary} stroke={secondary} strokeWidth={8} strokeLinejoin="round" />;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        {shape}
        <Rect x={22} y={44} width={56} height={6} fill={secondary} opacity={0.5} />
      </Svg>
      <Text style={{ color: secondary, fontFamily: F.b, fontSize: size * 0.24 }} numberOfLines={1}>{label.slice(0, 3)}</Text>
    </View>
  );
}

export function Screen({ title, children, scroll = true }: { title: string; children: React.ReactNode; scroll?: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { game, message } = useGame();
  const top = Platform.OS === 'web' ? 67 : insets.top;
  const bottom = (Platform.OS === 'web' ? 84 : insets.bottom + 60) + 24;
  const eco = game ? economy(game) : null;
  const header = (
    <View style={[s.header, { paddingTop: top + 8, backgroundColor: c.secondary }]}>
      <View style={s.row}>
        {game && <Crest crest={game.club.crest} primary={game.club.primary} secondary={game.club.secondary} label={game.club.shortName} size={40} />}
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[s.kicker, { color: c.accent }]}>{title.toUpperCase()}</Text>
          <Text style={[s.club, { color: c.secondaryForeground }]} numberOfLines={1}>{game?.club.name ?? 'Club Empire'}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[s.cash, { color: c.secondaryForeground }]} testID="cash">{money(game?.cash ?? 0)}</Text>
          {eco && <Text style={[s.net, { color: eco.net >= 0 ? '#8FE0A3' : '#FF9C8A' }]}>{eco.net >= 0 ? '+' : ''}{money(eco.net)}/min</Text>}
        </View>
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {header}
      {scroll ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom, gap: 14 }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : <View style={{ flex: 1 }}>{children}</View>}
      {message && (
        <View pointerEvents="none" style={[s.toast, { bottom, backgroundColor: c.foreground }]}>
          <Text style={{ color: c.background, fontFamily: F.m, fontSize: 14 }}>{message}</Text>
        </View>
      )}
    </View>
  );
}

export function Card({ children, style, title, right }: { children?: React.ReactNode; style?: ViewStyle; title?: string; right?: React.ReactNode }) {
  const c = useColors();
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: c.radius, borderWidth: 1, borderColor: c.border, padding: 14, gap: 10 }, style]}>
      {title && (
        <View style={s.row}>
          <Text style={[s.h, { color: c.foreground, flex: 1 }]}>{title}</Text>
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

export function Btn({ label, sub, onPress, disabled, reason, kind = 'primary', small, testID }: {
  label: string; sub?: string; onPress: () => void; disabled?: boolean; reason?: string; kind?: 'primary' | 'dark' | 'ghost' | 'danger' | 'gold'; small?: boolean; testID?: string;
}) {
  const c = useColors();
  const { notify } = useGame();
  const bg = { primary: c.primary, dark: c.secondary, ghost: c.muted, danger: c.destructive, gold: c.accent }[kind];
  const fg = kind === 'ghost' || kind === 'gold' ? c.foreground : c.primaryForeground;
  return (
    <Pressable
      testID={testID}
      onPress={() => { if (disabled) { if (reason) notify(reason); return; } tap(); onPress(); }}
      style={({ pressed }) => [{
        backgroundColor: bg, borderRadius: 999, paddingVertical: small ? 7 : 11, paddingHorizontal: small ? 12 : 16,
        alignItems: 'center', opacity: disabled ? 0.42 : 1, transform: [{ scale: pressed && !disabled ? 0.96 : 1 }],
      }]}
    >
      <Text style={{ color: fg, fontFamily: F.b, fontSize: small ? 13 : 15 }}>{label}</Text>
      {sub ? <Text style={{ color: fg, fontFamily: F.m, fontSize: 11, opacity: 0.85 }}>{sub}</Text> : null}
    </Pressable>
  );
}

export function Seg<T extends string | number>({ options, value, onChange, labels }: { options: readonly T[]; value: T; onChange: (v: T) => void; labels?: string[] }) {
  const c = useColors();
  return (
    <View style={[s.row, { backgroundColor: c.muted, borderRadius: 999, padding: 3 }]}>
      {options.map((o, i) => (
        <Pressable key={String(o)} onPress={() => { tap(); onChange(o); }} style={{ flex: 1, paddingVertical: 7, borderRadius: 999, backgroundColor: o === value ? c.secondary : 'transparent', alignItems: 'center' }}>
          <Text style={{ fontFamily: F.s, fontSize: 12, color: o === value ? c.secondaryForeground : c.mutedForeground }} numberOfLines={1}>{labels?.[i] ?? String(o)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, minWidth: 90 }}>
      <Text style={{ fontFamily: F.m, fontSize: 11, color: c.mutedForeground, letterSpacing: 0.6 }}>{label.toUpperCase()}</Text>
      <Text style={{ fontFamily: F.b, fontSize: 18, color: tone ?? c.foreground }}>{value}</Text>
    </View>
  );
}

export function Muted({ children }: { children: React.ReactNode }) {
  const c = useColors();
  return <Text style={{ fontFamily: F.r, fontSize: 13, color: c.mutedForeground, lineHeight: 19 }}>{children}</Text>;
}

export function Gate({ children }: { children: React.ReactNode }) {
  const c = useColors();
  const { status, error, retry } = useGame();
  if (status === 'ready') return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
      {status === 'loading' ? (
        <>
          <ActivityIndicator color={c.accent} />
          <Text style={{ color: c.secondaryForeground, fontFamily: F.s }}>Opening the gates</Text>
        </>
      ) : (
        <>
          <Text style={{ color: c.secondaryForeground, fontFamily: F.b, fontSize: 20, textAlign: 'center' }}>Your save could not be read</Text>
          <Text style={{ color: c.secondaryForeground, opacity: 0.75, fontFamily: F.r, textAlign: 'center' }}>It has not been changed or overwritten. {error}</Text>
          <Btn label="Try again" onPress={retry} kind="gold" testID="retry-load" />
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingBottom: 14, borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kicker: { fontFamily: F.b, fontSize: 11, letterSpacing: 1.6 },
  club: { fontFamily: F.b, fontSize: 19 },
  cash: { fontFamily: F.b, fontSize: 22, fontVariant: ['tabular-nums'] },
  net: { fontFamily: F.s, fontSize: 12 },
  h: { fontFamily: F.b, fontSize: 16 },
  toast: { position: 'absolute', alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, maxWidth: '90%' },
});
