import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { DEPARTMENTS } from '@/game/config';
import { capacities, count, recruitInterval, type Game } from '@/game/engine';
import { OFFICES, officePrice, officeReason, ownsOffice, type OfficeKey } from '@/game/offices';
import { officePreview } from '@/game/officePreview';
import { money, useGameActions, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { Btn, Card, F, Muted, tap } from '@/components/ui';
import { fs } from '@/components/typography';

const officeOf = (key: OfficeKey) => OFFICES.find(o => o.key === key)!;

/** Pause/resume for the owned Recruitment Office. Never sells or downgrades it. */
export function RecruitmentControls({ game }: { game: Game }) {
  const c = useColors();
  const { dispatch } = useGameActions();
  const paused = game.recruitmentPaused;
  const full = count(game) >= capacities(game).total;
  const broke = game.cash < game.config.recruitCost;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: paused ? c.unavailableEdge : c.positive }} />
        <Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground, flex: 1 }}>
          {paused ? 'Paused · no recruits, no recruitment upkeep' : `Running · one Child every ${recruitInterval(game).toFixed(2)}s`}
        </Text>
      </View>
      {!paused && (full || broke) && (
        <Text style={{ fontFamily: F.m, fontSize: 13, color: c.destructive }}>
          {full ? 'Squad is at capacity, so automatic recruitment is waiting for more space.' : `Automatic recruitment needs ${money(game.config.recruitCost)} club cash per Child.`}
        </Text>
      )}
      {game.facilities.recruitment > 1 && <Muted>Previously purchased speed kept: {game.facilities.recruitment} legacy levels.</Muted>}
      <Btn testID="recruitment-toggle" kind={paused ? 'primary' : 'ghost'} label={paused ? 'Resume automatic recruitment' : 'Pause automatic recruitment'}
        sub={paused ? 'Speed and ownership kept' : 'Stops its upkeep; manual signing stays'} onPress={() => dispatch({ type: 'recruitment-toggle' })} />
    </View>
  );
}

/** Full office detail: department, prerequisites, exact price and engine-computed preview before any purchase. */
export function OfficeDetail({ office, onDone }: { office: OfficeKey; onDone?: () => void }) {
  const c = useColors();
  const { dispatch } = useGameActions();
  // Shows the live available cash, so the (open) detail follows the tick.
  const game = useGameSelector((g) => g);
  const o = officeOf(office);
  const owned = ownsOffice(game, office);
  const reason = officeReason(game, office);
  const price = officePrice(game, office);
  const lines = officePreview(game, office);
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ fontFamily: F.s, fontSize: 12, color: c.mutedForeground }}>
        {DEPARTMENTS[o.department]} department{office === 'headquarters' ? ' · needs all ten offices' : ''}
      </Text>
      <Text style={{ fontFamily: F.m, fontSize: 14, color: c.foreground, lineHeight: 20 }}>{o.effect}</Text>
      <View style={{ backgroundColor: c.muted, borderRadius: 14, padding: 12, gap: 6 }}>
        <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.3, color: c.mutedForeground }}>{owned ? 'ACTIVE EFFECT · WITHOUT → WITH' : 'PREVIEW · NOW → AFTER PURCHASE'}</Text>
        {lines.map((l, i) => <Text key={i} style={{ fontFamily: F.m, fontSize: 13, color: c.foreground, fontVariant: ['tabular-nums'], lineHeight: 19 }}>{l}</Text>)}
      </View>
      {owned ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.primarySoft, borderRadius: 14, padding: 12 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.positive }} />
            <Text style={{ fontFamily: F.b, fontSize: 14, color: c.positive, flex: 1 }}>Permanently owned. One-time purchase, cannot be bought again.</Text>
          </View>
          {office === 'recruitment' && <RecruitmentControls game={game} />}
        </>
      ) : (
        <>
          <View style={{ backgroundColor: reason ? c.muted : c.primarySoft, borderColor: reason ? c.unavailableEdge : c.primary, borderWidth: 1.5, borderRadius: 14, padding: 12, gap: 2 }}>
            <Text style={{ color: reason ? c.unavailableForeground : c.primaryEdge, fontFamily: F.b, fontSize: 20, fontVariant: ['tabular-nums'] }}>{money(price)} game cash · one time</Text>
            <Muted>Available: {money(game.cash)}. No real-money purchase.</Muted>
          </View>
          <Btn testID={`buy-office-${office}`} label={`Build ${o.name}`} sub={money(price)} disabled={Boolean(reason)} reason={reason}
            onPress={() => { dispatch({ type: 'office', key: office }); onDone?.(); }} />
        </>
      )}
    </View>
  );
}

/** Office quarter list inside the Business training-ground tab. Rows expand in place; no separate admin flow. */
/** One office row. Its status reads cash (via officeReason), so each row follows only its own reason text. */
function OfficeRow({ game, o, expanded, onToggle, onDone }: { game: Game; o: typeof OFFICES[number]; expanded: boolean; onToggle: () => void; onDone: () => void }) {
  const c = useColors();
  const reason = useGameSelector((g) => officeReason(g, o.key));
  const has = ownsOffice(game, o.key);
  const locked = !has && Boolean(reason) && !reason.startsWith('Need $');
  const status = has ? 'Owned' : locked ? reason : reason ? money(officePrice(game, o.key)) : money(officePrice(game, o.key));
  const tone = has ? c.positive : locked || reason ? c.unavailableForeground : c.primaryEdge;
  return (
    <View style={{ borderRadius: 14, borderWidth: 1, borderColor: expanded ? c.primary : c.border, backgroundColor: has ? c.primarySoft : locked ? c.muted : c.card, overflow: 'hidden' }}>
      <Pressable testID={`office-row-${o.key}`} accessibilityRole="button" accessibilityState={{ expanded }}
        accessibilityLabel={`${o.name}, ${DEPARTMENTS[o.department]} department. ${has ? 'Owned' : reason || `Buildable for ${money(officePrice(game, o.key))}`}`}
        onPress={() => { tap(); onToggle(); }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, minHeight: 56, opacity: pressed ? 0.75 : 1 })}>
        <View style={{ width: 8, alignSelf: 'stretch', borderRadius: 4, backgroundColor: has ? c.positive : locked ? c.unavailableEdge : c.accent }} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: F.b, fontSize: 15, color: c.foreground }}>{o.name}</Text>
          <Text style={{ fontFamily: F.m, fontSize: 12, color: tone }}>{DEPARTMENTS[o.department]} · {status}</Text>
        </View>
        <Text style={{ fontFamily: F.s, fontSize: 12, color: c.mutedForeground }}>{expanded ? 'Hide' : 'Details'}</Text>
      </Pressable>
      {expanded && <Animated.View entering={FadeIn.duration(180)} style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
        <OfficeDetail office={o.key} onDone={onDone} />
      </Animated.View>}
    </View>
  );
}

export function OfficeList() {
  const c = useColors();
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const [open, setOpen] = useState<OfficeKey | null>(null);
  const owned = OFFICES.filter(o => ownsOffice(game, o.key)).length;
  return (
    <Card kicker="Office quarter · one-time builds" title="Club offices" right={<Text style={{ fontFamily: F.b, color: c.primary, fontVariant: ['tabular-nums'] }}>{owned}/{OFFICES.length}</Text>}>
      <Muted>Each office is built once and appears on your grounds. Departments open offices as your club grows; Club Headquarters needs all ten.</Muted>
      {OFFICES.map(o => {
        const expanded = open === o.key;
        return <OfficeRow key={o.key} game={game} o={o} expanded={expanded}
          onToggle={() => setOpen(expanded ? null : o.key)} onDone={() => setOpen(o.key)} />;
      })}
    </Card>
  );
}
