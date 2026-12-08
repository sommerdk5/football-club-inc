// WP14a: History hub (A-NAV-05/06) - Trophy Room, Records, Season Archive. Thin screen: every
// value comes from game/history/hub.ts (existing save data only). Claiming a milestone uses the
// existing 'claim' action. Former players / legends are Part B and not shown.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { money, useGameActions, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { ordinal as ordinalOf } from '@/game/engine';
import { HISTORY_SECTIONS, HISTORY_SECTION_LABELS, historyHub, type HistorySection, type MilestoneRow, type RecordsView, type SeasonArchive, type TrophyRoom } from '@/game/history/hub';
import { useColors } from '@/hooks/useColors';
import { Btn, Card, F, Muted, Screen, Seg } from '@/components/ui';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { trophyRoomV2 } from '@/game/history/trophyRoom';
import { div1StreakAt, div1View, recordItemsBesideDiv1 } from '@/game/history/div1';
import { Div1Card, TrophyRoomV2View } from './TrophyRoomV2';

export function HistoryScreen({ initial = 'trophies' }: { initial?: HistorySection }) {
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const [section, setSection] = useState<HistorySection>(initial);
  const hub = historyHub(game);
  // Round 3 (F6/L2/L4), each behind its own flag; all OFF = the WP14a screen unchanged.
  const roomV2 = useFeatureFlag('history.trophyRoomV2');
  const div1 = useFeatureFlag('history.div1Records');
  // Visual check I-8: the "Division 1 records" link opens Records at the top, where the Division 1
  // card is. Screen has no scroll API, so the link remounts it (scroll offset 0); tabs keep theirs.
  const [jump, setJump] = useState(0);
  const openDiv1 = () => { setSection('records'); setJump(j => j + 1); };
  return (
    <Screen key={jump} title="History">
      <Seg testID="history-section" options={HISTORY_SECTIONS} value={section} onChange={setSection} labels={HISTORY_SECTIONS.map(s => HISTORY_SECTION_LABELS[s])} />
      {section === 'trophies'
        ? roomV2 ? <TrophiesV2 room={hub.trophies} game={game} onOpenDiv1={div1 ? openDiv1 : undefined} /> : <Trophies room={hub.trophies} />
        : section === 'records' ? <Records view={hub.records} game={div1 ? game : null} />
        : <Seasons archive={hub.seasons} streaks={div1 ? div1StreakAt(game) : null} />}
    </Screen>
  );
}

function TrophiesV2({ room, game, onOpenDiv1 }: { room: TrophyRoom; game: Parameters<typeof trophyRoomV2>[0]; onOpenDiv1?: () => void }) {
  const c = useColors();
  const v2 = trophyRoomV2(game);
  const milestones = (
    <Card kicker="Milestones" title={room.ready ? `${room.ready} ready to claim` : 'Club milestones'}>
      {room.milestones.map((m) => <MilestoneLine key={m.id} m={m} />)}
    </Card>
  );
  const goals = room.goals.length > 0 ? (
    <Card kicker="Club goals" title="Junior Double · Treble · Crown">
      {room.goals.map((g) => <Row key={g.key} title={g.title} sub={`${g.detail}. ${g.progress}`} a11y={`${g.title}${g.done ? ', achieved' : ', locked'}. ${g.detail}. ${g.progress}`}
        right={<Feather name={g.done ? 'award' : 'lock'} size={20} color={g.done ? c.primaryEdge : c.unavailableForeground} />} />)}
    </Card>
  ) : null;
  const firsts = room.firsts.length > 0 ? (
    <Card kicker="Club firsts" title="In the order they happened">
      {room.firsts.map((f) => <Row key={f.key} title={f.text.charAt(0).toUpperCase() + f.text.slice(1)} a11y={f.text} />)}
    </Card>
  ) : null;
  return <TrophyRoomV2View room={room} v2={v2} milestones={milestones} goals={goals} firsts={firsts} onOpenDiv1={onOpenDiv1} />;
}

function Row({ title, sub, right, a11y }: { title: string; sub?: string; right?: React.ReactNode; a11y: string }) {
  const c = useColors();
  return (
    <View accessible accessibilityLabel={a11y} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: 1, borderColor: c.border }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{title}</Text>
        {sub ? <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

function Trophies({ room }: { room: TrophyRoom }) {
  const c = useColors();
  const t = room.cabinet;
  return (
    <>
      <Card style={{ backgroundColor: c.secondary, borderColor: c.navySoft }}>
        {t && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {([['TITLES', t.titles], ['PROMOTIONS', t.promotions], ['MATCHES', t.matches]] as const).map(([k, v]) => (
              <View key={k} accessible accessibilityLabel={`${v} ${k.toLowerCase()}`} style={{ alignItems: 'center', flex: 1 }}>
                <Text style={{ fontFamily: F.b, fontSize: 24, color: c.accent, fontVariant: ['tabular-nums'] }}>{v}</Text>
                <Text style={{ fontFamily: F.b, fontSize: 12, letterSpacing: 1.2, color: c.secondaryForeground }}>{k}</Text>
              </View>
            ))}
          </View>
        )}
        <Text style={{ fontFamily: F.m, fontSize: 13, color: c.secondaryForeground, opacity: 0.85 }}>{t?.latest ? `Latest: ${t.latest}` : room.empty}</Text>
      </Card>
      {t?.shelves.map((s) => (
        <Card key={s.d} kicker={`${s.label} shelf`} title={`${s.items.length} ${s.items.length === 1 ? 'trophy line' : 'trophy lines'}`}>
          {s.items.map((i) => (
            <Row key={i.key} title={`${i.title}${i.reserve ? ' (reserve)' : ''}`} sub={i.sub} a11y={`${i.kind === 'title' ? 'Title' : 'Promotion'}: ${i.title}. ${i.sub}`}
              right={<Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{i.count}×</Text>} />
          ))}
        </Card>
      ))}
      <Card kicker="Milestones" title={room.ready ? `${room.ready} ready to claim` : 'Club milestones'}>
        {room.milestones.map((m) => <MilestoneLine key={m.id} m={m} />)}
      </Card>
      {room.goals.length > 0 && (
        <Card kicker="Club goals" title="Junior Double · Treble · Crown">
          {room.goals.map((g) => <Row key={g.key} title={g.title} sub={`${g.detail}. ${g.progress}`} a11y={`${g.title}${g.done ? ', achieved' : ', locked'}. ${g.detail}. ${g.progress}`}
            right={<Text style={{ fontFamily: F.b, fontSize: 14, color: g.done ? c.primaryEdge : c.unavailableForeground }}>{g.done ? '★' : '–'}</Text>} />)}
        </Card>
      )}
      {room.badges.length > 0 && (
        <Card kicker="Badges" title="For pride only">
          {room.badges.map((b) => <Row key={b.key} title={b.title} sub={b.next ? `Next: ${b.next}` : 'All levels reached'} a11y={`${b.title}: level ${b.tier} of ${b.tiers}${b.next ? `, next at ${b.next}` : ', complete'}`}
            right={<Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{'★'.repeat(b.tier)}{'☆'.repeat(b.tiers - b.tier)}</Text>} />)}
          <Muted>Badges are for pride only: no cash, no ads.</Muted>
        </Card>
      )}
      {room.firsts.length > 0 && (
        <Card kicker="Club firsts" title="In the order they happened">
          {room.firsts.map((f) => <Row key={f.key} title={f.text.charAt(0).toUpperCase() + f.text.slice(1)} a11y={f.text} />)}
        </Card>
      )}
    </>
  );
}

function MilestoneLine({ m }: { m: MilestoneRow }) {
  const { dispatch } = useGameActions();
  return (
    <Row title={m.title} sub={m.description} a11y={`${m.title}. ${m.description}. ${m.state === 'claimed' ? 'Claimed' : m.state === 'ready' ? 'Ready to claim' : 'Not reached yet'}`}
      right={<Btn small kind={m.state === 'ready' ? 'gold' : 'ghost'} testID={`history-claim-${m.id}`} label={m.state === 'claimed' ? 'Claimed' : money(m.reward)}
        disabled={m.state !== 'ready'} reason={m.state === 'claimed' ? 'Already claimed' : 'Not reached yet'} onPress={() => dispatch({ type: 'claim', id: m.id })} />} />
  );
}

function Records({ view, game }: { view: RecordsView; game: Parameters<typeof div1View>[0] | null }) {
  const c = useColors();
  // L2: with Division 1 reached, the Senior best finish lives in the Division 1 card (no duplicate).
  const d1 = game ? div1View(game) : null;
  const items = recordItemsBesideDiv1(view.items, d1);
  return (
    <>
      {d1 && <Div1Card view={d1} />}
      <Card kicker="Record book" title="Club records">
        {items.length === 0 ? <Muted>{view.empty ?? 'No club records yet.'}</Muted> : items.map((r) => (
          <Row key={r.key} title={r.label} sub={r.sub} a11y={`${r.label}: ${r.value}. ${r.sub}`} right={<Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground }}>{r.value}</Text>} />
        ))}
        <Muted>{view.note}</Muted>
      </Card>
      {(view.races.length > 0 || view.scorers.length > 0) && (
        <Card kicker="Top Scorer of the Season" title="Goals decide it">
          {view.races.map((s) => <Row key={s.key} title={s.name} sub={`${s.dept} · leading Season ${s.season} so far`} a11y={s.a11y} right={<Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{s.text}</Text>} />)}
          {view.scorers.map((s) => <Row key={s.key} title={`★ ${s.name}`} sub={`${s.dept} · Season ${s.season}`} a11y={s.a11y} right={<Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{s.text}</Text>} />)}
          {view.rule ? <Muted>{view.rule}</Muted> : null}
        </Card>
      )}
      <Muted>{view.youthSeasons} youth {view.youthSeasons === 1 ? 'season' : 'seasons'} completed.</Muted>
    </>
  );
}

function Seasons({ archive, streaks }: { archive: SeasonArchive; streaks: Map<number, number> | null }) {
  const c = useColors();
  const toneColor = (t: SeasonArchive['rows'][number]['tone']) => (t === 'gold' ? c.primaryEdge : t === 'up' ? c.primary : t === 'down' ? c.destructive : c.mutedForeground);
  return (
    <Card kicker="Season Archive" title="Senior seasons">
      {archive.empty ? <Muted>{archive.empty}</Muted> : archive.rows.map((r) => (
        <Row key={r.key} title={r.title} sub={streakText(r.detail, streaks?.get(r.season))} a11y={`${r.title}: ${streakText(r.detail, streaks?.get(r.season))}${r.tag ? `. ${r.tag}` : ''}`}
          right={r.tag ? <Text style={{ fontFamily: F.b, fontSize: 12, color: toneColor(r.tone) }}>{r.tag}</Text> : undefined} />
      ))}
      {archive.coverage && <Muted>{archive.coverage}</Muted>}
    </Card>
  );
}

/** L2: a Division 1 season in the archive names its place in the stay (only when fully known). */
const streakText = (detail: string, n: number | undefined) =>
  n === undefined ? detail : `${detail} · ${n === 1 ? 'top flight, 1st season' : `top flight, ${ordinalOf(n)} season in a row`}`;
