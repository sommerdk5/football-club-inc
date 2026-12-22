import assert from 'node:assert/strict';
import { readAdDiagnostics, recordAdDiagnostic } from '../components/adDiagnostics';
import { createAdsEnvironmentLookup } from '../components/adEnvironment';
import { adUnitsFor, liveAdsApproved, PRODUCTION_AD_UNITS, TEST_AD_UNITS } from '../components/adPolicy';

async function main() {
  let now = 0;
  let calls = 0;
  let logged = 0;
  const release = createAdsEnvironmentLookup(async () => {
    calls++;
    if (calls === 1) throw new Error('transaction unavailable');
    if (calls === 2) return 'unknown';
    return 'production';
  }, () => { logged++; }, () => now);
  const a = release();
  assert.equal(a, release(), 'concurrent requests share one native lookup');
  assert.equal(await a, 'unknown', 'transaction failure is not production');
  assert.equal(liveAdsApproved(false, 'true', await release()), false);
  now = 59_999;
  assert.equal(await release(), 'unknown');
  assert.equal(calls, 1, 'no repeat lookup during cooldown');
  now = 60_000;
  assert.equal(await release(), 'unknown', 'unverified response also remains retryable');
  now = 120_000;
  assert.deepEqual(adUnitsFor(liveAdsApproved(false, 'true', await release())), PRODUCTION_AD_UNITS);
  assert.equal(await release(), 'production');
  assert.equal(calls, 3, 'verified production is cached');
  assert.equal(logged, 2, 'one diagnostic per failed lookup');

  const testflight = createAdsEnvironmentLookup(async () => 'sandbox', () => assert.fail('sandbox is verified'));
  assert.deepEqual(adUnitsFor(liveAdsApproved(false, 'true', await testflight())), TEST_AD_UNITS);
  assert.equal(liveAdsApproved(true, 'true', 'production'), false);
  assert.equal(liveAdsApproved(false, undefined, 'production'), false);
  recordAdDiagnostic('Load failed', 'private-value-not-a-code');
  assert.ok(readAdDiagnostics().endsWith('Load failed (other)'));
  recordAdDiagnostic('Load failed', 'googleMobileAds/no-fill');
  assert.ok(readAdDiagnostics().endsWith('Load failed (no-fill)'));
  for (let i = 0; i < 30; i++) recordAdDiagnostic(i % 2 ? 'Ad opened' : 'Ad closed');
  assert.equal(readAdDiagnostics().split('\n').length, 24);
  assert.ok(!readAdDiagnostics().includes('private-value'));
  console.log('adEnvironment checks passed');
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
