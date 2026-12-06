// Shared league UI pieces (L1-b, 04-ux-ui.md §10). Presentational only: every number comes
// from game/league/views.ts. Colour is never the only signal (W/D/L letters, ▲/▼ arrows,
// "W/O" text), every result/table row is one accessibility element, tap targets >= 44 pt.
import React, { memo, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { seasonCaps } from '@/components/seasonText';
import { F, Btn, tap } from '@/components/ui';
import { DEPT_COLORS } from '@/components/Grounds';
import { useGameSelector } from '@/context/GameContext';
import { hudMatchday, slotName, type PlayoffView, type Res, type ResultRow as ResultRowData, type TableRow, type WalkoverRisk } from '@/game/league/views';
import { ordinal } from '@/game/engine';
import { fs } from '@/components/typography';
import { PLAYOFF_LABELS, plainLeague } from '@/components/leagueCopy';
import { devChipText, fitName, NAME_ROOM, NAME_SCALE_CAP, nameScale, tableLayout } from '@/components/nameFit';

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
export function RoleChip({ role, onDark, slot }: { role: string | null; onDark?: boolean; slot?: string }) {
  const c = useColors();
  const nameFit = useFeatureFlag('ui.nameFit'); // TF-A-06: Development teams show their letter ("D · Dev"); OFF = RC "Dev"
  if (!role) return null;
  const dev = role === 'Dev';
  const text = nameFit && dev && slot ? devChipText(slot) : role;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ backgroundColor: onDark ? c.card : dev ? c.muted : c.secondary, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
      <Text style={{ fontFamily: F.b, fontSize: fs(11), color: onDark ? c.foreground : dev ? c.foreground : c.accent }}>{text}</Text>
    </View>
  );
}

/** Ladder Playoff block (department card, team page): fixture if the season ended now,
 *  latest result with the score, cooldowns. One accessibility element per line. */
export function PlayoffLines({ fixture, last, cooldowns, testID }: { fixture: PlayoffView['fixture'] | string | null; last: { text: string; season: number } | null; cooldowns: { key: string; text: string }[]; testID?: string }) {
  const c = useColors();
  const cal = useFeatureFlag('calendar.clubCalendar'); // WP05 S6; OFF = RC text
  const simple = useFeatureFlag('league.simplified'); // F4: stacked labels, plain words; OFF = RC
  if (simple) return <PlayoffLinesPlain fixture={fixture} last={last} cooldowns={cooldowns} testID={testID} cal={cal} />;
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

/** F4 (league.simplified): label on its own line above the text, so a label never breaks inside
 *  a word (RC "COOLDOW / N" in the 72 pt column), and plain words instead of "Ladder Playoff". */
function PlayoffLinesPlain({ fixture, last, cooldowns, testID, cal }: { fixture: PlayoffView['fixture'] | string | null; last: { text: string; season: number } | null; cooldowns: { key: string; text: string }[]; testID?: string; cal: boolean }) {
  const c = useColors();
  const line = (key: string, label: string, text: string, a11y: string) => (
    <View key={key} testID={testID ? `${testID}-${key}` : undefined} accessible accessibilityLabel={a11y} style={{ gap: 2, minHeight: 44, justifyContent: 'center', borderTopWidth: 1, borderColor: c.border, paddingVertical: 6 }}>
      <Text style={{ fontFamily: F.b, fontSize: 12, letterSpacing: 1, color: c.mutedForeground }}>{label}</Text>
      <Text style={{ fontFamily: F.m, fontSize: 13, lineHeight: 18, color: c.foreground }}>{text}</Text>
    </View>
  );
  const fx = typeof fixture === 'string' ? fixture : fixture?.text ?? null;
  return (
    <View testID={testID}>
      {fx && line('fx', PLAYOFF_LABELS.fixture, plainLeague(fx), `League spot playoff if the season ended now: ${plainLeague(fx)}. One match at season end on neutral ground.`)}
      {last && line('last', `${PLAYOFF_LABELS.last} · ${seasonCaps(cal, last.season)}`, plainLeague(last.text.replace(/^Ladder Playoff: /, '')), plainLeague(last.text))}
      {cooldowns.map((cd) => line(`cd-${cd.key}`, PLAYOFF_LABELS.wait, plainLeague(cd.text), plainLeague(cd.text)))}
    </View>
  );
}

/** F4: a one-line "How it works" tap that shows an explanation instead of a paragraph. 44 pt. */
export function InfoNote({ text, label = 'How it works', testID, onDark }: { text: string; label?: string; testID?: string; onDark?: boolean }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const tint = onDark ? c.accent : c.primary;
  return (
    <View>
      <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={label}
        accessibilityHint={open ? 'Hides the explanation' : 'Shows a short explanation'} onPress={() => { tap(); setOpen(!open); }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, opacity: pressed ? 0.7 : 1 })}>
        <Text style={{ fontFamily: F.b, fontSize: 14, color: tint }}>ⓘ</Text>
        <Text style={{ fontFamily: F.s, fontSize: 13, color: tint }}>{label}</Text>
        <Text style={{ fontFamily: F.b, fontSize: 12, color: tint }}>{open ? '▾' : '▸'}</Text>
      </Pressable>
      {open && <Text testID={testID ? `${testID}-text` : undefined} style={{ fontFamily: F.r, fontSize: 13, lineHeight: 19, color: onDark ? c.secondaryForeground : c.mutedForeground }}>{text}</Text>}
    </View>
  );
}

/** One result: 56 pt, the whole row is one button and one VoiceOver sentence. */
export const ResultRow = memo(function ResultRow({ r, showStripe = true }: { r: ResultRowData; showStripe?: boolean }) {
  const c = useColors();
  const simple = useFeatureFlag('league.simplified'); // F4: no "W/O" abbreviation; OFF = RC
  const nameFit = useFeatureFlag('ui.nameFit'); // TF-A-06: two lines instead of an ellipsis; OFF = RC
  const win = useWindowDimensions();
  // Beside the score in up to 3 lines; where a single word cannot fit there (iPhone SE with large
  // text) the name gets its own line above the result.
  const inline = nameFit ? fitName(r.display, 15, NAME_ROOM.result(win.width, r.role === 'Dev'), nameScale(win.fontScale), 3) : null;
  const above = inline && !inline.fits;
  const fit = above ? fitName(r.display, 15, NAME_ROOM.resultAbove(win.width), nameScale(win.fontScale)) : inline;
  const open = () => { tap(); if (r.teamId > 0) router.push({ pathname: '/team/[id]', params: { id: String(r.teamId) } }); };
  const nameText = <Text maxFontSizeMultiplier={fit ? NAME_SCALE_CAP : undefined} style={{ fontFamily: F.b, fontSize: fit ? fit.size : 15, color: c.foreground, flexShrink: 1 }} numberOfLines={fit ? 3 : 1}>{r.display}</Text>;
  const row = (pressed: boolean): ViewStyle => (above
    ? { gap: 4, minHeight: 56, paddingVertical: 8, borderTopWidth: 1, borderColor: c.border, opacity: pressed ? 0.7 : 1 }
    : { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 8, borderTopWidth: 1, borderColor: c.border, opacity: pressed ? 0.7 : 1 });
  const body = (
    <>
      {showStripe && <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: DEPT_COLORS[r.d] }} />}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {!above && nameText}
          <RoleChip role={r.role} slot={slotName(r)} />
          {r.tag && <Tag text={r.tag} />}
        </View>
        <Text style={{ fontFamily: F.r, fontSize: 13, color: c.mutedForeground }} numberOfLines={nameFit ? 2 : 1}>
          {r.friendly ? 'Friendly' : r.development ? 'Development' : `Div ${r.div}`}{r.scored ? ` · ${r.home ? 'vs' : 'at'} ${r.opponent}` : ''}
        </Text>
        {r.walkover === 'conceded' && (
          <Text style={{ fontFamily: F.s, fontSize: 12, color: c.destructive }}>{simple ? `⚠ Lost by walkover${r.short ? `: only ${r.short.have} of ${r.short.need} players` : ''}` : `⚠ Walkover${r.short ? ` · only ${r.short.have} of ${r.short.need} players` : ''}`}</Text>
        )}
        {simple && r.walkover && r.walkover !== 'conceded' && (
          <Text style={{ fontFamily: F.s, fontSize: 12, color: c.mutedForeground }}>Won by walkover: the other side was short of players</Text>
        )}
      </View>
      <View style={{ alignItems: 'center', minWidth: 36 }}>
        {r.scored && <Text style={{ fontFamily: F.b, fontSize: 17, color: c.foreground, fontVariant: ['tabular-nums'] }}>{r.gf}–{r.ga}</Text>}
        {r.walkover && !simple && <Text style={{ fontFamily: F.b, fontSize: fs(9), letterSpacing: 1, color: r.walkover === 'conceded' ? c.destructive : c.mutedForeground }}>W/O</Text>}
      </View>
      <ResChip res={r.res} />
      <View style={{ width: 38, alignItems: 'flex-end' }}>
        <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{r.pos ? ordinal(r.pos) : ''}</Text>
        {r.pos ? <Move move={r.news === 'final' ? null : r.move} /> : null}
      </View>
      <Text style={{ fontFamily: F.b, fontSize: 18, color: c.mutedForeground }}>›</Text>
    </>
  );
  return (
    <Pressable testID={`result-${r.key}`} accessibilityRole="button" accessibilityLabel={nameFit && r.role === 'Dev' ? `${slotName(r)}, Development League. ${r.a11y}` : r.a11y} accessibilityHint="Opens team details" onPress={open}
      style={({ pressed }) => row(pressed)}>
      {above ? <>{nameText}<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{body}</View></> : body}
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
export function DeptChips<T extends number | 'all'>({ chips, value, onChange }: { chips: { d: T; label: string; count: number; a11y?: string }[]; value: T; onChange: (d: T) => void }) {
  const c = useColors();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
      {chips.map((ch) => {
        const on = ch.d === value;
        return (
          <Pressable key={String(ch.d)} testID={`chip-${ch.d}`} accessibilityRole="tab" accessibilityState={{ selected: on }}
            accessibilityLabel={ch.a11y ?? `${ch.label}, ${ch.count} ${ch.count === 1 ? 'result' : 'results'}`} hitSlop={{ top: 4, bottom: 4 }}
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
  const nameFit = useFeatureFlag('ui.nameFit'); // TF-A-06: long club names on two lines; OFF = RC ellipsis
  const win = useWindowDimensions();
  const cols = compact ? (['P', 'Pts'] as const) : (['P', 'W', 'D', 'L', 'GD', 'Pts'] as const);
  // TF-A-06: names beside the numbers (up to 2 lines, >= 12 pt) or, where that cannot fit whole
  // words (iPhone SE full table, large text), on their own line above the numbers.
  const scale = nameScale(win.fontScale);
  const layout = nameFit ? tableLayout(rows.map((r) => r.name), win.width, scale, !!compact) : null;
  const nameSize = (name: string) => fitName(name, 13, layout === 'stacked' ? NAME_ROOM.tableStacked(win.width) : NAME_ROOM.table(win.width, !!compact), scale).size;
  return (
    <View style={{ gap: 2 }}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ flexDirection: 'row', paddingHorizontal: 8 }}>
        <Text style={{ width: 34, fontFamily: F.b, fontSize: fs(10), color: c.mutedForeground }}>#</Text>
        <Text style={{ flex: 1, fontFamily: F.b, fontSize: fs(10), color: c.mutedForeground }}>Club</Text>
        {layout !== 'stacked' && cols.map((h) => <Text key={h} style={{ width: h === 'GD' || h === 'Pts' ? 30 : 24, textAlign: 'center', fontFamily: F.b, fontSize: fs(10), color: c.mutedForeground }}>{h}</Text>)}
      </View>
      {rows.map((r) => {
        const vals: Record<string, number | string> = { P: r.p, W: r.w, D: r.d, L: r.l, GD: r.gf - r.ga > 0 ? `+${r.gf - r.ga}` : r.gf - r.ga, Pts: r.pts };
        if (layout) {
          const nums = cols.map((h) => (
            <Text key={h} style={{ width: h === 'GD' || h === 'Pts' ? 30 : 24, textAlign: 'center', fontFamily: h === 'Pts' ? F.b : F.m, fontSize: 12, color: c.foreground, fontVariant: ['tabular-nums'] }}>{vals[h]}</Text>
          ));
          const rowStyle = { paddingVertical: 7, paddingHorizontal: 8, borderRadius: 10, backgroundColor: r.own ? c.goldSoft : 'transparent', borderLeftWidth: 3, borderLeftColor: r.zone === 'up' ? c.turfDark : r.zone === 'down' ? c.destructive : 'transparent' } as const;
          const pos = (
            <View style={{ width: 34, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{r.pos}</Text>
              {r.zone && <Text style={{ fontFamily: F.b, fontSize: fs(10), color: r.zone === 'up' ? c.primaryEdge : c.destructive }}>{r.zone === 'up' ? '▲' : '▼'}</Text>}
            </View>
          );
          const name = (
            <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: r.color }} />
              <Text maxFontSizeMultiplier={NAME_SCALE_CAP} style={{ flex: 1, flexShrink: 1, fontFamily: r.own ? F.b : F.m, fontSize: nameSize(r.name), color: c.foreground }} numberOfLines={2}>{r.name}</Text>
            </View>
          );
          if (layout === 'stacked') {
            return (
              <View key={`${r.pos}:${r.name}`} accessible accessibilityLabel={r.a11y} style={[rowStyle, { gap: 2 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>{pos}{name}</View>
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 2 }}>
                  {cols.map((h) => <Text key={h} style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{h} <Text style={{ fontFamily: h === 'Pts' ? F.b : F.m, color: c.foreground, fontVariant: ['tabular-nums'] }}>{vals[h]}</Text>{'  '}</Text>)}
                </View>
              </View>
            );
          }
          return (
            <View key={`${r.pos}:${r.name}`} accessible accessibilityLabel={r.a11y} style={[rowStyle, { flexDirection: 'row', alignItems: 'center' }]}>
              {pos}
              {name}
              {nums}
            </View>
          );
        }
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
