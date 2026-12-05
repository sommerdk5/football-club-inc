import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Export compliance (CLAUDE_REVIEW/launch/review-notes.md §4): the app only uses HTTPS through
// Apple's OS, so Info.plist declares ITSAppUsesNonExemptEncryption = false via Expo's
// ios.config.usesNonExemptEncryption (verified with `expo config --type introspect`).
const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
assert.equal(app.expo.ios.config?.usesNonExemptEncryption, false, 'ios.config.usesNonExemptEncryption is false');
console.log('exportCompliance: OK');
