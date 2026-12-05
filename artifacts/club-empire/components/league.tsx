// Shared league UI pieces (L1-b, 04-ux-ui.md §10). Presentational only: every number comes
// from game/league/views.ts. Colour is never the only signal (W/D/L letters, ▲/▼ arrows,
// "W/O" text), every result/table row is one accessibility element, tap targets >= 44 pt.
import React, { memo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { seasonCaps } from '@/components/seasonText';
import { F, Btn, tap } from '@/components/ui';
import { DEPT_COLORS } from '@/components/Grounds';
import { useGameSelector } from '@/context/GameContext';
import { hudMatchday, type PlayoffView, type Res, type ResultRow as ResultRowData, type TableRow, type WalkoverRisk } from '@/game/league/views';
import { ordinal } from '@/game/engine';
import { fs } from '@/components/typography';

/** Chip text on W/D/L backgrounds; contrast measured in 12-l1b-ui-status.md (all >= 4.5:1). */
export const CHIP_TEXT = '#FFF8EC';

export function resColor(c: ReturnType<typeof useColors>, r: Res | 'F' | 'X') {
  return r === 'W' || r === 'X' ? c.turfDark : r === 'L' || r === 'F' ? c.destructive : c.mutedForeground;
}

/** W / D / L as letter + colour (never colour alone). */
export function ResChip({ res, size = 28 }: { res: Res | 'F' | 'X'; size?: number }) {
  const c = useColors();
  const letter = res === 'F' ? 'L' : res === 'X' ? 'W' : res;
  return (
    <View style={{ width: size, height: size, borderRadius: 8, backgroundColor: resColor(c, res), alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.b, fontSize: size * 0.46, color: CHIP_TEXT }}>{letter}</Text>
    </View>
  );
}

const FORM_WORD: Record<string, string> = { W: 'won', D: 'drew', L: 'lost', F: 'lost by walkover', X: 'won by walkover' };
/** Last results, newest right; one accessibility element ("Form: won, won, drew"). */
export function FormChips({ form, size = 20, empty = 'No matches yet' }: { form: string; size?: number; empty?: string }) {
  const c = useColors();
  if (!form) return <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{empty}</Text>;
  return (
    <View accessible accessibilityLabel={`Form: ${form.split('').map((x) => FORM_WORD[x] ?? x).join(', ')}`} style={{ flexDirection: 'row', gap: 4 }}>
      {form.split('').map((x, i) => <ResChip key={i} res={x as Res} size={size} />)}
    </View>
  );
}

/** Places moved: arrow + number (colour is decoration). */
export function Move({ move, onDark }: { move: number | null; onDark?: boolean }) {
  const c = useColors();
  if (move === null || move === 0) return <Text style={{ fontFamily: F.b, fontSize: 12, color: onDark ? '#FFF8ECB8' : c.mutedForeground }}>–</Text>;
  const up = move > 0;
  return <Text style={{ fontFamily: F.b, fontSize: 12, color: onDark ? (up ? c.mint : c.rose) : up ? c.turfDark : c.destructive }}>{up ? '▲' : '▼'}{Math.abs(move)}</Text>;
}

function Tag({ text }: { text: string }) {
  const c = useColors();
  const down = text === 'DROP' || text === 'RELEGATED';
  const up = text === 'UP' || text === 'PROMOTED';
  const gold = text === 'CHAMPIONS' || text === 'TOP';
  const bg = down ? c.coralSoft : up ? c.turfSoft : gold ? c.goldSoft : c.muted;
  const fg = down ? c.destructive : up ? c.primaryEdge : c.foreground; // primaryEdge on turfSoft 6.94:1
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1 }}>
      <Text style={{ fontFamily: F.b, fontSize: fs(10), letterSpacing: 0.6, color: fg }}>{down ? '▼ ' : up ? '▲ ' : ''}{text}</Text>
    </View>
  );
}

/** The team's role this season next to its permanent name: A / B / C (ladder letter) or Dev. */
export function RoleChip({ role, onDark }: { role: string | null; onDark?: boolean }) {
  const c = useColors();
  if (!role) return null;
  const dev = role === 'Dev';
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ backgroundColor: onDark ? c.card : dev ? c.muted : c.secondary, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
      <Text style={{ fontFamily: F.b, fontSize: fs(11), color: onDark ? c.foreground : dev ? c.foreground : c.accent }}>{role}</Text>
    </View>
  );
}

/** Ladder Playoff block (department card, team page): fixture if the season ended now,
 *  latest result with the score, cooldowns. One accessibility element per line. */
export function PlayoffLines({ fixture, last, cooldowns, testID }: { fixture: PlayoffView['fixture'] | string | null; last: { text: string; season: number } | null; cooldowns: { key: string; text: string }[]; testID?: string }) {
  const c = useColors();
  const cal = useFeatureFlag('calendar.clubCalendar'); // WP05 S6; OFF = RC text
  const line = (key: string, label: string, text: string, a11y: string) => (
    <View key={key} accessible accessibilityLabel={a11y} style={{ flexDirection: 'row', gap: 8, minHeight: 36, alignItems: 'center', borderTopWidth: 1, borderColor: c.border, paddingVertical: 4 }}>
      <Text style={{ width: 72, fontFamily: F.b, fontSize: fs(10), letterSpacing: 1, color: c.mutedForeground }}>{label}</Text>
      <Text style={{ flex: 1, fontFamily: F.m, fontSize: 13, lineHeight: 18, color: c.foreground }}>{text}</Text>
    </View>
  );
  const fx = typeof fixture === 'string' ? fixture : fixture?.text ?? null;
  return (
    <View testID={testID}>
      {fx && line('fx', 'FIXTURE', `${fx} · if the season ended now`, `Ladder Playoff fixture if the season ended now: ${fx}. One match at season end on neutral ground.`)}
      {last && line('last', seasonCaps(cal, last.season), last.text.replace(/^Ladder Playoff: /, ''), last.text)}
      {cooldowns.map((cd) => line(`cd-${cd.key}`, 'COOLDOWN', cd.text, cd.text))}
    </View>
  );
}

/** One result: 56 pt, the whole row is one button and one VoiceOver sentence. */
export const ResultRow = memo(function ResultRow({ r, showStripe = true }: { r: ResultRowData; showStripe?: boolean }) {
  const c = useColors();
  const open = () => { tap(); if (r.teamId > 0) router.push({ pathname: '/team/[id]', params: { id: String(r.teamId) } }); };
  return (
    <Pressable testID={`result-${r.key}`} accessibilityRole="button" accessibilityLabel={r.a11y} accessibilityHint="Opens team details" onPress={open}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 8, borderTopWidth: 1, borderColor: c.border, opacity: pressed ? 0.7 : 1 })}>
      {showStripe && <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: DEPT_COLORS[r.d] }} />}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground, flexShrink: 1 }} numberOfLines={1}>{r.display}</Text>
          <RoleChip role={r.role} />
          {r.tag && <Tag text={r.tag} />}
        </View>
        <Text style={{ fontFamily: F.r, fontSize: 13, color: c.mutedForeground }} numberOfLines={1}>
          {r.friendly ? 'Friendly' : r.development ? 'Development' : `Div ${r.div}`}{r.scored ? ` · ${r.home ? 'vs' : 'at'} ${r.opponent}` : ''}
        </Text>
        {r.walkover === 'conceded' && (
          <Text style={{ fontFamily: F.s, fontSize: 12, color: c.destructive }}>⚠ Walkover{r.short ? ` · only ${r.short.have} of ${r.short.need} players` : ''}</Text>
        )}
      </View>
      <View style={{ alignItems: 'center', minWidth: 36 }}>
        {r.scored && <Text style={{ fontFamily: F.b, fontSize: 17, color: c.foreground, fontVariant: ['tabular-nums'] }}>{r.gf}–{r.ga}</Text>}
        {r.walkover && <Text style={{ fontFamily: F.b, fontSize: fs(9), letterSpacing: 1, color: r.walkover === 'conceded' ? c.destructive : c.mutedForeground }}>W/O</Text>}
      </View>
      <ResChip res={r.res} />
      <View style={{ width: 38, alignItems: 'flex-end' }}>
        <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{r.pos ? ordinal(r.pos) : ''}</Text>
        {r.pos ? <Move move={r.news === 'final' ? null : r.move} /> : null}
      </View>
      <Text style={{ fontFamily: F.b, fontSize: 18, color: c.mutedForeground }}>›</Text>
    </Pressable>
  );
});

/** Folded departments: "● CHILDREN · 4 teams · 3W 1D" — one tap expands. 44 pt. */
export function SummaryRow({ d, label, title, s, onPress }: { d: number; label: string; title?: string; s: { teams: number; w: number; d: number; l: number; dev?: number }; onPress: () => void }) {
  const c = useColors();
  const parts = [s.w && `${s.w}W`, s.d && `${s.d}D`, s.l && `${s.l}L`].filter(Boolean).join(' ');
  const words = [s.w && `${s.w} won`, s.d && `${s.d} drew`, s.l && `${s.l} lost`].filter(Boolean).join(', ');
  return (
    <Pressable testID={`summary-${d}`} accessibilityRole="button" accessibilityState={{ expanded: false }}
      accessibilityLabel={`${label}: ${s.teams} ${title ? '' : 'more '}${s.teams === 1 ? 'team' : 'teams'}${s.dev ? `, ${s.dev} of them in the Development League` : ''}, ${words}`} accessibilityHint="Shows every result"
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: 1, borderColor: c.border, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 4, height: 24, borderRadius: 2, backgroundColor: DEPT_COLORS[d] }} />
      <Text style={{ flex: 1, fontFamily: F.s, fontSize: 13, color: c.foreground }}>{title ? `${title} · ` : '+'}{s.teams} {s.teams === 1 ? 'team' : 'teams'}{s.dev ? ` (${s.dev} Development)` : ''}{parts ? ` · ${parts}` : ''}</Text>
      <Text style={{ fontFamily: F.b, fontSize: 12, color: c.primary }}>Show all ›</Text>
    </Pressable>
  );
}

export function GroupHeader({ d, label }: { d: number; label: string }) {
  const c = useColors();
  return (
    <View accessibilityRole="header" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8, paddingBottom: 4 }}>
      <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: DEPT_COLORS[d], borderWidth: d === 4 ? 0 : 1, borderColor: '#14213D33' }} />
      <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.4, color: c.mutedForeground }}>{label.toUpperCase()}</Text>
    </View>
  );
}

/** W/D/L totals of a matchday: "4W 2D 2L" with letters. */
export function WdlCounts({ w, d, l }: { w: number; d: number; l: number }) {
  const c = useColors();
  return (
    <View accessible accessibilityLabel={`${w} won, ${d} drawn, ${l} lost`} style={{ flexDirection: 'row', gap: 4 }}>
      {([['W', w, c.turfDark], ['D', d, c.mutedForeground], ['L', l, c.destructive]] as const).map(([k, n, bg]) => (
        <View key={k} style={{ backgroundColor: bg, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 }}>
          <Text style={{ fontFamily: F.b, fontSize: 12, color: CHIP_TEXT }}>{n}{k}</Text>
        </View>
      ))}
    </View>
  );
}

/** Department filter chips: 36 pt + hitSlop = 44 pt; tabs for VoiceOver. */
export function DeptChips<T extends number | 'all'>({ chips, value, onChange }: { chips: { d: T; label: string; count: number }[]; value: T; onChange: (d: T) => void }) {
  const c = useColors();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
      {chips.map((ch) => {
        const on = ch.d === value;
        return (
          <Pressable key={String(ch.d)} testID={`chip-${ch.d}`} accessibilityRole="tab" accessibilityState={{ selected: on }}
            accessibilityLabel={`${ch.label}, ${ch.count} ${ch.count === 1 ? 'result' : 'results'}`} hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => { tap(); onChange(ch.d); }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: on ? c.secondary : c.muted }}>
            {ch.d !== 'all' && <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: DEPT_COLORS[ch.d as number] }} />}
            <Text style={{ fontFamily: F.s, fontSize: 13, color: on ? c.secondaryForeground : c.foreground }}>{ch.label}</Text>
            <Text style={{ fontFamily: F.b, fontSize: 12, color: on ? c.accent : c.mutedForeground }}>{ch.count}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** League table with zones: ▲ / ▼ beside the position + coloured edge + legend. */
export function LeagueTable({ rows, legend, compact }: { rows: TableRow[]; legend: { up: string; down: string } | null; compact?: boolean }) {
  const c = useColors();
  const cols = compact ? (['P', 'Pts'] as const) : (['P', 'W', 'D', 'L', 'GD', 'Pts'] as const);
  return (
    <View style={{ gap: 2 }}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ flexDirection: 'row', paddingHorizontal: 8 }}>
        <Text style={{ width: 34, fontFamily: F.b, fontSize: fs(10), color: c.mutedForeground }}>#</Text>
        <Text style={{ flex: 1, fontFamily: F.b, fontSize: fs(10), color: c.mutedForeground }}>Club</Text>
        {cols.map((h) => <Text key={h} style={{ width: h === 'GD' || h === 'Pts' ? 30 : 24, textAlign: 'center', fontFamily: F.b, fontSize: fs(10), color: c.mutedForeground }}>{h}</Text>)}
      </View>
      {rows.map((r) => {
        const vals: Record<string, number | string> = { P: r.p, W: r.w, D: r.d, L: r.l, GD: r.gf - r.ga > 0 ? `+${r.gf - r.ga}` : r.gf - r.ga, Pts: r.pts };
        return (
          <View key={`${r.pos}:${r.name}`} accessible accessibilityLabel={r.a11y}
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 8, borderRadius: 10, backgroundColor: r.own ? c.goldSoft : 'transparent', borderLeftWidth: 3, borderLeftColor: r.zone === 'up' ? c.turfDark : r.zone === 'down' ? c.destructive : 'transparent' }}>
            <View style={{ width: 34, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{r.pos}</Text>
              {r.zone && <Text style={{ fontFamily: F.b, fontSize: fs(10), color: r.zone === 'up' ? c.primaryEdge : c.destructive }}>{r.zone === 'up' ? '▲' : '▼'}</Text>}
            </View>
            <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: r.color }} />
              <Text style={{ flex: 1, flexShrink: 1, fontFamily: r.own ? F.b : F.m, fontSize: 13, color: c.foreground }} numberOfLines={1}>{r.name}</Text>
            </View>
            {cols.map((h) => (
              <Text key={h} style={{ width: h === 'GD' || h === 'Pts' ? 30 : 24, textAlign: 'center', fontFamily: h === 'Pts' ? F.b : F.m, fontSize: 12, color: c.foreground, fontVariant: ['tabular-nums'] }}>{vals[h]}</Text>
            ))}
          </View>
        );
      })}
      {legend && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingTop: 4 }}>
          <Text style={{ fontFamily: F.m, fontSize: fs(11), color: c.mutedForeground }}><Text style={{ color: c.turfDark }}>▲</Text> {legend.up}</Text>
          <Text style={{ fontFamily: F.m, fontSize: fs(11), color: c.mutedForeground }}><Text style={{ color: c.destructive }}>▼</Text> {legend.down}</Text>
        </View>
      )}
    </View>
  );
}

/** Red warning card before the damage (U4). Green primary action, grey secondary. */
export function WalkoverWarning({ risk, onPromote, promoteLabel }: { risk: WalkoverRisk; onPromote?: () => void; promoteLabel?: string }) {
  const c = useColors();
  return (
    <View accessible={false} style={{ backgroundColor: c.coralSoft, borderRadius: 18, borderWidth: 1.5, borderColor: c.destructive, borderBottomWidth: 3, padding: 14, gap: 8 }}>
      <View accessible accessibilityRole="alert" accessibilityLabel={`Walkover risk. ${risk.name} has only ${risk.have} of ${risk.need} players. If still short at kick-off it loses 0 to 3 by walkover.`} style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.4, color: c.destructive }}>⚠ WALKOVER RISK · {risk.name.toUpperCase()}</Text>
          <Text style={{ fontFamily: F.b, fontSize: 20, color: c.destructive }}>{risk.have}/{risk.need}</Text>
        </View>
        <Text style={{ fontFamily: F.b, fontSize: 16, color: c.foreground }}>Only {risk.have} of {risk.need} players</Text>
        <Text style={{ fontFamily: F.r, fontSize: 13, lineHeight: 19, color: c.foreground }}>If {risk.name} is still short at kick-off it loses 0–3 by walkover. No fines, the result just counts.</Text>
      </View>
      {onPromote && <Btn small testID={`walkover-fix-${risk.teamId}`} label={promoteLabel ?? 'Fill the squad'} onPress={onPromote} />}
    </View>
  );
}

/** The ONLY league component that follows the 1 s tick (HUD pill text + progress). */
export function MatchdayClockText({ color }: { color: string }) {
  const v = useGameSelector((g) => hudMatchday(g).value);
  return <Text style={{ fontFamily: F.b, fontSize: 13, color, fontVariant: ['tabular-nums'] }}>{v}</Text>;
}
