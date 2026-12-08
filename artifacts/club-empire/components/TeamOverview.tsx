// Scalable team overview (Squad › Team view): the five departments as collapsible sections,
// A–C ladder teams first, every further team in a nested, collapsed Development League
// section (paged, 20 at a time). Data: teamOverview() (memoised, stable across ticks); each
// section is React.memo on that data, so collapsed sections never re-render on the tick.
import React, { memo, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { Card, F, Muted, tap } from '@/components/ui';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { fitName, NAME_ROOM, NAME_SCALE_CAP, nameScale, teamA11yName } from '@/components/nameFit';
import { DEPT_COLORS } from '@/components/Grounds';
import { countRender } from '@/components/renderCount';
import { RoleChip } from '@/components/league';
import { DEV_LABEL, teamOverview, type OverviewDept, type OverviewTeam } from '@/game/league/views';
import type { Game } from '@/game/engine';

const DEV_PAGE = 20;
type Roster = (ids: number[]) => React.ReactNode;
/** Per-team "Train <team>" action (same CostBtn, cost and behaviour as before L1). */
type Train = (ids: number[], label: string, testID: string) => React.ReactNode;

const openTeam = (id: number) => { tap(); router.push({ pathname: '/team/[id]', params: { id: String(id) } }); };

export function TeamOverview({ game, openDept, renderRoster, renderTrain }: { game: Game; openDept: number | null; renderRoster: Roster; renderTrain: Train }) {
  const depts = teamOverview(game);
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set(openDept === null ? [] : [openDept]));
  const toggle = (d: number) => setOpen((cur) => { const n = new Set(cur); if (n.has(d)) n.delete(d); else n.add(d); return n; });
  return (
    <Card>
      {depts.map((dep) => (
        <DeptSection key={dep.d} dep={dep} open={open.has(dep.d)} onToggle={toggle}
          // Only an open section gets the roster renderer, so collapsed ones keep equal props.
          renderRoster={open.has(dep.d) ? renderRoster : undefined} renderTrain={open.has(dep.d) ? renderTrain : undefined} />
      ))}
    </Card>
  );
}

const DeptSection = memo(function DeptSection({ dep, open, onToggle, renderRoster, renderTrain }: { dep: OverviewDept; open: boolean; onToggle: (d: number) => void; renderRoster?: Roster; renderTrain?: Train }) {
  countRender(`dept-${dep.d}${open ? '-open' : ''}`);
  const c = useColors();
  const [devOpen, setDevOpen] = useState(false);
  const [shown, setShown] = useState(DEV_PAGE);
  const [spareOpen, setSpareOpen] = useState(false);
  const locked = dep.teams === 0 && dep.players === 0;
  const summary = locked ? 'Locked' : `${dep.teams} ${dep.teams === 1 ? 'team' : 'teams'} · ${dep.players} ${dep.players === 1 ? 'player' : 'players'}`;
  return (
    <View style={{ borderTopWidth: dep.d === 0 ? 0 : 1, borderColor: c.border }}>
      <Pressable testID={`overview-dept-${dep.d}`} accessibilityRole="button" accessibilityState={{ expanded: open, disabled: locked }} disabled={locked}
        accessibilityLabel={`${dep.label}: ${summary}`} onPress={() => { tap(); onToggle(dep.d); }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ width: 6, height: 28, borderRadius: 3, backgroundColor: DEPT_COLORS[dep.d] }} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.b, fontSize: 16, color: locked ? c.unavailableForeground : c.foreground }}>{dep.label}</Text>
          <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{summary}</Text>
        </View>
        {!locked && <Text style={{ fontFamily: F.b, fontSize: 16, color: c.mutedForeground }}>{open ? '▾' : '▸'}</Text>}
      </Pressable>
      {open && (
        <View style={{ paddingBottom: 8 }}>
          {dep.ladder.map((t) => <TeamRow key={t.id} t={t} renderRoster={renderRoster} renderTrain={renderTrain} />)}
          {dep.ladder.length === 0 && <Muted>No team yet.</Muted>}
          {dep.dev && (
            <View style={{ marginTop: 4, marginLeft: 12, borderLeftWidth: 2, borderColor: c.border, paddingLeft: 10 }}>
              <Pressable testID={`overview-dev-${dep.d}`} accessibilityRole="button" accessibilityState={{ expanded: devOpen }}
                accessibilityLabel={`${DEV_LABEL}: ${dep.dev.count} teams${dep.dev.best ? `, ${dep.dev.best}` : ''}`}
                onPress={() => { tap(); setDevOpen(!devOpen); }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, opacity: pressed ? 0.7 : 1 })}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{DEV_LABEL} · {dep.dev.count} {dep.dev.count === 1 ? 'team' : 'teams'}</Text>
                  {dep.dev.best && <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{dep.dev.best}</Text>}
                </View>
                <Text style={{ fontFamily: F.b, fontSize: 14, color: c.mutedForeground }}>{devOpen ? '▾' : '▸'}</Text>
              </Pressable>
              {devOpen && dep.dev.teams.slice(0, shown).map((t) => <TeamRow key={t.id} t={t} renderRoster={renderRoster} renderTrain={renderTrain} />)}
              {devOpen && dep.dev.count > shown && (
                <Pressable accessibilityRole="button" onPress={() => { tap(); setShown(shown + DEV_PAGE); }} style={{ minHeight: 44, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: F.b, fontSize: 13, color: c.primary }}>Show {Math.min(DEV_PAGE, dep.dev.count - shown)} more of {dep.dev.count - shown}</Text>
                </Pressable>
              )}
            </View>
          )}
          {dep.spareIds.length > 0 && (
            <View style={{ marginTop: 4 }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: spareOpen }} onPress={() => { tap(); setSpareOpen(!spareOpen); }}
                style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
                <Text style={{ flex: 1, fontFamily: F.s, fontSize: 13, color: c.mutedForeground }}>Training squad · {dep.spareIds.length} without a team</Text>
                <Text style={{ fontFamily: F.b, fontSize: 14, color: c.mutedForeground }}>{spareOpen ? '▾' : '▸'}</Text>
              </Pressable>
              {spareOpen && renderRoster?.(dep.spareIds)}
            </View>
          )}
        </View>
      )}
    </View>
  );
});

const TeamRow = memo(function TeamRow({ t, renderRoster, renderTrain }: { t: OverviewTeam; renderRoster?: Roster; renderTrain?: Train }) {
  const c = useColors();
  const nameFit = useFeatureFlag('ui.nameFit'); // TF-A-06: two lines instead of an ellipsis; OFF = RC
  const win = useWindowDimensions();
  // Development rows: indented and a wider "D · Dev" chip, so up to 3 lines.
  const fit = nameFit ? fitName(t.name, 15, NAME_ROOM.overview(win.width, t.role === 'Dev'), nameScale(win.fontScale), t.role === 'Dev' ? 3 : 2) : null;
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderTopWidth: 1, borderColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56 }}>
        <Pressable testID={`overview-team-${t.id}`} accessibilityRole="button" accessibilityState={{ expanded: open }}
          accessibilityLabel={`${nameFit && t.role ? teamA11yName(t.full, t.slot, t.role === 'Dev') : `${t.full}${t.role ? (t.role === 'Dev' ? ', Development League' : `, role ${t.slot}`) : ''}`}. ${t.status}. ${t.players} players${t.short ? `, needs ${t.need}` : ''}.`}
          accessibilityHint="Shows the players and the Train team action" onPress={() => { tap(); setOpen(!open); }}
          style={({ pressed }) => ({ flex: 1, paddingVertical: 6, gap: 2, opacity: pressed ? 0.7 : 1 })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text maxFontSizeMultiplier={fit ? NAME_SCALE_CAP : undefined} style={{ flexShrink: 1, fontFamily: F.b, fontSize: fit ? fit.size : 15, color: c.foreground }} numberOfLines={fit ? fit.lines : 1}>{t.name}</Text>
            <RoleChip role={t.role} slot={t.slot} />
          </View>
          <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }} numberOfLines={nameFit ? 2 : 1}>
            {t.status} · <Text style={{ color: t.short ? c.destructive : c.mutedForeground }}>{t.players}/{t.need} players</Text>
          </Text>
        </Pressable>
        {t.id > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Open ${t.name} team page`} onPress={() => openTeam(t.id)} hitSlop={8}
            style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.b, fontSize: 18, color: c.mutedForeground }}>›</Text>
          </Pressable>
        )}
      </View>
      {open && t.playerIds.length > 0 && renderTrain && <View style={{ paddingBottom: 6 }}>{renderTrain(t.playerIds, `Train ${t.name}`, `upgrade-team-${t.id}`)}</View>}
      {open && renderRoster?.(t.playerIds)}
    </View>
  );
});
