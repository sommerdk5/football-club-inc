import assert from 'node:assert/strict';
import { createConsentPreparer } from '../components/adConsent';

async function run() {
  let canRequestAds = false;
  let gatherCalls = 0;
  let initializeCalls = 0;
  const flow = createConsentPreparer(
    async () => {
      gatherCalls++;
      return { canRequestAds };
    },
    async () => { initializeCalls++; },
  );

  assert.equal(await flow.prepare(), false, 'refusal blocks ad initialization');
  assert.equal(initializeCalls, 0, 'no SDK initialization follows refusal');

  canRequestAds = true;
  assert.equal(await flow.prepare(), true, 'a retry can accept updated consent');
  assert.equal(gatherCalls, 2, 'denied consent is not cached');
  assert.equal(initializeCalls, 1);
  assert.equal(await flow.prepare(), true, 'successful consent is cached for this session');
  assert.equal(gatherCalls, 2);

  flow.reset();
  let failOnce = true;
  const retryFlow = createConsentPreparer(
    async () => {
      if (failOnce) {
        failOnce = false;
        throw new Error('synthetic UMP error');
      }
      return { canRequestAds: true };
    },
    async () => { initializeCalls++; },
  );
  await assert.rejects(retryFlow.prepare(), /synthetic UMP error/);
  assert.equal(await retryFlow.prepare(), true, 'an UMP failure can be retried');
  assert.equal(initializeCalls, 2);

  console.log('adConsent checks passed');
}

void run();
