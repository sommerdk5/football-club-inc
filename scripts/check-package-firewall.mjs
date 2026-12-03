#!/usr/bin/env node
// Checks every package tarball in pnpm-lock.yaml against the configured npm registry
// (in Replit: the package firewall) and lists the ones that are refused (e.g. 403).
// Read-only: it downloads nothing to node_modules and changes no files.
//
//   node scripts/check-package-firewall.mjs [registry-url]
//
// Without an argument the registry comes from `npm config get registry`.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const lock = readFileSync(new URL('../pnpm-lock.yaml', import.meta.url), 'utf8');
const section = lock.split('\npackages:\n')[1]?.split('\nsnapshots:\n')[0] ?? '';
const pkgs = [];
for (const m of section.matchAll(/^  '?(@?[^@'\s]+)@([^:'(\s]+)'?:$/gm)) pkgs.push([m[1], m[2]]);

let registry = process.argv[2];
if (!registry) {
  try { registry = execSync('npm config get registry', { encoding: 'utf8' }).trim(); } catch { /* ignore */ }
}
registry = (registry || 'https://registry.npmjs.org/').replace(/\/+$/, '');

const tarballUrl = (name, version) => {
  const base = name.startsWith('@') ? name.split('/')[1] : name;
  return `${registry}/${name}/-/${base}-${version}.tgz`;
};

const results = [];
let next = 0;
async function worker() {
  while (next < pkgs.length) {
    const [name, version] = pkgs[next++];
    const url = tarballUrl(name, version);
    let status;
    try {
      // HEAD first; some proxies do not support it, so fall back to a 1-byte ranged GET.
      let res = await fetch(url, { method: 'HEAD' });
      if (res.status === 405 || res.status === 501) {
        res = await fetch(url, { headers: { Range: 'bytes=0-0' } });
        await res.body?.cancel();
      }
      status = res.status;
    } catch (err) {
      status = `error: ${err.cause?.code ?? err.message}`;
    }
    results.push({ name, version, status });
  }
}

console.log(`Registry: ${registry}`);
console.log(`Checking ${pkgs.length} package versions from pnpm-lock.yaml ...`);
await Promise.all(Array.from({ length: 12 }, worker));

const bad = results.filter((r) => !(typeof r.status === 'number' && r.status >= 200 && r.status < 400));
if (bad.length === 0) {
  console.log(`OK: all ${results.length} package versions are allowed.`);
} else {
  console.log(`BLOCKED or failing: ${bad.length} of ${results.length}`);
  for (const r of bad.sort((a, b) => a.name.localeCompare(b.name))) console.log(`  ${r.status}  ${r.name}@${r.version}`);
  process.exitCode = 1;
}
