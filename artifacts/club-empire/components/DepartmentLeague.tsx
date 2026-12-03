// League card on a youth department page (Squad tab, owner requirement U1; 04-ux-ui.md §4.5).
// Format, the department's A/B/C tables with zones, next match, form, walkover warnings and a
// compact Development League section. Thin: data from departmentLeague().
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { DEPARTMENTS } from '@/game/config';
import { canPromote, type Game } from '@/game/engine';
import { useGameActions } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Btn, Card, F, Muted, Seg, tap } from '@/components/ui';
import { DEPT_COLORS } from '@/components/Grounds';
import { DeptChips, FormChips, LeagueTable, WalkoverWarning } from '@/components/league';
import { DEV_LABEL, departmentLeague, tableWindow, UI_EXTRAS } from '@/game/league/views';
import { ordinal } from '@/game/engine';

const openTeam = (id: number) => { tap(); router.push({ pathname: '/team/[id]', params: { id: String(id) } }); };

export function DepartmentLeague({ game, d }: { game: Game; d: number }) {
  const c = useColors();
  const { dispatch } = useGameActions();
  const v = departmentLeague(game, d);
  const [pick, setPick] = useState(0);
  const [devOpen, setDevOpen] = useState(false);
  if (!v) return null;
  const ladder = v.teams.filter((t) => !t.development);
  const table = v.tables[Math.min(pick, v.tables.length - 1)];
  // Walkover fix: promote the ready players of the department below (green primary action).
  const below = d > 0 ? game.players.filter((p) => p.department === d - 1 && canPromote(game, p)) : [];
  const stripe = DEPT_COLORS[d];
  return (
    <>
      <Card style={{ backgroundColor: c.secondary, borderColor: c.navySoft }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 4, borderRadius: 2, backgroundColor: stripe }} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: F.b, fontSize: 11, letterSpacing: 1.6, color: c.accent }}>{v.league.toUpperCase()} · {v.format} · SEASON {v.season}</Text>
            <Text accessibilityRole="header" style={{ fontFamily: F.b, fontSize: 20, color: c.secondaryForeground }}>
              {v.teams.length} {v.teams.length === 1 ? 'team' : 'teams'} · {v.players} {v.players === 1 ? 'player' : 'players'}
            </Text>
            <Text style={{ fontFamily: F.m, fontSize: 12, color: c.secondaryForeground, opacity: 0.85 }}>
              Round {Math.min(v.round + 1, v.rounds)} of {v.rounds} · the best players play automatically
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ladder.map((t) => (
            <Pressable key={t.id} testID={`dept-team-${t.id}`} accessibilityRole="button" accessibilityHint="Opens team details"
              accessibilityLabel={`${t.name}. ${t.status}.${t.form ? '' : ' No matches yet.'}`}
              onPress={() => openTeam(t.id)}
              style={({ pressed }) => ({ flexGrow: 1, minWidth: 140, minHeight: 56, backgroundColor: c.navySoft, borderRadius: 12, padding: 8, gap: 4, opacity: pressed ? 0.8 : 1 })}>
              <Text style={{ fontFamily: F.b, fontSize: 10, letterSpacing: 1.2, color: c.accent }}>{t.name.toUpperCase()}{t.registered ? ` · DIV ${t.div}` : ''}</Text>
              {t.registered ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontFamily: F.b, fontSize: 17, color: c.secondaryForeground }}>{t.pos ? ordinal(t.pos) : '–'}</Text>
                  {t.zone && <Text style={{ fontFamily: F.b, fontSize: 12, color: t.zone === 'up' ? c.mint : c.rose }}>{t.zone === 'up' ? '▲' : '▼'}</Text>}
                  {t.form ? <View style={{ backgroundColor: c.card, borderRadius: 6, padding: 2 }}><FormChips form={t.form.slice(-3)} size={18} /></View> : null}
                </View>
              ) : (
                <Text style={{ fontFamily: F.m, fontSize: 12, color: c.secondaryForeground }} numberOfLines={2}>{t.status}</Text>
              )}
              {UI_EXTRAS.nextAmbition && <Text style={{ fontFamily: F.r, fontSize: 11, color: c.secondaryForeground, opacity: 0.85 }} numberOfLines={2}><Text style={{ color: c.accent, fontFamily: F.b }}>NEXT </Text>{t.ambition}</Text>}
            </Pressable>
          ))}
        </View>
      </Card>

      {v.warnings.map((w) => (
        <WalkoverWarning key={w.teamId} risk={w}
          promoteLabel={below.length ? `Promote ${below.length} ready from ${DEPARTMENTS[d - 1]}` : undefined}
          onPromote={below.length ? () => dispatch({ type: 'promote', ids: below.map((p) => p.id) }) : undefined} />
      ))}

      {table ? (
        <Card kicker="Your league tables" title={v.league}>
          {v.tables.length > 1 && (v.tables.length <= 3
            ? <Seg testID="dept-table" options={v.tables.map((_, i) => i)} value={Math.min(pick, v.tables.length - 1)} onChange={setPick} labels={v.tables.map((t) => t.label)} />
            : <DeptChips chips={v.tables.map((t, i) => ({ d: i, label: t.label, count: t.rows.find((r) => r.own)?.pos ?? 0 }))} value={Math.min(pick, v.tables.length - 1)} onChange={setPick} />)}
          <LeagueTable rows={tableWindow(table.rows, 5)} legend={table.legend} compact />
          <Btn small kind="ghost" testID="dept-full-table" label="Full table & fixtures ›" onPress={() => openTeam(table.teamId)} />
          {table.next && (
            <View accessible accessibilityLabel={`Next match: ${table.next.home ? 'home against' : 'away at'} ${table.next.opponent}${table.next.walkover ? ', walkover risk' : table.next.winPct !== null ? `, win chance ${Math.round(table.next.winPct * 100)} percent` : ''}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderColor: c.border, paddingTop: 8 }}>
              <Text style={{ fontFamily: F.b, fontSize: 11, letterSpacing: 1.2, color: c.mutedForeground }}>NEXT</Text>
              <Text style={{ flex: 1, fontFamily: F.s, fontSize: 14, color: c.foreground }} numberOfLines={1}>{table.next.home ? 'vs' : 'at'} {table.next.opponent}</Text>
              <Text style={{ fontFamily: F.b, fontSize: 16, color: table.next.walkover ? c.destructive : c.turfDark }}>
                {table.next.walkover ? 'W/O' : table.next.winPct !== null ? `${Math.round(table.next.winPct * 100)}%` : ''}
              </Text>
            </View>
          )}
        </Card>
      ) : (
        <Card kicker={`${v.league} · ${v.format}`} title="Not in the league yet">
          <Muted>{ladder[0]?.status ?? `Field ${v.format} to play.`} Teams register at the start of a season with a full side and enter the bottom division.</Muted>
        </Card>
      )}

      {v.dev && (
        <Card>
          <Pressable testID={`dept-dev-${d}`} accessibilityRole="button" accessibilityState={{ expanded: devOpen }}
            accessibilityLabel={`${DEV_LABEL}: ${v.dev.teams.length} teams, latest ${v.dev.w} won, ${v.dev.d} drew, ${v.dev.l} lost`}
            onPress={() => { tap(); setDevOpen(!devOpen); }} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 }}>
            <Text style={{ flex: 1, fontFamily: F.s, fontSize: 14, color: c.foreground }}>{DEV_LABEL} · {v.dev.teams.length} teams · {v.dev.w}W {v.dev.d}D {v.dev.l}L</Text>
            <Text style={{ fontFamily: F.b, fontSize: 12, color: c.primary }}>{devOpen ? 'Hide' : 'Show'}</Text>
          </Pressable>
          {devOpen && v.dev.teams.map((t) => (
            <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`${t.name}. ${t.status}`} onPress={() => openTeam(t.id)}
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8, borderTopWidth: 1, borderColor: c.border }}>
              <Text style={{ flex: 1, fontFamily: F.m, fontSize: 13, color: c.foreground }}>{t.name} · {t.status}</Text>
              <FormChips form={t.form.slice(-3)} size={18} empty="" />
            </Pressable>
          ))}
          <Muted>Extra teams play matched opponents: no promotion, but results and history count.</Muted>
        </Card>
      )}
    </>
  );
}
