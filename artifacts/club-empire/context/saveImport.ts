// WP02 #5 (wiring only, no UI): import a save file into the D7 test slot. `deviceStorage` is the
// BASE storage (AsyncStorage), so the device's purchase history is merged (R1/R5) and a file can
// never re-credit or drop a purchase. Same constant-folded gate as game/testSaveGate.ts: in every
// other build this is `null` and game/save/transfer.ts is not bundled (A-SAV-44).
// The slot is what gameSaveStorage resolves: only an ACTIVE test slot (which the test tool turns
// on after its own environment check) is `testSlot: true`; with the base storage importSave
// refuses (fail closed). No import of the D7 tool folder here (testSave check allow-list).
// The UI (share sheet, new Expo deps) needs owner approval and is not part of this change.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SaveStorage } from '@/game/savePersistence';
import { gameSaveStorage } from '@/game/testSaveGate';

export type ImportIntoTestSlot = (text: string, now: number) => Promise<{ backupKey: string | null; schemaId: string }>;

export const importIntoTestSlot: ImportIntoTestSlot | null =
  process.env.EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true' && process.env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed' && process.env.EXPO_PUBLIC_DOMAIN !== 'club-empire.replit.app'
    ? async (text, now) => {
      const transfer = require('../game/save/transfer') as typeof import('../game/save/transfer');
      const base: SaveStorage = AsyncStorage;
      const slot = await gameSaveStorage(base);
      const isSlot = (slot as { testSlot?: unknown }).testSlot === true;
      const gate = transfer.importGateFromEnv(undefined, isSlot);
      const r = await transfer.importSave(slot as import('../game/save/transfer').TestSlotStorage, text, { now, gate, deviceStorage: base });
      return { backupKey: r.backupKey, schemaId: r.schema.id };
    }
    : null;
