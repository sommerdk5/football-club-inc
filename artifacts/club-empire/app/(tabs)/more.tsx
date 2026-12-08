import React, { useMemo, useRef, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Config } from '@/game/config';
import { MILESTONES } from '@/game/engine';
import { simulate, simulateSeasonsCarry, type SimRow } from '@/game/sim';
import type { Game } from '@/game/engine';
import { money, PauseWhenBlurred, useGameActions, useGameSelector, useGameSnapshot, useGameUi } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { Bar, Btn, Card, F, Muted, Screen, Seg } from '@/components/ui';
import { ClubForm } from '@/components/ClubForm';
import { TestSaveEntry } from '@/components/testSaveEntry';
import { router } from 'expo-router';
import { HISTORY_ROUTE, historySlotShowsHub, moreSlotFor, sectionsFor } from '@/components/navShell';
import { HistoryScreen } from '@/components/history/HistoryScreen';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { PRIVACY_POLICY_URL } from '@/game/contracts/privacy';
import { fs } from '@/components/typography';

function confirm(title: string, body: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`)) onYes();
    return;
  }
  Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: onYes }]);
}

function ConfigEditor() {
  const c = useColors();
  const { dispatch, notify } = useGameActions();
  const config = useGameSelector((g) => g.config);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const cfg = config as unknown as Record<string, unknown>;
  const fields: { path: string; value: string }[] = [];
  for (const [k, v] of Object.entries(cfg)) {
    if (typeof v === 'number') fields.push({ path: k, value: String(v) });
    else if (Array.isArray(v)) fields.push({ path: k, value: v.join(', ') });
    else if (v && typeof v === 'object') for (const [k2, v2] of Object.entries(v as Record<string, number>)) fields.push({ path: `${k}.${k2}`, value: String(v2) });
  }
  const apply = () => {
    const next = JSON.parse(JSON.stringify(config)) as Record<string, unknown>;
    for (const [path, raw] of Object.entries(draft)) {
      const [a, b] = path.split('.');
      const orig = b ? (next[a] as Record<string, unknown>)[b] : next[a];
      if (Array.isArray(orig)) {
        const arr = raw.split(',').map((x) => Number(x.trim()));
        if (arr.length !== orig.length || arr.some((x) => !Number.isFinite(x))) return dispatchMsg(`${path}: needs ${orig.length} numbers`);
        next[a] = arr;
      } else {
        const n = Number(raw);
        if (!Number.isFinite(n)) return dispatchMsg(`${path}: not a number`);
        if (b) (next[a] as Record<string, number>)[b] = n; else next[a] = n;
      }
    }
    dispatch({ type: 'config', config: next as unknown as Config });
    setDraft({});
  };
  const dispatchMsg = (m: string) => notify(m);
  return (
    <View style={{ gap: 8 }}>
      {fields.map((f) => (
        <View key={f.path} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ flex: 1, fontFamily: F.m, fontSize: 12, color: c.foreground }}>{f.path}</Text>
          <TextInput value={draft[f.path] ?? f.value} onChangeText={(t) => setDraft((d) => ({ ...d, [f.path]: t }))}
            keyboardType={f.value.includes(',') ? 'default' : 'numbers-and-punctuation'}
            style={{ flex: 1.3, borderWidth: 1, borderColor: draft[f.path] !== undefined ? c.primary : c.border, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, fontFamily: F.m, fontSize: 12, color: c.foreground, backgroundColor: c.background }} />
        </View>
      ))}
      <Btn testID="apply-config" label={`Apply ${Object.keys(draft).length} change(s)`} disabled={!Object.keys(draft).length} reason="Edit a value first" onPress={apply} />
    </View>
  );
}

function EconomySim() {
  const c = useColors();
  const config = useGameSelector((g) => g.config);
  const live = useGameSnapshot();
  const [rows, setRows] = useState<{ period: number; cash: number; net: number; players: number }[] | null>(null);
  const season = config.matchMinutes * config.matchesPerSeason;
  const run = () => {
    // Project from the live game (current cash) at press time.
    const game = live();
    const out: { period: number; cash: number; net: number; players: number }[] = [];
    for (const n of [1, 5, 10, 25, 50, 100]) out.push({ period: n, ...simulate(game, season * n) });
    setRows(out);
  };
  return (
    <View style={{ gap: 8 }}>
      <Muted>Projects cash only, using current config and automatic behavior, over 100 periods of {season} minutes each. This is NOT a match simulation.</Muted>
      <Btn testID="run-sim" kind="dark" label="Run economy projection" onPress={run} />
      {rows?.map((r) => (
        <View key={r.period} style={{ flexDirection: 'row' }}>
          <Text style={{ flex: 1, fontFamily: F.s, color: c.foreground }}>Period {r.period}</Text>
          <Text style={{ flex: 1.3, fontFamily: F.m, color: c.foreground }}>{money(r.cash)}</Text>
          <Text style={{ flex: 1.1, fontFamily: F.m, color: r.net >= 0 ? c.positive : c.destructive }}>{money(r.net)}/m</Text>
          <Text style={{ flex: 0.7, fontFamily: F.m, color: c.mutedForeground, textAlign: 'right' }}>{r.players}p</Text>
        </View>
      ))}
    </View>
  );
}

const PICK = new Set([1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100]);
function SeasonSim() {
  const c = useColors();
  const live = useGameSnapshot();
  const [rows, setRows] = useState<SimRow[]>([]);
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);
  const cancel = useRef(false);
  const run = () => {
    cancel.current = false;
    setRunning(true); setRows([]); setDone(0);
    let g: Game = JSON.parse(JSON.stringify(live()));
    let n = 0, mins = 0;
    const acc: SimRow[] = [];
    const step = () => {
      if (cancel.current) { setRunning(false); return; }
      const r = simulateSeasonsCarry(g, 5, 'manager');
      g = r.game;
      for (const row of r.rows) { n++; acc.push({ ...row, minutes: row.minutes + mins }); }
      mins = acc.length ? acc[acc.length - 1].minutes : mins;
      setDone(n); setRows([...acc]);
      if (n >= 100 || !r.rows.length) { setRunning(false); return; }
      setTimeout(step, 16);
    };
    setTimeout(step, 30);
  };
  const shown = rows.filter((r, i) => PICK.has(i + 1));
  return (
    <View style={{ gap: 8 }}>
      <Muted>Manager autopilot plays 100 seasons from a copy of your current club. Your real save is not touched.</Muted>
      <Btn testID="run-seasons" kind="dark" label={running ? 'Stop' : 'Simulate 100 seasons'} sub={running ? `${done}/100 seasons` : undefined}
        onPress={() => { if (running) cancel.current = true; else run(); }} />
      {(running || done > 0) && <Bar value={done / 100} color={c.primary} />}
      {shown.length > 0 && (
        <View style={{ flexDirection: 'row' }}>
          {['#', 'Div', 'Pos', 'Cash', 'Fans', 'Str', 'Hours'].map((h, i) => <Text key={h} style={{ flex: i === 3 ? 1.4 : 1, fontFamily: F.b, fontSize: fs(11), color: c.mutedForeground }}>{h}</Text>)}
        </View>
      )}
      {shown.map((r) => (
        <View key={r.season} style={{ flexDirection: 'row' }}>
          {[String(r.season), String(r.division), String(r.position), money(r.cash), String(r.fans), r.strength.toFixed(1), (r.minutes / 60).toFixed(1)].map((v, i) => (
            <Text key={i} style={{ flex: i === 3 ? 1.4 : 1, fontFamily: i ? F.m : F.s, fontSize: 12, color: c.foreground, fontVariant: ['tabular-nums'] }}>{v}</Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export default function MoreRoute() {
  // WP06 (A-NAV-01/04/05): with nav.tabsV2 ON this tab slot is History; More content moves to
  // /settings behind the gear. OFF = the RC More screen.
  const tabsV2 = useFeatureFlag('nav.tabsV2');
  const historyHub = useFeatureFlag('history.hub'); // WP14a hub in the History slot
  if (historySlotShowsHub(tabsV2, historyHub)) return <PauseWhenBlurred><HistoryScreen /></PauseWhenBlurred>;
  return <PauseWhenBlurred><MoreScreen screen={moreSlotFor(tabsV2)} /></PauseWhenBlurred>;
}

const TITLES = { rcMore: 'More', settings: 'Settings', history: 'History' } as const;

/** Settings (A-NAV-04) is a stack screen: plain scroll body under the native header (no HUD twice). */
function SettingsBody({ children }: { title: string; children: React.ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 40, gap: 12 }} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

// `beforeDanger`: round 3 F7 (app/settings.tsx) places the Support card here; undefined = RC.
export function MoreScreen({ screen = 'rcMore', beforeDanger }: { screen?: 'rcMore' | 'settings' | 'history'; beforeDanger?: React.ReactNode }) {
  const c = useColors();
  const { dispatch, setSpeed, devAdvance, reset } = useGameActions();
  const { speed } = useGameUi();
  // Milestones and identity do not depend on the per-second fields.
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const [editing, setEditing] = useState(false);
  const milestones = useMemo(() => MILESTONES, []);
  const privacyPolicy = useFeatureFlag('settings.privacyPolicy');
  const historyHub = useFeatureFlag('history.hub');
  const sections = sectionsFor(screen, { privacyPolicy, historyHub });
  const Container = screen === 'settings' ? SettingsBody : Screen;
  return (
    <Container title={TITLES[screen]}>
      {sections.includes('identity') && <Card title="Club identity" right={!editing ? <Btn small kind="ghost" label="Edit" onPress={() => setEditing(true)} testID="edit-club" /> : undefined}>
        {editing ? (
          <ClubForm initial={game.club} submitLabel="Save club" onSubmit={(club) => { dispatch({ type: 'club', club }); setEditing(false); }} onSkip={undefined} />
        ) : <Muted>{game.club.name} ({game.club.shortName}) · {game.club.crest} crest</Muted>}
      </Card>}

      {sections.includes('historyLink') && <Card title="History">
        <Muted>Milestones, trophies and records are in History.</Muted>
        <Btn label="Open History ›" kind="ghost" small testID="more-history" onPress={() => router.push(HISTORY_ROUTE)} />
      </Card>}
      {sections.includes('milestones') && <Card title="Milestones">
        {milestones.map((m) => {
          const done = game.claimed.includes(m.id);
          const ok = m.eligible(game);
          return (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: done ? 0.55 : 1 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.s, fontSize: 15, color: c.foreground }}>{m.title}</Text>
                <Muted>{m.description}</Muted>
              </View>
              <Btn small kind={ok && !done ? 'gold' : 'ghost'} testID={`claim-${m.id}`} label={done ? 'Claimed' : money(m.reward)}
                disabled={done || !ok} reason={done ? 'Already claimed' : 'Not reached yet'}
                onPress={() => dispatch({ type: 'claim', id: m.id })} />
            </View>
          );
        })}
      </Card>}
      {/* WP14 seam: the History hub (history.hub, A-NAV-05/06) renders here when screen === 'history'. */}

      {sections.includes('developer') && __DEV__ && (
        <>
          <Card title="Developer: speed and time">
            <Muted>Session only. Speed resets when the app restarts.</Muted>
            <Seg options={[1, 10, 100] as const} value={speed as 1 | 10 | 100} onChange={setSpeed} testID="speed" labels={['x1', 'x10', 'x100']} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[[60, '+1 min'], [600, '+10 min'], [3600, '+1 h']].map(([s, l]) => (
                <View key={s} style={{ flex: 1 }}><Btn small kind="dark" testID={`advance-${s}`} label={l as string} onPress={() => devAdvance(s as number)} /></View>
              ))}
            </View>
          </Card>
          <Card title="Developer: season simulation"><SeasonSim /></Card>
          <Card title="Developer: economy projection"><EconomySim /></Card>
          <Card title="Developer: config"><ConfigEditor /></Card>
        </>
      )}

      {sections.includes('testSave') && TestSaveEntry && <TestSaveEntry />}

      {sections.includes('privacy') && <Card title="Privacy">
        <Muted>How Football Club Inc. handles data, ads and purchases.</Muted>
        <Btn testID="privacy-policy" kind="ghost" label="Privacy policy" onPress={() => { Linking.openURL(PRIVACY_POLICY_URL).catch(() => {}); }} />
      </Card>}

      {beforeDanger}

      {sections.includes('danger') && <Card title="Danger zone">
        <Muted>Wipes your club and starts over. This cannot be undone.</Muted>
        <Btn testID="reset" kind="danger" label="Reset club" onPress={() => confirm('Reset club?', 'All progress and current cash, including unspent Club Cash, will be lost.', reset)} />
      </Card>}
    </Container>
  );
}
