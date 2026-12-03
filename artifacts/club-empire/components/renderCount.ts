// Dev measurement hook (screenshot harness): counts renders per key when the harness sets
// globalThis.__FCI_RENDERS__ = {}. In the app it is one property read per render.
export function countRender(key: string) {
  const r = (globalThis as { __FCI_RENDERS__?: Record<string, number> }).__FCI_RENDERS__;
  if (r) r[key] = (r[key] ?? 0) + 1;
}
