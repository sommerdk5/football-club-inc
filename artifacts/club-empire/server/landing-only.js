/**
 * Optional technical web prerequisite for Expo Launch.
 * Deliberately serves NO Expo manifests, native bundles, assets, QR codes,
 * deep links, gameplay or checkout. Development still uses the existing Metro
 * workflow. No deployment is initiated by this file.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, 'mobile-only.html'));

function handleRequest(req, res) {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'self'");
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  if (pathname === '/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(req.method === 'HEAD' ? undefined : '{"status":"ok","gameplay":false}');
  }
  if (pathname !== '/' || req.headers['expo-platform']) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Native previews are available only through the private development workspace.');
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(req.method === 'HEAD' ? undefined : html);
}
module.exports = { handleRequest };
if (require.main === module) {
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('A valid PORT is required.');
  http.createServer(handleRequest).listen(port, '0.0.0.0', () => console.log('Mobile-only holding page is ready.'));
}
