// League tab = the club's matchday hub (L1-b, 04-ux-ui.md §4.1–4.2, §4.6).
// Thin screen: every number comes from game/league/views.ts. The screen re-renders only on
// structural game changes (sameIgnoringTick); the countdown ring follows the tick on its own.
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { router, useLocalSearchParams } from 'expo-router';
import { leagueEligibility, ordinal } from '@/game/engine';
import { money, PauseWhenBlurred, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { shallowEqual } from '@/game/gameStore';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { seasonWord } from '@/components/seasonText';
import { leagueViewsFor } from '@/components/navShell';
import { hubSeasonLabels } from '@/game/calendar';
import { useSeasonKicker } from '@/hooks/useSeasonKicker';
import { Bar, Btn, Card, F, Muted, Screen, Seg } from '@/components/ui';
import { DeptChips, GroupHeader, InfoNote, LeagueTable, ResultRow, SummaryRow, WdlCounts } from '@/components/league';
import { INFO, PLAYOFF_TITLE, RESERVE_A11Y, RESERVE_TAG, heroLines, plainLeague } from '@/components/leagueCopy';
import { DEPT_COLORS } from '@/components/Grounds';
import { leagueHold } from '@/game/leagueStatus';
import {
  DEV_LABEL, departmentLeague, devKey, growTheMatchday, ladderPlayoffView, matchdayMoments, hubForGame, hudMatchday, tableWindow, teamIdOf, trophyCabinet, usableLeague, walkoverRisks,
  teamDetail, topScorers,
} from '@/game/league/views';
import { LEAGUE_CONFIG, rounds, YOUTH_DEPTS } from '@/game/league/config';
import { fs } from '@/components/typography';

function Ring({ frac, label, sub }: { frac: number; label: string; sub: string }) {
  const c = useColors();
  const R = 34, C = 2 * Math.PI * R;
  return (
    <View style={{ width: 84, height: 84, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={84} height={84} style={{ position: 'absolute' }}>
        <Circle cx={42} cy={42} r={R} stroke="#ffffff22" strokeWidth={7} fill="none" />
        <Circle cx={42} cy={42} r={R} stroke={c.accent} strokeWidth={7} fill="none" strokeLinecap="round"
          strokeDasharray={`${C}`} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 42 42)" />
      </Svg>
      <Text style={{ fontFamily: F.b, fontSize: 17, color: c.secondaryForeground, fontVariant: ['tabular-nums'] }}>{label}</Text>
      <Text style={{ fontFamily: F.m, fontSize: fs(9), letterSpacing: 1, color: c.accent }}>{sub}</Text>
    </View>
  );
}

/** Kick-off ring: the only part of the hub that follows the tick. */
function MatchdayRing() {
  // Round 3 C3 (ui.hudUnified, track A1): the HUD matchday strip already shows this clock; OFF = unchanged.
  const unified = useFeatureFlag('ui.hudUnified');
  const { frac, value, waiting, a11y } = useGameSelector(hudMatchday, shallowEqual);
  if (unified) return null;
  return (
    <View accessible accessibilityLabel={a11y}>
      <Ring frac={frac} label={value} sub={waiting ? 'PLAYERS' : 'KICK-OFF'} />
    </View>
  );
}
function ClockText() {
  return <>{useGameSelector((g) => hudMatchday(g).value)}</>;
}

export default function LeagueRoute() {
  return <PauseWhenBlurred><LeagueScreen /></PauseWhenBlurred>;
}

type HubTab = 'matchday' | 'trophies';

function LeagueScreen() {
  const params = useLocalSearchParams<{ view?: string; md?: string }>();
  const [view, setView] = useState<HubTab>(params.view === 'trophies' ? 'trophies' : 'matchday');
  // The banner's "All results" opens this tab on Matchday.
  useEffect(() => { if (params.view === 'matchday' || params.view === 'trophies') setView(params.view); }, [params.view, params.md]);
  // WP14a (history.hub ON): Trophies lives in History, League shows Matchday only (A-NAV-03).
  const historyHub = useFeatureFlag('history.hub');
  if (!leagueViewsFor(historyHub).includes('trophies')) return <Screen title="League"><MatchdayHub /></Screen>;
  // Ads: browsing the hub never touches ad pacing. Only the transient matchday banner defers
  // an interstitial (InterstitialPacer reads `banner`, exactly like the Senior match banner).
  return (
    <Screen title="League">
      <Seg testID="league-view" options={['matchday', 'trophies'] as const} value={view} onChange={setView} labels={['Matchday', 'Trophies']} />
      {view === 'matchday' ? <MatchdayHub /> : <Trophies />}
    </Screen>
  );
}

/** S2 (flag ON): the club season the latest Ladder Playoff ended in (WP05 ladderPlayoffView). */
function playoffSeasonText(game: Parameters<typeof ladderPlayoffView>[0]): string | null {
  for (let d = 0; d < YOUTH_DEPTS; d++) {
    const last = ladderPlayoffView(game, d)?.last;
    if (last) return seasonWord(true, last.season);
  }
  return null;
}

function MatchdayHub() {
  const c = useColors();
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const cal = useFeatureFlag('calendar.clubCalendar'); // WP05 S1/S2; OFF = RC text
  // c-new: with ui.hudUnified the ring is hidden (C3), so the first-frame inset drops ring 84 + gap 14 (156 → 58).
  const unifiedHud = useFeatureFlag('ui.hudUnified');
  const kicker = useSeasonKicker(fs(11), unifiedHud ? 58 : 156); // D5: fit in 2 lines; 156 = scroll 2×14 + card 2×14 + 2 border + ring 84 + gap 14
  const simple = useFeatureFlag('league.simplified'); // F4: short hero, info taps, plain words; OFF = RC
  const [filter, setFilter] = useState<number | 'all'>('all');
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  const ls = usableLeague(game);
  const { view, results } = hubForGame(game, filter, expanded);
  const moments = matchdayMoments(game);
  const risks = walkoverRisks(game);
  const el = leagueEligibility(game);
  const seniorId = teamIdOf(game, 4, 0);
  const nextMd = (ls?.cal.md ?? 0) + 1;
  const total = rounds(LEAGUE_CONFIG);
  const children = view.early ? departmentLeague(game, 0) : null;
  const mini = children?.tables[0];
  const miniDiv = mini ? children!.teams.find((t) => t.id === mini.teamId)?.div : undefined;
  const grow = view.early ? growTheMatchday(game) : [];

  // "What matters" in at most two lines (04 §6): leaders and walkover risk, never a list.
  const lines: string[] = [];
  const leader = results.find((r) => !r.friendly && r.pos === 1 && r.news !== 'final');
  // C5/C3: a CLUB FIRST or a broken record of the latest matchday leads the hero.
  if (moments.firsts[0]) lines.push(`CLUB FIRST: ${moments.firsts[0]}`);
  else if (moments.records[0]) lines.push(moments.records[0]);
  if (leader) lines.push(`${leader.name} ${leader.senior ? 'lead' : 'top of'} Division ${leader.div}`);
  if (risks[0]) {
    const n = risks[0].need - risks[0].have;
    lines.push(`${risks[0].name} needs ${n} more ${n === 1 ? 'player' : 'players'} to avoid a walkover`);
  }
  const first = results[0];
  if (!lines.length && first) {
    lines.push(first.friendly ? `${first.name} plays friendlies until next season starts`
      : first.pos ? `${first.name} ${first.news === 'final' ? 'finished' : 'sits'} ${ordinal(first.pos)} in Division ${first.div}` : first.name);
  }
  // Hero kicker (E's D5 season kicker): the same matchday + season/round text, visually and for
  // VoiceOver, in the RC hero and the F4 (league.simplified) hero.
  const heroKicker = (
    <>
      {ls && cal ? (
        <Text onLayout={kicker.onLayout} accessibilityLabel={kicker.a11y(`Matchday ${nextMd} · `, hubSeasonLabels(game))} style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.6, color: c.accent }}>
          {kicker.text(`MATCHDAY ${nextMd} · `, hubSeasonLabels(game), [''])}
        </Text>
      ) : (
        <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.6, color: c.accent }}>
          MATCHDAY {nextMd}{ls ? ` · SEASON ${ls.cal.season} · ROUND ${Math.min(ls.cal.round + 1, total)}/${total}` : ''}
        </Text>
      )}
    </>
  );
  const toggle = (d: number) => setExpanded((cur) => { const n = new Set(cur); if (n.has(d)) n.delete(d); else n.add(d); return n; });
  const grouped = !view.early && (view.groups.length > 1 || filter !== 'all');

  return (
    <>
      <Animated.View entering={FadeInDown.duration(300)}>
        <Card style={{ backgroundColor: c.secondary, borderColor: c.navySoft }}>
          {simple ? (() => {
            // F4: one short status headline, the next goal, then a highlight and the walkover risk
            // (each one line of plain text); the rules sit behind "How it works".
            const h = heroLines({ results, moments, risks, goal: first && first.teamId > 0 ? teamDetail(game, first.teamId)?.ambition ?? null : null });
            return (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <View testID="hub-kicker">{heroKicker}</View>
                  <Text testID="hub-headline" accessibilityRole="header" style={{ fontFamily: F.b, fontSize: 18, lineHeight: 23, color: c.secondaryForeground }}>
                    {h.headline ?? 'Sign Children players to enter the Local League'}
                  </Text>
                  {h.goal && <Text testID="hub-goal" style={{ fontFamily: F.m, fontSize: 13, color: c.secondaryForeground }}><Text style={{ fontFamily: F.b, color: c.accent }}>NEXT GOAL </Text>{h.goal}</Text>}
                  {h.highlight && <Text testID="hub-highlight" style={{ fontFamily: F.m, fontSize: 13, color: c.secondaryForeground, opacity: 0.85 }}>★ {h.highlight}</Text>}
                  {h.risk && <Text testID="hub-risk" style={{ fontFamily: F.s, fontSize: 13, color: c.rose }}>⚠ {h.risk}</Text>}
                </View>
                <MatchdayRing />
              </View>
            );
          })() : (<>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ flex: 1, gap: 3 }}>
                {heroKicker}
                <Text accessibilityRole="header" style={{ fontFamily: F.b, fontSize: 20, lineHeight: 25, color: c.secondaryForeground }}>
                  {lines[0] ?? 'Sign Children players to enter the Local League'}
                </Text>
                {lines[1] && <Text style={{ fontFamily: F.m, fontSize: 13, color: c.secondaryForeground, opacity: 0.85 }}>{lines[1]}</Text>}
              </View>
              <MatchdayRing />
            </View>
            <Text style={{ fontFamily: F.r, fontSize: 12, lineHeight: 17, color: c.secondaryForeground, opacity: 0.8 }}>
              All your teams play on the same matchday, every {game.config.matchMinutes} active minutes. Matches never play while you are away.
            </Text>
          </>)}
          {simple && <InfoNote testID="hub-info" onDark text={INFO.matchday(game.config.matchMinutes)} />}
          {seniorId !== null && (
            <Btn small kind="gold" testID="hub-senior" label={el.eligible ? `Senior · Division ${game.league.division} table ›` : 'Senior · matches paused ›'}
              onPress={() => router.push({ pathname: '/team/[id]', params: { id: String(seniorId) } })} />
          )}
        </Card>
      </Animated.View>

      {game.unlocked[4] && !el.eligible && <SeniorHold />}

      {view.showChips && <DeptChips chips={view.chips} value={filter} onChange={setFilter} />}

      <Card kicker={view.md > 0 ? `Matchday ${view.md} · full time` : 'Matchday'} title="Results"
        right={results.length > 1 ? <WdlCounts {...view.counts} /> : undefined}>
        {results.length === 0 ? (
          <Muted>No results yet. Matchday {nextMd} kicks off in <ClockText />.</Muted>
        ) : view.groups.map((gr) => (
          <View key={gr.d}>
            {grouped && <GroupHeader d={gr.d} label={gr.label} />}
            {gr.rows.map((r) => <ResultRow key={r.key} r={r} showStripe={!view.early} />)}
            {gr.summary && <SummaryRow d={gr.d} label={gr.label} s={gr.summary} onPress={() => toggle(gr.d)} />}
            {view.collapsed && expanded.has(gr.d) && (
              <Btn small kind="ghost" testID={`collapse-${gr.d}`} label={`Fold ${gr.label}`} onPress={() => toggle(gr.d)} />
            )}
            {gr.dev && (gr.dev.expanded
              ? <>
                  {gr.dev.rows.map((r) => <ResultRow key={r.key} r={r} showStripe={!view.early} />)}
                  <Btn small kind="ghost" testID={`collapse-dev-${gr.d}`} label={`Fold ${DEV_LABEL}`} onPress={() => toggle(devKey(gr.d))} />
                </>
              : <SummaryRow d={gr.d} label={`${gr.label} ${DEV_LABEL}`} title={DEV_LABEL} s={gr.dev} onPress={() => toggle(devKey(gr.d))} />)}
          </View>
        ))}
        {results.length > 0 && (
          <Muted>{view.seniorAmount !== null ? `Senior matchday ${view.seniorAmount >= 0 ? '+' : ''}${money(view.seniorAmount)} · ` : ''}{simple ? 'Youth matches earn no cash, only titles and promotions.' : 'Youth matches earn no cash: they bring titles, history and promotions.'}</Muted>
        )}
      </Card>

      {(moments.playoffs?.length ?? 0) > 0 && (
        <Card kicker={`${(cal && playoffSeasonText(game)) || `Season ${(ls?.cal.season ?? 1) - 1}`} · season end`} title={simple ? PLAYOFF_TITLE : 'Ladder Playoff'}>
          {moments.playoffs!.map((p, i) => (
            <View key={i} testID={`hub-playoff-${i}`} accessible accessibilityLabel={simple ? plainLeague(p) : p} style={{ minHeight: 36, justifyContent: 'center', borderTopWidth: i ? 1 : 0, borderColor: c.border }}>
              <Text style={{ fontFamily: F.s, fontSize: 14, lineHeight: 19, color: c.foreground }}>{simple ? plainLeague(p.replace(/^Ladder Playoff: /, '')) : p.replace(/^Ladder Playoff: /, '')}</Text>
            </View>
          ))}
          {simple ? <InfoNote testID="hub-playoff-info" text={INFO.playoff} /> : <Muted>The best Development group winner plays the club's lowest ladder team once. The winner holds the ladder place next season.</Muted>}
        </Card>
      )}

      {mini && (
        <Card kicker={`${children!.league} · Division ${miniDiv ?? ''}`} title="Table"
          right={<Btn small kind="ghost" testID="mini-full-table" label="Full table ›" onPress={() => router.push({ pathname: '/team/[id]', params: { id: String(mini.teamId) } })} />}>
          <LeagueTable rows={tableWindow(mini.rows, 5)} legend={mini.legend} compact />
        </Card>
      )}

      {view.early && grow.length > 0 && (
        <View style={{ backgroundColor: c.card, borderRadius: c.radius + 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.unavailableEdge, padding: 14, gap: 10 }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.6, color: c.primary }}>GROW THE MATCHDAY</Text>
          {grow.map((s) => (
            <View key={s.key} accessible accessibilityLabel={`${s.title}. ${s.available ? s.detail : `Not available yet. ${s.detail}`}`} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: s.available ? DEPT_COLORS[0] : c.unavailable }} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontFamily: F.s, fontSize: 14, color: s.available ? c.foreground : c.unavailableForeground }}>{s.title}</Text>
                <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>{s.detail}</Text>
                {s.available && <Bar value={s.have / Math.max(1, s.need)} color={c.primary} height={6} />}
              </View>
            </View>
          ))}
          <Btn kind="primary" testID="grow-sign" label="Sign players on the Club tab" onPress={() => router.push('/')} />
        </View>
      )}
    </>
  );
}

function SeniorHold() {
  const c = useColors();
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const hold = leagueHold(game);
  return (
    <Card kicker={hold.kicker} title={hold.title}>
      <Muted>{hold.paused ? `To resume: ${hold.fix}` : hold.detail}</Muted>
      <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>Your youth teams keep playing on every matchday.</Text>
      <Btn small kind="primary" testID="senior-hold-squad" label={hold.action} onPress={() => router.push({ pathname: '/squad', params: { department: '4' } })} />
    </Card>
  );
}

/** Trophy cabinet + record book from the permanent archive (U8: no future tournaments). */
function Trophies() {
  const c = useColors();
  const simple = useFeatureFlag('league.simplified'); // F4: "(B/C team)" instead of "(reserve)"; OFF = RC
  const cal = useFeatureFlag('calendar.clubCalendar'); // WP05 S5; OFF = RC text
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const t = trophyCabinet(game);
  const scorers = topScorers(game);
  if (!t) return <Card><Muted>Trophies appear here once your teams play in a league.</Muted></Card>;
  return (
    <>
      <Card style={{ backgroundColor: c.secondary, borderColor: c.navySoft }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {([['TITLES', t.titles], ['PROMOTIONS', t.promotions], ['MATCHES', t.matches]] as const).map(([k, v]) => (
            <View key={k} accessible accessibilityLabel={`${v} ${k.toLowerCase()}`} style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontFamily: F.b, fontSize: 24, color: c.accent, fontVariant: ['tabular-nums'] }}>{v}</Text>
              <Text style={{ fontFamily: F.b, fontSize: fs(10), letterSpacing: 1.2, color: c.secondaryForeground }}>{k}</Text>
            </View>
          ))}
        </View>
        <Text style={{ fontFamily: F.m, fontSize: 13, color: c.secondaryForeground, opacity: 0.85 }}>
          {t.latest ? `Latest: ${t.latest}` : 'Win your first league to start the cabinet.'}
        </Text>
      </Card>
      {t.shelves.map((s) => (
        <Card key={s.d} kicker={`${s.label} shelf`}
          title={`${s.items.reduce((n, i) => n + (i.kind === 'title' ? i.count : 0), 0)} titles · ${s.items.reduce((n, i) => n + (i.kind === 'promotion' ? i.count : 0), 0)} promotions`}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {s.items.slice(0, 6).map((i) => (
              <View key={i.key} accessible accessibilityLabel={`${i.title}${i.reserve ? (simple ? `, ${RESERVE_A11Y}` : ', reserve title') : ''}. ${i.sub}`}
                style={{ width: '31%', minWidth: 96, flexGrow: 1, backgroundColor: i.kind === 'title' ? c.goldSoft : c.muted, borderRadius: 12, padding: 8, gap: 2 }}>
                <Text style={{ fontFamily: F.b, fontSize: fs(10), letterSpacing: 1, color: c.mutedForeground }}>{i.kind === 'title' ? 'TITLE' : 'PROMOTION'}</Text>
                <Text style={{ fontFamily: F.b, fontSize: 12, color: c.foreground }} numberOfLines={simple ? undefined : 2}>{i.title}{i.reserve ? (simple ? ` ${RESERVE_TAG}` : ' (reserve)') : ''}</Text>
                <Text style={{ fontFamily: F.m, fontSize: fs(11), color: c.mutedForeground }} numberOfLines={2}>{i.sub}</Text>
              </View>
            ))}
          </View>
          {s.items.length > 6 && <Muted>+{s.items.length - 6} more on the team pages.</Muted>}
        </Card>
      ))}
      {t.goals.length > 0 && (
        <Card kicker="Club goals" title="Junior Double · Treble · Crown">
          {t.goals.map((g) => (
            <View key={g.key} accessible accessibilityLabel={`${g.title}${g.done ? ', achieved' : ', locked'}. ${g.detail}. ${g.progress}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: 1, borderColor: c.border }}>
              <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: g.done ? c.accent : c.unavailable }}>
                <Text style={{ fontFamily: F.b, fontSize: 13, color: g.done ? c.foreground : c.unavailableForeground }}>{g.done ? '★' : '🔒'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.s, fontSize: 14, color: g.done ? c.foreground : c.unavailableForeground }}>{g.title}</Text>
                <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>{g.detail}</Text>
              </View>
              <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground, maxWidth: 110, textAlign: 'right' }}>{g.progress}</Text>
            </View>
          ))}
        </Card>
      )}
      {t.badges.length > 0 && (
        <Card kicker="Badges" title="Club milestones">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {t.badges.map((b) => (
              <View key={b.key} accessible accessibilityLabel={`${b.title}: level ${b.tier} of ${b.tiers}${b.next ? `, next at ${b.next}` : ', complete'}`}
                style={{ width: '48%', flexGrow: 1, backgroundColor: b.tier > 0 ? c.goldSoft : c.muted, borderRadius: 12, padding: 10, gap: 4 }}>
                <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{b.title}</Text>
                <Text style={{ fontFamily: F.b, fontSize: 12, color: c.foreground }}>{'★'.repeat(b.tier)}<Text style={{ color: c.unavailableEdge }}>{'☆'.repeat(b.tiers - b.tier)}</Text></Text>
                <Text style={{ fontFamily: F.m, fontSize: fs(11), color: c.mutedForeground }}>{b.next ? `Next: ${b.next}` : 'All levels reached'}</Text>
              </View>
            ))}
          </View>
          <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>Badges are for pride only: no cash, no ads.</Text>
        </Card>
      )}
      {scorers && (scorers.races.length > 0 || scorers.winners.length > 0) && (
        <Card kicker="Top Scorer of the Season" title="Goals decide it">
          {scorers.races.map((r) => (
            <View key={r.key} accessible accessibilityLabel={r.a11y} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: 1, borderColor: c.border }}>
              <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: DEPT_COLORS[r.d] }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{r.name}</Text>
                <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>{r.dept} · leading {seasonWord(cal, r.season)} so far</Text>
              </View>
              <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground, maxWidth: 140, textAlign: 'right' }}>{r.text}</Text>
            </View>
          ))}
          {scorers.winners.map((r) => (
            <View key={r.key} accessible accessibilityLabel={r.a11y} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: 1, borderColor: c.border }}>
              <Text style={{ fontFamily: F.b, fontSize: 16, color: c.primaryEdge }}>★</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{r.name}</Text>
                <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>{r.dept} · {seasonWord(cal, r.season)}</Text>
              </View>
              <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground, maxWidth: 140, textAlign: 'right' }}>{r.text}</Text>
            </View>
          ))}
          <Muted>{scorers.rule} League matches only: walkovers and friendlies never count.</Muted>
        </Card>
      )}
      <Card kicker="Record book" title="Club records">
        {t.records.length === 0 ? <Muted>Records are set as your teams play. Walkovers and friendlies never count.</Muted> : t.records.map((r) => (
          <View key={r.key} accessible accessibilityLabel={`${r.label}: ${r.value}. ${r.sub}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: 1, borderColor: c.border }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{r.label}</Text>
              <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>{r.sub}</Text>
            </View>
            <Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground }}>{r.value}</Text>
          </View>
        ))}
        <Muted>{t.seasons} youth {t.seasons === 1 ? 'season' : 'seasons'} completed.</Muted>
      </Card>
    </>
  );
}
