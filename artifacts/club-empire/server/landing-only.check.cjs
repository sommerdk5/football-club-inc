const assert = require('node:assert/strict');
const http = require('node:http');
const { handleRequest } = require('./landing-only');

(async () => {
  const server = http.createServer(handleRequest);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const home = await fetch(base);
    const html = await home.text();
    assert.equal(home.status, 200);
    assert.match(html, /Football Club Inc/);
    assert.doesNotMatch(html, /<script|exps:|bundle\.js|iframe|checkout\s*=/i);
    for (const route of ['/manifest', '/ios/manifest.json', '/squad', '/business', '/_expo/static/js/ios/bundle.js', '/../../app.json']) {
      assert.equal((await fetch(base + route)).status, 404, route);
    }
    assert.equal((await fetch(base, { headers: { 'expo-platform': 'ios' } })).status, 404);
    assert.equal((await fetch(base, { method: 'POST' })).status, 405);
    assert.deepEqual(await (await fetch(base + '/status')).json(), { status: 'ok', gameplay: false });
    console.log('landing isolation checks passed: no game, native assets or checkout served');
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
