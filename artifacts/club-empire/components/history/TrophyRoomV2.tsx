// F6 (history.trophyRoomV2) Trophy Room, L2 (history.div1Records) Division 1 card, L4 (badges.extended)
// medal grid. Thin views: every value comes from game/history/* and trophyCabinet (existing save data
// only). Senior honours first on a dark "cabinet"; the automatic youth honours are folded per
// department so they never drown the Senior ones. Claiming a milestone uses the existing 'claim'.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { numFont } from '@/components/typography';
import { Card, F, Muted } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { SEMANTIC } from '@/constants/tokens';
import type { BadgeItem } from '@/game/league/views';
import type { TrophyRoom } from '@/game/history/hub';
import type { Div1View } from '@/game/history/div1';
import type { Honour, TrophyRoomV2, YouthGroup } from '@/game/history/trophyRoom';
import { CupArt, MedalArt, PromotionArt, badgeMetal } from './TrophyArt';

const GRID_GAP = 8;

function HonourTile({ h, dark, size = 52 }: { h: Honour; dark: boolean; size?: number }) {
  const c = useColors();
  const fg = dark ? c.secondaryForeground : c.foreground;
  const sub = dark ? SEMANTIC.navy300 : c.mutedForeground;
  const label = `${h.title}${h.count > 1 ? `, ${h.count} times` : ''}. ${h.when}.`;
  return (
    <View accessible accessibilityLabel={label}
      style={{ width: '31%', flexGrow: 1, maxWidth: '33%', minHeight: 44, alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 12, backgroundColor: dark ? c.navySoft : c.muted }}>
      {h.kind === 'title' ? <CupArt size={size} metal={h.metal} star={h.div === 1} /> : <PromotionArt size={size} metal={h.metal} />}
      {/* Review S3: title and season range wrap freely (no truncation at 320 pt or with Dynamic Type). */}
      <Text style={{ fontFamily: F.s, fontSize: 12, lineHeight: 15, color: fg, textAlign: 'center' }}>{h.title}</Text>
      <Text style={{ fontFamily: F.m, fontSize: 12, lineHeight: 15, color: sub, textAlign: 'center' }}>{h.when}</Text>
      {h.count > 1 && (
        <View style={{ minWidth: 28, paddingHorizontal: 6, borderRadius: 10, backgroundColor: c.accent, alignItems: 'center' }}>
          <Text style={{ fontFamily: F.b, fontSize: 12, color: c.accentForeground }}>×{h.count}</Text>
        </View>
      )}
    </View>
  );
}

function Grid({ items, dark, size }: { items: Honour[]; dark: boolean; size?: number }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP }}>{items.map(h => <HonourTile key={h.key} h={h} dark={dark} size={size} />)}</View>;
}

/** A 44 pt row that folds a section open/closed. */
function Fold({ title, sub, open, onToggle, dark, icon, testID }: { title: string; sub: string; open: boolean; onToggle: () => void; dark?: boolean; icon?: React.ReactNode; testID?: string }) {
  const c = useColors();
  const fg = dark ? c.secondaryForeground : c.foreground;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${title}. ${sub}`}
      accessibilityHint={open ? 'Hides the trophies' : 'Shows the trophies'} onPress={onToggle}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 4 }}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.s, fontSize: 14, color: fg }}>{title}</Text>
        <Text style={{ fontFamily: F.r, fontSize: 12, color: dark ? SEMANTIC.navy300 : c.mutedForeground }}>{sub}</Text>
      </View>
      <Feather name={open ? 'chevron-up' : 'chevron-down'} size={20} color={fg} />
    </Pressable>
  );
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function SeniorCabinet({ v2, onOpenDiv1 }: { v2: TrophyRoomV2; onOpenDiv1?: () => void }) {
  const c = useColors();
  const s = v2.senior;
  const [showPromotions, setShowPromotions] = useState(s.titles.length === 0);
  const stats: [string, string][] = [['Titles', `${s.titleCount}`], ['Promotions', `${s.promotionCount}`], ['Best finish', s.best ?? '–']];
  return (
    <Card style={{ backgroundColor: c.secondary, borderColor: c.navySoft }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <CupArt size={64} metal={s.div1Titles > 0 ? 'gold' : s.titleCount > 0 ? 'silver' : 'locked'} star={s.div1Titles > 0} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.b, fontSize: 12, letterSpacing: 1.2, color: c.accent }}>SENIOR HONOURS</Text>
          <Text accessibilityRole="header" style={{ fontFamily: F.b, fontSize: 20, color: c.secondaryForeground }}>{s.div1Titles > 0 ? `${plural(s.div1Titles, 'Division 1 title')}` : 'The first team'}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        {stats.map(([k, v]) => (
          <View key={k} accessible accessibilityLabel={`${k}: ${v}`} style={{ flex: 1, alignItems: 'center' }}>
            {/* Visual check I-7: wraps instead of shrinking to fit (the web never shrinks). */}
            <Text style={{ fontFamily: numFont(22, F.b), fontSize: 22, lineHeight: 26, color: c.accent, fontVariant: ['tabular-nums'], textAlign: 'center' }}>{v}</Text>
            <Text style={{ fontFamily: F.b, fontSize: 12, letterSpacing: 0.8, color: c.secondaryForeground }}>{k.toUpperCase()}</Text>
          </View>
        ))}
      </View>
      {s.titles.length > 0 ? <Grid items={s.titles} dark /> : (
        <Text style={{ fontFamily: F.m, fontSize: 13, color: SEMANTIC.navy300 }}>No Senior title yet. The first one takes the top shelf.</Text>
      )}
      {s.promotions.length > 0 && (
        <>
          <Fold dark testID="trophy-senior-promotions" title="Promotions" sub={`${plural(s.promotionCount, 'promotion')} · ${plural(s.promotions.length, 'division')}`}
            open={showPromotions} onToggle={() => setShowPromotions(o => !o)} icon={<PromotionArt size={28} metal="silver" />} />
          {showPromotions && <Grid items={s.promotions} dark size={44} />}
        </>
      )}
      {onOpenDiv1 && (
        <Pressable testID="trophy-open-div1" accessibilityRole="button" accessibilityLabel="Division 1 records, in Records" onPress={onOpenDiv1}
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontFamily: F.s, fontSize: 13, color: c.accent }}>Division 1 records</Text>
          <Feather name="chevron-right" size={16} color={c.accent} />
        </Pressable>
      )}
    </Card>
  );
}

function YouthGroupFold({ gr }: { gr: YouthGroup }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderTopWidth: 1, borderColor: c.border, gap: 8 }}>
      <Fold testID={`trophy-youth-${gr.d}`} title={gr.label} sub={`${plural(gr.titles, 'title')} · ${plural(gr.promotions, 'promotion')}${gr.best ? ` · ${gr.best}` : ''}`}
        open={open} onToggle={() => setOpen(o => !o)} icon={<CupArt size={28} metal={gr.honours.some(h => h.kind === 'title' && h.div === 1) ? 'gold' : 'bronze'} />} />
      {open && <View style={{ paddingBottom: 8 }}><Grid items={gr.honours} dark={false} size={40} /></View>}
    </View>
  );
}

function BadgeTile({ b }: { b: BadgeItem }) {
  const c = useColors();
  const done = b.tier >= b.tiers;
  return (
    <View accessible accessibilityLabel={`${b.title}: level ${b.tier} of ${b.tiers}${b.next ? `, next at ${b.next}` : ', complete'}`}
      style={{ width: '48%', flexGrow: 1, flexDirection: 'row', gap: 8, alignItems: 'center', padding: 8, borderRadius: 12, backgroundColor: b.tier > 0 ? c.goldSoft : c.muted }}>
      <MedalArt size={40} metal={badgeMetal(b.tier)} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>{b.title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
          {Array.from({ length: b.tiers }, (_, i) => (
            <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i < b.tier ? c.primaryEdge : 'transparent', borderWidth: 1, borderColor: i < b.tier ? c.primaryEdge : c.mutedForeground }} />
          ))}
        </View>
        <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{done ? `Level ${b.tier} · complete` : `Level ${b.tier} of ${b.tiers}`}</Text>
        {b.next ? <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>Next: {b.next}</Text> : null}
      </View>
    </View>
  );
}

export function BadgeCabinet({ badges }: { badges: BadgeItem[] }) {
  const senior = badges.filter(b => b.group === 'senior');
  const club = badges.filter(b => b.group !== 'senior');
  const grid = (xs: BadgeItem[]) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP }}>{xs.map(b => <BadgeTile key={b.key} b={b} />)}</View>;
  return (
    <Card kicker="Badges" title="For pride only">
      {senior.length > 0 && <><SubHead text="Senior" />{grid(senior)}<SubHead text="Whole club, incl. youth" /></>}
      {grid(club)}
      <Muted>Badges are for pride only: no cash, no ads.</Muted>
    </Card>
  );
}

function SubHead({ text }: { text: string }) {
  const c = useColors();
  return <Text style={{ fontFamily: F.b, fontSize: 12, letterSpacing: 1, color: c.primary }}>{text.toUpperCase()}</Text>;
}

/** The new Trophy Room: Senior cabinet, folded youth honours, then the existing goals/badges/firsts. */
export function TrophyRoomV2View({ room, v2, milestones, goals, firsts, onOpenDiv1 }: {
  room: TrophyRoom; v2: TrophyRoomV2 | null; milestones: React.ReactNode; goals: React.ReactNode; firsts: React.ReactNode; onOpenDiv1?: () => void;
}) {
  const c = useColors();
  if (!v2 || v2.empty) {
    return (
      <>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <CupArt size={56} metal="locked" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text accessibilityRole="header" style={{ fontFamily: F.b, fontSize: 17, color: c.foreground }}>The trophy cabinet is waiting</Text>
              <Muted>{room.empty ?? 'Win a league title to place your first trophy.'}</Muted>
            </View>
          </View>
        </Card>
        {milestones}
        {goals}
        {room.badges.length > 0 && <BadgeCabinet badges={room.badges} />}
        {firsts}
      </>
    );
  }
  return (
    <>
      <SeniorCabinet v2={v2} onOpenDiv1={onOpenDiv1} />
      {room.ready > 0 && milestones}
      {v2.youth.groups.length > 0 && (
        <Card kicker="Youth honours" title={`${plural(v2.youth.titles, 'title')} · ${plural(v2.youth.promotions, 'promotion')}`}>
          <Muted>Won by your youth teams in their own leagues.</Muted>
          {v2.youth.groups.map(gr => <YouthGroupFold key={gr.d} gr={gr} />)}
        </Card>
      )}
      {v2.latest ? <Muted>Latest: {v2.latest}</Muted> : null}
      {goals}
      {room.badges.length > 0 && <BadgeCabinet badges={room.badges} />}
      {room.ready === 0 && milestones}
      {firsts}
    </>
  );
}

/** L2: the Division 1 record card on Records. */
export function Div1Card({ view }: { view: Div1View }) {
  const c = useColors();
  return (
    <Card kicker="Division 1" title="Top-flight records">
      {view.empty ? <Muted>{view.empty}</Muted> : view.rows.map(r => (
        <View key={r.key} accessible accessibilityLabel={`${r.label}: ${r.value}. ${r.sub}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: 1, borderColor: c.border }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{r.label}</Text>
            <Text style={{ fontFamily: F.r, fontSize: 12, color: c.mutedForeground }}>{r.sub}</Text>
          </View>
          <Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground }}>{r.value}</Text>
        </View>
      ))}
      {view.note ? <Muted>{view.note}</Muted> : null}
    </Card>
  );
}
