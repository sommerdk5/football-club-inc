// The exact frozen-oracle header of every vendored RC 1.2.0 file (shared by tests/rc120/vendor-rc120.mjs
// and game/rc120-oracle.check.ts, which compares the header byte for byte, so nothing can be
// injected above the end marker).
export const RC120_COMMIT = '390eac2';
export const HEADER_END = '// @rc120-oracle-end-header';
export const header = (p) => [
  `// FROZEN ORACLE - NEVER EDIT THIS FILE.`,
  `// Verbatim copy of ${p} from RC 1.2.0 (commit ${RC120_COMMIT}, Build A), vendored by tests/rc120/vendor-rc120.mjs.`,
  `// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.`,
  HEADER_END,
  '',
].join('\n');
