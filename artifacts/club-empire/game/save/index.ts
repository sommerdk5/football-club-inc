// Save framework (Master spec A §4). Public API: CLAUDE_REVIEW/impl/kontrakter/wp02-save-api.md.
// The loader integration (write-then-swap, pre-migration copy, NewerSaveError) is in
// game/savePersistence.ts (loadSave(..., { framework: true })).
export * from './schema';
export * from './sections';
export * from './clk';
export * from './watermark';
export * from './migrations';
export * from './hash';
export * from './budget';
export * from './transfer';
