/**
 * Arkitektur-review: API-adfærd når databasen er nede (ingen error-middleware i app.ts).
 * Kør fra repo-roden (port 5498 må IKKE have en Postgres kørende):
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/arch-api-errors.ts --bundle \
 *     --platform=node --external:pg-native --outfile=/tmp/arch-api.cjs && \
 *   DATABASE_URL='postgresql://postgres@127.0.0.1:5498/postgres' node /tmp/arch-api.cjs
 */
import app from '../../artifacts/api-server/src/app';

const server = app.listen(0, async () => {
  const port = (server.address() as { port: number }).port;
  for (const [method, path, body] of [
    ['GET', '/api/healthz', undefined],
    ['POST', '/api/shop/session', '{}'],
    ['POST', '/api/shop/quotes', '{bad json'],
  ] as const) {
    const t = Date.now();
    const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, body, headers: { 'content-type': 'application/json' } });
    const text = await r.text();
    console.log(`${method} ${path} -> ${r.status} ${r.headers.get('content-type')} (${Date.now() - t} ms) stack-trace i svar: ${/at .*\(.*:\d+:\d+\)/.test(text)}; uddrag: ${JSON.stringify(text.slice(0, 120))}`);
  }
  server.close(); process.exit(0);
});
