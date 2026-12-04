#!/usr/bin/env node
// Guard: no Apple/EAS signing secret may ever be a TRACKED file (CLAUDE_REVIEW/testflight/20, 19, 18).
//
//   node scripts/check-no-signing-secrets.mjs              self-test (throw-away git repo with dummy files), then scan this repo
//   node scripts/check-no-signing-secrets.mjs --no-self-test
//
// Scans every file in the git index (`git ls-files --cached`, i.e. committed AND staged files) for
//   - signing file names: *.p12 *.pfx *.p8 *.pem *.key *.cer *.crt *.der *.csr *.certSigningRequest
//     *.mobileprovision *.provisionprofile *.jks *.keystore, credentials*.json (except credentials.example.json),
//     .env / .env.* (except .env.example), password notes, *.secret(s), anything under AS-Studio-Signing/
//   - content: a PEM private-key block, PKCS#12 (DER) magic, a signed provisioning profile or a decoded
//     profile plist with DeveloperCertificates, a credentials.json-shaped JSON file; in credentials.example.json
//     every password must be a <PLACEHOLDER>.
// .gitignore keeps these files untracked; this check catches `git add -f`, renamed files and pasted keys.
// Read-only: never prints file contents, never contacts any service.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));

const SECRET_EXT = /\.(p12|pfx|p8|pem|key|cer|crt|der|csr|certsigningrequest|mobileprovision|provisionprofile|jks|keystore|secret|secrets)$/i;
const TEMPLATE_NAME = 'credentials.example.json';
// Built from pieces so this file never contains the marker it looks for.
const PEM_PRIVATE_KEY = new RegExp('-----BEGIN (?:[A-Z0-9]+ )*' + 'PRIVATE KEY-----');
const PROFILE_PLIST = /<key>DeveloperCertificates<\/key>\s*<array>\s*<data>/;
const PLACEHOLDER = /^<[^<>]+>$/;
const MAX_SCAN_BYTES = 50 * 1024 * 1024;

function nameFindings(rel) {
  const name = basename(rel);
  const lower = name.toLowerCase();
  const out = [];
  if (SECRET_EXT.test(name)) out.push(`signing/secret file type (${name.slice(name.lastIndexOf('.'))})`);
  if (/^credentials.*\.json$/i.test(name) && lower !== TEMPLATE_NAME) out.push('credentials*.json (only credentials.example.json may be committed)');
  if (/^\.env(\..*)?$/i.test(name) && lower !== '.env.example') out.push('.env file (only .env.example may be committed)');
  if (/(passwords?|kodeord|adgangskode)[^/]*\.(txt|rtf|docx?|csv|json)$|^(passwords?|kodeord|adgangskode)$/i.test(name)) out.push('password note file name');
  if (rel.split('/').some(seg => seg.toLowerCase() === 'as-studio-signing')) out.push('inside an AS-Studio-Signing folder');
  return out;
}

// PKCS#12 PFX: SEQUENCE { INTEGER 3, ContentInfo SEQUENCE ... }
function isPkcs12(buf) {
  if (buf.length < 8 || buf[0] !== 0x30) return false;
  const l = buf[1];
  const i = l === 0x80 || l < 0x80 ? 2 : l >= 0x81 && l <= 0x84 ? 2 + (l - 0x80) : -1;
  return i > 0 && buf[i] === 0x02 && buf[i + 1] === 0x01 && buf[i + 2] === 0x03 && buf[i + 3] === 0x30;
}

function contentFindings(rel, buf) {
  const out = [];
  const text = buf.toString('latin1');
  if (PEM_PRIVATE_KEY.test(text)) out.push('contains a PEM private key block');
  if (isPkcs12(buf)) out.push('PKCS#12 (.p12) binary content');
  if (buf[0] === 0x30 && text.includes('<plist') && text.includes('DeveloperCertificates')) out.push('signed provisioning profile content');
  else if (PROFILE_PLIST.test(text)) out.push('provisioning profile plist with certificates');
  if (/\.json$/i.test(rel) && /"(distributionCertificate|keystorePassword|provisioningProfilePath)"/.test(text)) {
    if (basename(rel).toLowerCase() !== TEMPLATE_NAME) out.push('credentials.json-shaped content');
    else {
      let json;
      try { json = JSON.parse(buf.toString('utf8')); } catch { out.push(`${TEMPLATE_NAME} is not valid JSON`); }
      const bad = [];
      const walk = (v, path) => {
        if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
        else if (/password$/i.test(path) && !(typeof v === 'string' && PLACEHOLDER.test(v))) bad.push(path.slice(1));
      };
      if (json) walk(json, '');
      if (bad.length) out.push(`${TEMPLATE_NAME}: password must be a <PLACEHOLDER> (${bad.join(', ')})`);
    }
  }
  return out;
}

export function scanRepo(cwd) {
  const res = spawnSync('git', ['ls-files', '-z', '--cached'], { cwd, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
  if (res.status !== 0) throw new Error(`git ls-files failed: ${res.stderr}`);
  const files = res.stdout.toString('utf8').split('\0').filter(Boolean);
  const findings = [];
  for (const rel of files) {
    const reasons = nameFindings(rel);
    const abs = join(cwd, rel);
    let st;
    try { st = statSync(abs); } catch { st = null; } // staged-but-deleted: name check only
    if (st?.isFile() && st.size <= MAX_SCAN_BYTES) reasons.push(...contentFindings(rel, readFileSync(abs)));
    if (reasons.length) findings.push({ file: rel, reasons });
  }
  return { count: files.length, findings };
}

function selfTest() {
  const dir = mkdtempSync(join(tmpdir(), 'fci-secret-guard-'));
  try {
    const git = (...a) => {
      const r = spawnSync('git', a, { cwd: dir, encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`git ${a.join(' ')}: ${r.stderr}`);
    };
    git('init', '-q');
    const pem = ['-----BEGIN ', 'PRIVATE KEY-----\nMIIBdummy\n-----END ', 'PRIVATE KEY-----\n'].join('');
    const p12 = Buffer.from([0x30, 0x82, 0x01, 0x00, 0x02, 0x01, 0x03, 0x30, 0x82, 0x00, 0xf0, 0x06, 0x09]);
    // Fixture strings are split so this tracked file never matches its own content rules.
    const certsKey = '<key>Developer' + 'Certificates</key>';
    const profile = Buffer.concat([Buffer.from([0x30, 0x80, 0x06, 0x09]), Buffer.from(`<?xml version="1.0"?><plist><dict>${certsKey}<array><data>AAAA</data></array></dict></plist>`)]);
    const must = {
      'a/AS-Studio-macos.p12': 'x', 'b/X.P12': 'x', 'c.pfx': 'x', 'AuthKey_X.p8': 'x', 'k.pem': 'x', 'k.key': 'x',
      'd.cer': 'x', 'd.crt': 'x', 'd.der': 'x', 'r.csr': 'x', 'r.certSigningRequest': 'x', 'p.mobileprovision': 'x',
      'P.MOBILEPROVISION': 'x', 'q.provisionprofile': 'x', 'k.jks': 'x', 'k.keystore': 'x',
      'credentials.json': '{}', 'app/credentials.json': '{}', 'credentials-backup.json': '{}',
      '.env': 'A=1', 'app/.env.production': 'A=1', '.env.local': 'A=1',
      'p12-password.txt': 'x', 'Kodeord.txt': 'x', 'passwords': 'x', 'adgangskode-p12.docx': 'x', 'AS-Studio-Signing/readme.md': 'x', 'x.secret': 'x',
      'notes/key.txt': pem, 'renamed-cert.bin': p12, 'profile-renamed.dat': profile,
      'docs/profile.plist': `<plist><dict>${certsKey}\n<array>\n<data>MIIF</data></array></dict></plist>`,
      'config/signing.json': '{"ios":{"provisioningProfilePath":"a","distributionCertificate":{"path":"b","password":"real"}}}',
      'tpl/credentials.example.json': '{"ios":{"provisioningProfilePath":"<P>","distributionCertificate":{"path":"<C>","password":"hunter2"}}}',
    };
    const mustNot = {
      'artifacts/club-empire/credentials.example.json': readFileSync(join(root, 'artifacts/club-empire', TEMPLATE_NAME)),
      '.env.example': 'A=', 'docs/guide.md': 'Run openssl pkcs12 ... look for DeveloperCertificates and PRIVATE KEY in the output.',
      'src/keyboard.ts': 'export const k = 1;', 'src/passwordStrength.ts': 'export {}', 'eas.json': '{"build":{"staging-a":{"credentialsSource":"local"}}}',
      'img.png': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'data.bin': Buffer.from([0x30, 0x82, 0x01, 0x00, 0x02, 0x01, 0x05]),
    };
    for (const [f, c] of Object.entries({ ...must, ...mustNot })) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), c);
    }
    git('add', '-f', '-A');
    const flagged = new Set(scanRepo(dir).findings.map(f => f.file));
    const missed = Object.keys(must).filter(f => !flagged.has(f));
    const wrong = Object.keys(mustNot).filter(f => flagged.has(f));
    if (missed.length || wrong.length) {
      console.error(`self-test FAILED. not flagged: ${missed.join(', ') || '-'}; wrongly flagged: ${wrong.join(', ') || '-'}`);
      return false;
    }
    console.log(`self-test ok: ${Object.keys(must).length} dummy secret files flagged, ${Object.keys(mustNot).length} harmless files passed`);
    return true;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let ok = args.has('--no-self-test') ? true : selfTest();
  const { count, findings } = scanRepo(root);
  if (findings.length) {
    ok = false;
    console.error(`✘ ${findings.length} tracked file(s) look like signing secrets (remove with \`git rm --cached <file>\`, then rotate the secret if it was ever pushed):`);
    for (const f of findings) console.error(`  ${f.file}: ${f.reasons.join('; ')}`);
  } else {
    console.log(`✔ no signing secrets among ${count} tracked files`);
  }
  process.exitCode = ok ? 0 : 1;
}
