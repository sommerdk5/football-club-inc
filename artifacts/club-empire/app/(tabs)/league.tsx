import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { capacities, clubStrength, count, leagueEligibility, matchSeconds, nextOpponent, ordinal, sortTable, winChance, type MatchReport } from '@/game/engine';
import { clock, money, PauseWhenBlurred, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { shallowEqual } from '@/game/gameStore';
import { useColors } from '@/hooks/useColors';
import { Bar, Btn, Card, F, Muted, Screen, tap } from '@/components/ui';
import { leagueHold } from '@/game/leagueStatus';
import { router } from 'expo-router';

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
      <Text style={{ fontFamily: F.m, fontSize: 9, letterSpacing: 1, color: c.accent }}>{sub}</Text>
    </View>
  );
}

function ReportRow({ r, open, onToggle }: { r: MatchReport; open: boolean; onToggle: () => void }) {
  const c = useColors();
  const res = r.gf > r.ga ? 'W' : r.gf === r.ga ? 'D' : 'L';
  const tone = res === 'W' ? c.turf : res === 'L' ? c.alert : c.mutedForeground;
  const lines: [string, number][] = [['Tickets', r.tickets], ['Food stalls', r.food], ['Fan shop', r.shop], ['TV money', r.tv], ...(r.stock ? [['Stock bought', -r.stock] as [string, number]] : []), ['Cleaning', -r.cleaning]];
  return (
    <View style={{ borderTopWidth: 1, borderColor: c.border, paddingTop: 10 }}>
      <Pressable testID={`report-${r.id}`} onPress={() => { tap(); onToggle(); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.b, color: '#FFF8EC' }}>{res}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }} numberOfLines={1}>{r.gf}–{r.ga} vs {r.opponent}</Text>
          <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>S{r.season} R{r.round} · {r.attendance}/{r.capacity} crowd</Text>
        </View>
        <Text style={{ fontFamily: F.b, color: r.net >= 0 ? c.positive : c.destructive }}>{r.net >= 0 ? '+' : ''}{money(r.net)}</Text>
      </Pressable>
      {open && (
        <Animated.View entering={FadeInDown.duration(220)} style={{ marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: c.background, gap: 5 }}>
          {lines.filter(([, v]) => Math.abs(v) > 0.004).map(([l, v]) => (
            <View key={l} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Muted>{l}</Muted>
              <Text style={{ fontFamily: F.s, color: v >= 0 ? c.foreground : c.destructive }}>{v >= 0 ? '' : '-'}{money(Math.abs(v))}</Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: c.border, paddingTop: 5 }}>
            <Text style={{ fontFamily: F.b, color: c.foreground }}>Matchday net</Text>
            <Text style={{ fontFamily: F.b, color: r.net >= 0 ? c.positive : c.destructive }}>{money(r.net)}</Text>
          </View>
          <Muted>Satisfaction {Math.round(r.satisfaction * 100)}% · Fans {r.fansDelta >= 0 ? '+' : ''}{r.fansDelta} · Strength {r.strength.toFixed(1)} vs {r.opponentStrength.toFixed(1)}</Muted>
          {r.warnings.map((w) => <Text key={w} style={{ fontFamily: F.m, fontSize: 12, color: c.alert }}>{w}</Text>)}
        </Animated.View>
      )}
    </View>
  );
}

export default function LeagueRoute() {
  return <PauseWhenBlurred><LeagueScreen /></PauseWhenBlurred>;
}

/** Kick-off ring: the only part of the League screen that follows the tick. */
function KickoffRing() {
  const { frac, label } = useGameSelector((g) => ({
    frac: Math.min(1, g.league.matchTimer / matchSeconds(g)),
    label: clock(matchSeconds(g) - g.league.matchTimer),
  }), shallowEqual);
  return <Ring frac={frac} label={label} sub="KICK-OFF" />;
}

function KickoffText() {
  return <>{useGameSelector((g) => clock(matchSeconds(g) - g.league.matchTimer))}</>;
}

function LeagueScreen() {
  const c = useColors();
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const [open, setOpen] = useState<number | null>(null);
  const L = game.league, cfg = game.config;
  const opp = nextOpponent(game);
  const me = clubStrength(game);
  const wc = winChance(game);
  const table = sortTable(L.table);
  const myPos = table.findIndex((r) => r.club) + 1;
  const maxS = Math.max(me, opp.strength);
  const el = leagueEligibility(game);
  if (!el.eligible) return <FrozenLeague />;
  return (
    <Screen title="League">
      <Animated.View entering={FadeInDown.duration(300)}>
        <Card style={{ backgroundColor: c.secondary, borderColor: c.navySoft }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: F.b, fontSize: 11, letterSpacing: 1.6, color: c.accent }}>DIVISION {L.division} · SEASON {L.season} · ROUND {L.round + 1}/{cfg.matchesPerSeason}</Text>
              <Text style={{ fontFamily: F.b, fontSize: 22, color: c.secondaryForeground }} numberOfLines={2}>vs {opp.name}</Text>
              <Text style={{ fontFamily: F.m, fontSize: 13, color: c.secondaryForeground, opacity: 0.75 }}>You sit {ordinal(myPos)} of {table.length}</Text>
            </View>
            <KickoffRing />
          </View>
          <View style={{ gap: 6 }}>
            {[[game.club.shortName, me, game.club.primary], [opp.name.split(' ')[0], opp.strength, opp.color]].map(([n, v, col]) => (
              <View key={String(n)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ width: 82, fontFamily: F.s, fontSize: 12, color: c.secondaryForeground }} numberOfLines={1}>{String(n)}</Text>
                <View style={{ flex: 1 }}><Bar value={(v as number) / maxS} color={String(col)} track="#ffffff1c" /></View>
                <Text style={{ width: 40, textAlign: 'right', fontFamily: F.b, fontSize: 12, color: c.secondaryForeground }}>{(v as number).toFixed(1)}</Text>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.navySoft, borderRadius: 12, padding: 10 }}>
            <Text style={{ fontFamily: F.m, fontSize: 13, color: c.secondaryForeground }}>Win chance</Text>
            <Text style={{ fontFamily: F.b, fontSize: 20, color: wc >= 0.5 ? '#9BE5AE' : wc >= 0.3 ? c.accent : '#FFA594' }}>{Math.round(wc * 100)}%</Text>
          </View>
          <Text style={{ fontFamily: F.r, fontSize: 12, lineHeight: 17, color: c.secondaryForeground, opacity: 0.7 }}>
            Strength comes from your Senior team only. Train them in Squad to tip the odds.
          </Text>
        </Card>
      </Animated.View>

      <Card kicker={`Division ${L.division}`} title="League table" right={<Text style={{ fontFamily: F.b, color: c.mutedForeground }}>Best: Div {L.best}</Text>}>
        <View style={{ flexDirection: 'row', paddingHorizontal: 8 }}>
          {['#', 'Club', 'P', 'W', 'D', 'L', 'GD', 'Pts'].map((h, i) => (
            <Text key={h} style={{ fontFamily: F.b, fontSize: 10, color: c.mutedForeground, width: i === 1 ? undefined : i === 0 ? 20 : 26, flex: i === 1 ? 1 : undefined, textAlign: i > 1 ? 'center' : 'left' }}>{h}</Text>
          ))}
        </View>
        {table.map((r, i) => {
          const up = i === 0 && L.division > 1, down = i === table.length - 1 && L.division < cfg.divisions;
          return (
            <Animated.View key={r.name} entering={FadeInDown.delay(i * 40).duration(260)}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 8, borderRadius: 10, backgroundColor: r.club ? c.goldSoft : 'transparent', borderLeftWidth: 3, borderLeftColor: up ? c.turf : down ? c.alert : 'transparent' }}>
              <Text style={{ width: 20, fontFamily: F.b, fontSize: 13, color: c.foreground }}>{i + 1}</Text>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: r.color }} />
                <Text style={{ flex: 1, fontFamily: r.club ? F.b : F.m, fontSize: 13, color: c.foreground }} numberOfLines={1}>{r.name}</Text>
              </View>
              {[r.p, r.w, r.d, r.l, r.gf - r.ga, r.pts].map((v, k) => (
                <Text key={k} style={{ width: 26, textAlign: 'center', fontFamily: k === 5 ? F.b : F.m, fontSize: 12, color: c.foreground, fontVariant: ['tabular-nums'] }}>{v}</Text>
              ))}
            </Animated.View>
          );
        })}
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <Legend color={c.turf} label="Champion goes up" />
          <Legend color={c.alert} label="Last place goes down" />
        </View>
      </Card>

      <Card kicker="How it works" title="Matchdays">
        <Muted>A match is played every {cfg.matchMinutes} minutes while the app is open. Matches never play while you are away, so you never miss one. A season has {cfg.matchesPerSeason} rounds. Finish first to go up a division, finish last and you go down. Higher divisions pay far more per fan.</Muted>
      </Card>

      <Card kicker="Matchday reports" title="Recent results">
        {L.reports.length === 0 ? <Muted>No matches yet. Your first kick-off is in <KickoffText />.</Muted> :
          [...L.reports].reverse().map((r) => <ReportRow key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />)}
      </Card>

      <Card kicker="The long climb" title="Season history">
        {L.history.length === 0 ? <Muted>Your first season is under way. Every finished season lands here.</Muted> :
          [...L.history].reverse().slice(0, 20).map((h) => (
            <View key={h.season} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ width: 70, fontFamily: F.s, color: c.foreground }}>Season {h.season}</Text>
              <Text style={{ flex: 1, fontFamily: F.m, color: c.mutedForeground }}>Div {h.division} · {ordinal(h.position)}</Text>
              {(h.promoted || h.relegated) && (
                <View style={{ backgroundColor: h.promoted ? c.turfSoft : c.coralSoft, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                  <Text style={{ fontFamily: F.b, fontSize: 11, color: h.promoted ? c.positive : c.alert }}>{h.promoted ? 'UP' : 'DOWN'}</Text>
                </View>
              )}
              <Text style={{ fontFamily: F.b, color: c.positive }}>{money(h.prize)}</Text>
            </View>
          ))}
      </Card>
    </Screen>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 4, height: 12, backgroundColor: color, borderRadius: 2 }} />
      <Text style={{ fontFamily: F.m, fontSize: 11, color: c.mutedForeground }}>{label}</Text>
    </View>
  );
}

function FrozenLeague() {
  const c = useColors();
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const [open, setOpen] = useState<number | null>(null);
  const L = game.league;
  const el = leagueEligibility(game);
  const hold = leagueHold(game);
  const frac = el.seniorCount / Math.max(1, el.minimum);
  const table = sortTable(L.table);
  const played = table.some((r) => r.p > 0);
  return (
    <Screen title="League">
      <Animated.View entering={FadeInDown.duration(300)}>
        <Card style={{ backgroundColor: c.secondary, borderColor: c.navySoft }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: F.b, fontSize: 11, letterSpacing: 1.6, color: c.accent }}>{hold.kicker}</Text>
              <Text style={{ fontFamily: F.b, fontSize: 22, color: c.secondaryForeground }}>{hold.title}</Text>
              <Text style={{ fontFamily: F.m, fontSize: 13, color: c.secondaryForeground, opacity: 0.8 }}>{hold.detail}</Text>
            </View>
            <Ring frac={Math.min(1, frac)} label={`${el.seniorCount}/${el.minimum}`} sub="SENIOR" />
          </View>
          {hold.paused && <Text style={{ fontFamily: F.s, fontSize: 13, color: c.secondaryForeground }}>To resume: {hold.fix}</Text>}
          <Btn kind="gold" testID="frozen-squad" label={hold.action} onPress={() => router.push('/squad')} />
        </Card>
      </Animated.View>
      <Card kicker="Progression" title={hold.paused ? 'What the league needs' : 'How to enter the league'}>
        {[
          [`Register ${el.minimum} Senior players`, `${el.seniorCount} so far${el.shortfall > 0 ? `, ${el.shortfall} to go` : ''}`, el.seniorCount >= el.minimum],
          ['Promote players up through the departments', 'Children, Youth, Talent, Academy, then Senior', game.players.some((p) => p.department >= 1)],
          ['Keep the training ground big enough', `${count(game)}/${capacities(game).total} places used`, count(game) <= capacities(game).total],
          ['Build your Senior stadium', game.stadiumOwned ? 'Stadium built' : `${money(game.config.prices.stadium)} game cash · one-time construction`, game.stadiumOwned],
        ].map(([t, d, done]) => (
          <View key={String(t)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <View style={{ width: 10, height: 10, marginTop: 5, borderRadius: 3, backgroundColor: done ? c.turf : c.accent }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{String(t)}</Text>
              <Muted>{String(d)}</Muted>
            </View>
          </View>
        ))}
        <Btn small kind="ghost" testID="frozen-grounds" label="Expand training ground" onPress={() => router.push({ pathname: '/business', params: { tab: 'club' } })} />
        {!game.stadiumOwned && <Btn small kind="primary" testID="frozen-build-stadium" label="Build Senior stadium" sub={`${money(game.config.prices.stadium)} game cash`}
          onPress={() => router.push({ pathname: '/business', params: { tab: 'stadium' } })} />}
        <Muted>{hold.paused
          ? 'Only the Senior team plays league matches. While matches are paused nothing is played or lost; the clubs keep their points.'
          : 'Only the Senior team plays league matches. Other departments recruit, pay fees and develop talent. No fixtures run until registration.'}</Muted>
      </Card>
      {hold.paused && (
        <Card kicker="Current season · paused" title={`Season ${L.season} · Division ${L.division}`} style={{ opacity: 0.92 }}>
          <Muted>{played ? `Standings after round ${L.round}. The season continues from round ${L.round + 1} when matches resume.` : 'No matches played this season yet. It starts as soon as matches resume.'}</Muted>
          {played && table.slice(0, 6).map((r, i) => (
            <View key={r.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 }}>
              <Text style={{ width: 20, fontFamily: F.b, fontSize: 12, color: c.mutedForeground }}>{i + 1}</Text>
              <Text style={{ flex: 1, fontFamily: r.club ? F.b : F.m, fontSize: 13, color: c.foreground }} numberOfLines={1}>{r.name}</Text>
              <Text style={{ fontFamily: F.s, fontSize: 12, color: c.mutedForeground, fontVariant: ['tabular-nums'] }}>{r.p}P {r.pts}pts</Text>
            </View>
          ))}
          {[...L.reports].reverse().slice(0, 10).map((r) => <ReportRow key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />)}
        </Card>
      )}
      {hold.paused && L.history.length > 0 && (
        <Card kicker="The long climb" title="Season history" style={{ opacity: 0.92 }}>
          {[...L.history].reverse().slice(0, 10).map((h) => (
            <Text key={h.season} style={{ fontFamily: F.m, fontSize: 13, color: c.mutedForeground }}>Season {h.season} · Div {h.division} · {ordinal(h.position)}{h.promoted ? ' · Up' : h.relegated ? ' · Down' : ''}</Text>
          ))}
        </Card>
      )}
    </Screen>
  );
}
