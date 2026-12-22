const ERROR_CODES = new Set([
  'no-fill', 'network-error', 'internal-error', 'invalid-request',
  'app-id-missing', 'ad-reused', 'not-ready', 'app-not-in-foreground',
]);

// In-memory only; the user can choose what to copy. Never store SDK messages or values.
const entries: string[] = [];
export function recordAdDiagnostic(event: string, sdkCode?: unknown): void {
  const code = typeof sdkCode === 'string' ? sdkCode.replace(/^googleMobileAds\//, '') : undefined;
  const entry = code === undefined && sdkCode === undefined
    ? event
    : event + ' (' + (code && ERROR_CODES.has(code) ? code : 'other') + ')';
  if (entries[entries.length - 1] === entry) return;
  entries.push(entry);
  if (entries.length > 24) entries.shift();
  console.info('[AdMob]', entry);
}
export function readAdDiagnostics(): string {
  return entries.join('\n') || 'No ad events recorded in this session.';
}
