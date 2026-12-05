// Save framework (Master spec A §4). Public API: CLAUDE_REVIEW/impl/kontrakter/wp02-save-api.md.
// The loader integration (write-then-swap, pre-migration copy, NewerSaveError) is in
// game/savePersistence.ts (loadSave(..., { framework: true })).
// transfer.ts (export/import, test builds only) is deliberately NOT re-exported: import it
// explicitly, behind the D7 build-time gate, so production bundles never contain it.
export * from './schema';
export * from './sections';
export * from './clk';
export * from './watermark';
export * from './migrations';
export * from './hash';
export * from './budget';
export * from './copies';
