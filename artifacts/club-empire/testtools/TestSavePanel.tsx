// "Load test save" card on More. TestFlight build A only (EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true + staging API).
// Reachable only through components/testSaveEntry.ts; absent from builds without the flag.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Btn, Card, F, Muted } from '@/components/ui';
import { useGameActions } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { TEST_SAVE_FIXTURES } from './fixtures';
import { currentTestEnvironment } from './runtime';
import { readMeta, stageRestore, stageTestSave, type TestEnvironment, type TestSlotMeta } from './testSave';

function confirm(title: string, body: string, yes: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`)) onYes();
    return;
  }
  Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: yes, onPress: onYes }]);
}

export function TestSavePanel() {
  const c = useColors();
  const { retry, notify } = useGameActions();
  const [env, setEnv] = useState<TestEnvironment | null>(null);
  const [meta, setMeta] = useState<TestSlotMeta | null>(null);
  const [pasted, setPasted] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void Promise.all([currentTestEnvironment(), readMeta(AsyncStorage)]).then(([e, m]) => { if (live) { setEnv(e); setMeta(m); } });
    return () => { live = false; };
  }, []);

  const load = useCallback((label: string, read: () => string) => {
    if (!env?.ok) return;
    confirm('Load test save?',
      'Your current save is backed up first and is not changed while the test save is active. Purchases are never imported. Use "Restore previous save" to go back.',
      'Load', () => {
        setBusy(true);
        setError(null);
        void (async () => {
          try {
            const r = await stageTestSave(AsyncStorage, read(), label, Date.now(), env);
            notify(r.stripped.length ? `Test save loaded (purchase fields removed: ${r.stripped.join(', ')})` : 'Test save loaded');
            retry();
          } catch (e) {
            setError(e instanceof Error ? e.message : 'The test save could not be loaded.');
            setBusy(false);
          }
        })();
      });
  }, [env, notify, retry]);

  const restore = useCallback(() => {
    confirm('Restore previous save?', 'The test save is left behind and your previous save is loaded again.', 'Restore', () => {
      setBusy(true);
      void stageRestore(AsyncStorage).then(() => retry(), (e) => { setError(e instanceof Error ? e.message : 'Restore failed.'); setBusy(false); });
    });
  }, [retry]);

  if (!env || !meta) return <Card title="Test build: load test save"><Muted>Checking environment…</Muted></Card>;
  return (
    <Card title="Test build: load test save">
      {!env.ok ? (
        <Muted>{env.reason}</Muted>
      ) : (
        <>
          <Muted>API: {env.host}. {meta.active ? `Test save active: ${meta.label ?? 'pasted save'}. Your previous save is untouched.` : 'Playing your own save.'}</Muted>
          {meta.lastRestore && !meta.active && (
            <Muted>Last restore: {meta.lastRestore === 'identical' ? 'previous save verified unchanged' : meta.lastRestore === 'no-production-save' ? 'there was no previous save' : 'previous save differs from its backup (backup kept on this device)'}.</Muted>
          )}
          {meta.active && <Btn testID="test-save-restore" kind="danger" label="Restore previous save" disabled={busy} onPress={restore} />}
          {TEST_SAVE_FIXTURES.map((f) => (
            <Btn key={f.id} small kind="dark" testID={`test-save-${f.id}`} label={f.label} disabled={busy} onPress={() => load(f.label, f.load)} />
          ))}
          <Text style={{ fontFamily: F.s, fontSize: 13, color: c.foreground }}>Or paste a save (JSON)</Text>
          <TextInput value={pasted} onChangeText={setPasted} multiline autoCapitalize="none" autoCorrect={false} placeholder="{ ... }"
            testID="test-save-paste"
            style={{ minHeight: 80, maxHeight: 160, borderWidth: 1, borderColor: c.border, borderRadius: 8, padding: 8, fontFamily: F.m, fontSize: 11, color: c.foreground, backgroundColor: c.background }} />
          <Btn small kind="dark" testID="test-save-load-pasted" label="Load pasted save" disabled={busy || !pasted.trim()} onPress={() => load('Pasted save', () => pasted)} />
          {error && <Muted>{error}</Muted>}
        </>
      )}
    </Card>
  );
}
