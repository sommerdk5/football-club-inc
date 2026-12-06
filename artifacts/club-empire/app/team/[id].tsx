// Team page (L1-b, 04-ux-ui.md §4.4): one stack screen for every club team, opened from the
// hub, the department page and the banner. Thin: everything comes from teamDetail().
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ordinal } from '@/game/engine';
import { PauseWhenBlurred, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { WinChanceTier } from '@/components/WinChanceTier';
import { seasonAbbr, seasonCaps, seasonWord } from '@/components/seasonText';
import { Btn, Card, F, Muted, Seg } from '@/components/ui';
import { DEPT_COLORS } from '@/components/Grounds';
import { FormChips, InfoNote, LeagueTable, PlayoffLines, ResChip, RoleChip } from '@/components/league';
import { INFO, PLAYOFF_TITLE, SEASON_COL, plainLeague } from '@/components/leagueCopy';
import { teamA11yName, teamShortTitle } from '@/components/nameFit';
import { DEPARTMENTS } from '@/game/config';
import { teamDetail } from '@/game/league/views';
import { fs } from '@/components/typography';

export default function TeamRoute() {
  return <PauseWhenBlurred><TeamScreen /></PauseWhenBlurred>;
}

function TeamScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const [tab, setTab] = useState<'table' | 'results' | 'history'>('table');
  const tiers = useFeatureFlag('ui.winChanceTiers'); // A-DS-30/31; OFF = RC percentage
  const cal = useFeatureFlag('calendar.clubCalendar'); // WP05 S5/S6; OFF = RC season text
  const walkovers = useFeatureFlag('fix.matchCounters'); // WP05 A-FIX-12
  const simple = useFeatureFlag('league.simplified'); // F4: plain words, no clipped season column; OFF = RC
  const nameFit = useFeatureFlag('ui.nameFit'); // TF-A-06: short stack title, full name in the card; OFF = RC
  const t = teamDetail(game, Number(id));
  // TF-A-06: the stack header truncates long names, so it shows the short title ("Youth A", a
  // Development team "Youth D"); the card below names the team in full.
  const shortTitle = t ? teamShortTitle(t.slot) : 'Team';
  // F4: a 54 pt season column with one line ("S120" no longer breaks); RC 34 pt.
  const seasonCol = simple ? { width: SEASON_COL } : { width: 34 };
  const header = { title: nameFit ? shortTitle : t?.display ?? 'Team', headerStyle: { backgroundColor: c.secondary }, headerTintColor: c.secondaryForeground, headerTitleStyle: { fontFamily: F.b } };
  if (!t) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: 14 }}>
        <Stack.Screen options={header} />
        <Card><Muted>This team no longer exists. Its trophies stay in the cabinet.</Muted></Card>
      </View>
    );
  }
  const stat = (label: string, value: string, a11y?: string) => (
    <View accessible accessibilityLabel={a11y ?? `${label} ${value}`} style={{ backgroundColor: c.navySoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
      <Text style={{ fontFamily: F.b, fontSize: fs(11), color: c.secondaryForeground }}><Text style={{ color: c.accent }}>{label} </Text>{value}</Text>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={header} />
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 40, gap: 12 }}>
        <Card style={{ backgroundColor: c.secondary, borderColor: c.navySoft }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 4, borderRadius: 2, backgroundColor: DEPT_COLORS[t.d] === '#14213D' ? c.accent : DEPT_COLORS[t.d] }} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.4, color: c.accent }}>
                {t.league.toUpperCase()} · {t.format}{t.div ? ` · DIVISION ${t.div}` : ''} · {seasonCaps(cal, t.season)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                <Text testID="team-name" accessibilityRole="header" accessibilityLabel={nameFit && t.role ? teamA11yName(t.name, t.slot, t.role === 'Dev') : t.role ? `${t.name}, ${t.role === 'Dev' ? 'Development League team' : `role ${t.slot}`}` : t.name}
                  style={{ flex: 1, fontFamily: F.b, fontSize: 24, lineHeight: 29, color: c.secondaryForeground }}>{t.name}</Text>
                {t.pos && <Text style={{ fontFamily: F.b, fontSize: 22, color: c.accent }}>{ordinal(t.pos)}</Text>}
              </View>
              {t.role && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <RoleChip role={t.role} slot={t.slot} onDark />
                  <Text style={{ fontFamily: F.s, fontSize: 12, color: c.secondaryForeground, opacity: 0.85 }}>{t.role === 'Dev' ? (nameFit ? `Plays as ${t.slot} in the Development League this season` : 'Development League this season') : `Plays as ${t.slot} this season`}</Text>
                </View>
              )}
              {t.playoff?.cooldown && (
                <Text testID="team-cooldown" style={{ fontFamily: F.s, fontSize: 12, color: c.rose }}>⏳ {simple ? PLAYOFF_TITLE : 'Ladder Playoff'}: {t.playoff.cooldown.charAt(0).toLowerCase()}{simple ? t.playoff.cooldown.slice(1).replace('challenge again', 'try again') : t.playoff.cooldown.slice(1)}</Text>
              )}
              {t.formerly && (
                <Text accessibilityLabel={`${t.formerly}. Letters follow the standing each season.`} style={{ fontFamily: F.s, fontSize: 12, color: c.accent }}>↺ {t.formerly} · letters follow the standing</Text>
              )}
              <Text style={{ fontFamily: F.m, fontSize: 13, color: c.secondaryForeground, opacity: 0.85 }}>
                {t.registered ? `${t.pts} pts · ${t.played} played · ${t.toPlay} to play` : t.status}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontFamily: F.m, fontSize: 12, color: c.secondaryForeground, opacity: 0.85 }}>Form</Text>
                <View style={{ backgroundColor: c.card, borderRadius: 8, padding: 3 }}><FormChips form={t.form} size={20} /></View>
              </View>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {t.strength !== null
              ? stat('STRENGTH', `${t.strength.toFixed(1)}${t.divAvg !== null ? ` · Division avg ${t.divAvg.toFixed(1)}` : ''}`,
                `Strength ${t.strength.toFixed(1)}${t.divAvg !== null ? `, division average ${t.divAvg.toFixed(1)}` : ''}`)
              : stat('STRENGTH', 'short of players')}
            {stat('PLAYERS', `${t.roster}/${t.need}`, `${t.roster} of ${t.need} players needed`)}
            {t.totals.titles > 0 && stat('TITLES', String(t.totals.titles))}
          </View>
          {t.ambition && (
            <Text accessibilityLabel={`Next ambition: ${t.ambition}`} style={{ fontFamily: F.s, fontSize: 13, color: c.secondaryForeground }}>
              <Text style={{ color: c.accent }}>{simple ? 'NEXT GOAL ' : 'NEXT AMBITION '}</Text>{simple ? plainLeague(t.ambition) : t.ambition}
            </Text>
          )}
          {t.roster < t.need && (
            <Text accessibilityRole="alert" style={{ fontFamily: F.s, fontSize: 13, color: c.rose }}>⚠ Only {t.roster} of {t.need} players{t.registered ? ' – next match is a walkover' : ''}</Text>
          )}
          <Btn small kind="gold" testID="team-to-squad" label={`${t.senior ? 'Senior' : DEPARTMENTS[t.d]} squad ›`}
            onPress={() => router.push({ pathname: '/squad', params: { department: String(t.d) } })} />
        </Card>

        {t.next && (
          <Card kicker={`Next up · round ${t.next.round}`} title={`${t.next.home ? 'vs' : 'at'} ${t.next.opponent}`}
            right={t.next.walkover ? <Text style={{ fontFamily: F.b, color: c.destructive }}>{simple ? 'Walkover risk' : 'W/O risk'}</Text>
              : t.next.winPct !== null ? tiers ? <WinChanceTier p={t.next.winPct} /> : <Text accessibilityLabel={`Win chance ${Math.round(t.next.winPct * 100)} percent`} style={{ fontFamily: F.b, fontSize: 18, color: c.turfDark }}>{Math.round(t.next.winPct * 100)}%</Text> : undefined}>
            <Muted>{t.next.walkover ? 'Not enough players: this match is lost 0–3 by walkover unless the squad is filled first.' : 'Win chance from both sides’ strength. The best players play automatically.'}</Muted>
          </Card>
        )}

        {t.playoff && (t.playoff.fixture || t.playoff.result) && (
          <Card kicker="Season end" title={simple ? PLAYOFF_TITLE : 'Ladder Playoff'}>
            <PlayoffLines testID="team-playoff" fixture={t.playoff.fixture} last={t.playoff.result} cooldowns={[]} />
            {simple
              ? <InfoNote testID="team-playoff-info" text={`${INFO.playoff} A draw goes to penalties.`} />
              : <Muted>One match on neutral ground (a draw goes to penalties). The winner holds the ladder place next season.</Muted>}
          </Card>
        )}

        <Seg testID="team-tab" options={['table', 'results', 'history'] as const} value={tab} onChange={setTab} labels={['Table', 'Results', 'History']} />

        {tab === 'table' && (
          <Card kicker={t.div ? `Division ${t.div}${t.registered && t.played ? ` · after ${t.played} ${t.played === 1 ? 'match' : 'matches'}` : ''}` : undefined} title="League table">
            {t.table.length ? <LeagueTable rows={t.table} legend={t.legend} /> : <Muted>{t.status}</Muted>}
          </Card>
        )}

        {tab === 'results' && (
          <Card kicker="Recent" title="Results">
            {t.recent.length === 0 ? <Muted>{t.div === 0 && t.form ? `${t.name} plays the Development League: its form above shows the latest results (scores from earlier versions were not kept).` : 'No matches yet.'}</Muted> : t.recent.map((r) => (
              <View key={r.key} accessible accessibilityLabel={r.a11y} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: 1, borderColor: c.border }}>
                <ResChip res={r.res} />
                <Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground, fontVariant: ['tabular-nums'] }}>{r.score}</Text>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontFamily: F.m, fontSize: 13, color: c.foreground }} numberOfLines={nameFit ? 2 : 1}>{r.home ? 'vs' : 'at'} {r.opponent}</Text>
                  {r.walkover && <Text style={{ fontFamily: F.s, fontSize: fs(11), color: r.res === 'L' ? c.destructive : c.mutedForeground }}>{simple ? (r.res === 'L' ? 'Lost by walkover (too few players)' : 'Won by walkover') : 'W/O · walkover'}</Text>}
                </View>
                <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{r.label}</Text>
              </View>
            ))}
          </Card>
        )}

        {tab === 'history' && t.honours.length > 0 && (
          <Card kicker="Honours" title={`${t.honours.length} ${t.honours.length === 1 ? 'honour' : 'honours'}`}>
            {t.honours.slice(0, 10).map((h) => (
              <View key={h.key} testID={`honour-${h.key}`} accessible accessibilityLabel={`${seasonWord(cal, h.season)}. ${simple ? plainLeague(h.text) : h.text}.`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 }}>
                <Text numberOfLines={simple ? 1 : undefined} maxFontSizeMultiplier={simple ? 1.3 : undefined} style={[seasonCol, { fontFamily: F.b, color: c.foreground }]}>{seasonAbbr(cal, h.season)}</Text>
                <View style={{ backgroundColor: h.tone === 'up' ? c.turfSoft : h.tone === 'down' ? c.coralSoft : c.goldSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, flexShrink: 1,
                  borderWidth: h.tone === 'blocked' ? 1 : 0, borderColor: c.destructive, borderStyle: 'dashed' }}>
                  <Text style={{ fontFamily: F.b, fontSize: 12, color: h.tone === 'up' ? c.primaryEdge : h.tone === 'down' ? c.destructive : c.foreground }}>{h.tone === 'gold' || h.tone === 'blocked' ? '★ ' : h.tone === 'up' ? '▲ ' : '▼ '}{simple ? plainLeague(h.text) : h.text}</Text>
                </View>
              </View>
            ))}
          </Card>
        )}
        {tab === 'history' && t.events.length > 0 && (
          <Card kicker="Season changes" title="What changed and why">
            {t.events.slice(0, 8).map((e) => (
              <View key={e.key} accessible accessibilityLabel={`${seasonWord(cal, e.season)}. ${e.text}.`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 }}>
                <Text numberOfLines={simple ? 1 : undefined} maxFontSizeMultiplier={simple ? 1.3 : undefined} style={[seasonCol, { fontFamily: F.b, color: c.foreground }]}>{seasonAbbr(cal, e.season)}</Text>
                <Text style={{ flex: 1, fontFamily: F.m, fontSize: 13, color: c.mutedForeground }}>{simple ? plainLeague(e.text) : e.text}</Text>
              </View>
            ))}
          </Card>
        )}
        {tab === 'history' && (
          <Card kicker="The long climb" title="Season history">
            {t.history.length === 0 ? <Muted>{seasonWord(cal, t.season)} is under way. Finished seasons land here.</Muted> : t.history.map((h) => (
              <View key={h.key} accessible accessibilityLabel={`${seasonWord(cal, h.season)}. ${h.text}${h.tag ? `. ${h.tag.replace(/[▲▼] /, '')}` : ''}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 }}>
                <Text numberOfLines={simple ? 1 : undefined} maxFontSizeMultiplier={simple ? 1.3 : undefined} style={[seasonCol, { fontFamily: F.b, color: c.foreground }]}>{seasonAbbr(cal, h.season)}</Text>
                <Text style={{ flex: 1, fontFamily: F.m, fontSize: 13, color: c.mutedForeground }}>{h.text}</Text>
                {h.tag && (
                  <View style={{ backgroundColor: h.tone === 'up' ? c.turfSoft : h.tone === 'down' ? c.coralSoft : c.goldSoft, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                    <Text style={{ fontFamily: F.b, fontSize: fs(11), color: h.tone === 'up' ? c.primaryEdge : h.tone === 'down' ? c.destructive : c.foreground }}>{h.tag}</Text>
                  </View>
                )}
              </View>
            ))}
            {!t.senior && t.totals.played > 0 && (
              <Muted>All time: {t.totals.played} matches · {t.totals.w}W {t.totals.d}D {t.totals.l}L{walkovers && t.totals.walkovers !== undefined ? ` · ${t.totals.walkovers} ${t.totals.walkovers === 1 ? 'walkover' : 'walkovers'}` : ''} · {t.totals.titles} titles · {t.totals.promotions} promotions · best Division {t.totals.bestDiv}</Muted>
            )}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}
