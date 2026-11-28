import React, { useMemo, useState } from 'react';
import { Alert, Platform, Text, TextInput, View } from 'react-native';
import type { Config } from '@/game/config';
import { MILESTONES, simulate } from '@/game/engine';
import { money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Btn, Card, F, Muted, Screen, Seg } from '@/components/ui';
import { ClubForm } from '@/components/ClubForm';

function confirm(title: string, body: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`)) onYes();
    return;
  }
  Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: onYes }]);
}

function ConfigEditor() {
  const c = useColors();
  const { game, dispatch, notify } = useGame();
  const [draft, setDraft] = useState<Record<string, string>>({});
  if (!game) return null;
  const cfg = game.config as unknown as Record<string, unknown>;
  const fields: { path: string; value: string }[] = [];
  for (const [k, v] of Object.entries(cfg)) {
    if (typeof v === 'number') fields.push({ path: k, value: String(v) });
    else if (Array.isArray(v)) fields.push({ path: k, value: v.join(', ') });
    else if (v && typeof v === 'object') for (const [k2, v2] of Object.entries(v as Record<string, number>)) fields.push({ path: `${k}.${k2}`, value: String(v2) });
  }
  const apply = () => {
    const next = JSON.parse(JSON.stringify(game.config)) as Record<string, unknown>;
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
  const { game } = useGame();
  const [rows, setRows] = useState<{ period: number; cash: number; net: number; players: number }[] | null>(null);
  if (!game) return null;
  const season = game.config.matchMinutes * game.config.matchesPerSeason;
  const run = () => {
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

export default function MoreScreen() {
  const c = useColors();
  const { game, dispatch, speed, setSpeed, devAdvance, reset } = useGame();
  const [editing, setEditing] = useState(false);
  const milestones = useMemo(() => MILESTONES, []);
  if (!game) return null;
  return (
    <Screen title="More">
      <Card title="Club identity" right={!editing ? <Btn small kind="ghost" label="Edit" onPress={() => setEditing(true)} testID="edit-club" /> : undefined}>
        {editing ? (
          <ClubForm initial={game.club} submitLabel="Save club" onSubmit={(club) => { dispatch({ type: 'club', club }); setEditing(false); }} onSkip={undefined} />
        ) : <Muted>{game.club.name} ({game.club.shortName}) · {game.club.crest} crest</Muted>}
      </Card>

      <Card title="Milestones">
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
      </Card>

      {__DEV__ && (
        <>
          <Card title="Developer: speed and time">
            <Muted>Session only. Speed resets when the app restarts.</Muted>
            <Seg options={[1, 10, 100] as const} value={speed as 1 | 10 | 100} onChange={setSpeed} labels={['x1', 'x10', 'x100']} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[[60, '+1 min'], [600, '+10 min'], [3600, '+1 h']].map(([s, l]) => (
                <View key={s} style={{ flex: 1 }}><Btn small kind="dark" label={l as string} onPress={() => devAdvance(s as number)} /></View>
              ))}
            </View>
          </Card>
          <Card title="Developer: economy projection"><EconomySim /></Card>
          <Card title="Developer: config"><ConfigEditor /></Card>
        </>
      )}

      <Card title="Danger zone">
        <Muted>Wipes your club and starts over. This cannot be undone.</Muted>
        <Btn testID="reset" kind="danger" label="Reset club" onPress={() => confirm('Reset club?', 'All progress will be lost.', reset)} />
      </Card>
    </Screen>
  );
}
