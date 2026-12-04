#!/usr/bin/env node
// Owner pre-build check for build A with "credentialsSource": "local" (CLAUDE_REVIEW/testflight/20-build-a-hjemme.md).
//
//   cd artifacts\club-empire
//   node ..\..\scripts\check-local-signing.mjs
//
// Why: with local credentials eas-cli only checks that credentials.json is valid and the files exist; it does NOT
// check the P12 password, the P12 format or that the profile belongs to the certificate (verified in eas-cli
// 27.11.0, IosCredentialsProvider.getLocalAsync). A mistake would only show up on the EAS macOS builder.
// This script checks it here first, offline, with the openssl that ships with Git for Windows:
//   1. credentials.json exists, is valid JSON, has no placeholders, files exist, is git-ignored and untracked
//   2. P12: password opens it, legacy format macOS accepts (MAC sha1 + pbeWithSHA1And3-KeyTripleDES-CBC),
//      certificate SHA-1 = the owner's Apple Distribution certificate, private key matches the certificate
//   3. profile: App Store type (no device list, get-task-allow false), bundle id, Team ID, not expired,
//      and its certificate = the certificate in the P12
// Prints only non-secret facts (names, dates, fingerprints). Never prints the password or the key, never
// writes files, never contacts any service.
//
// Options (for tests): --project-dir=<dir> --expect-sha1=<hex> --team=<id> --bundle=<id>
import { spawnSync } from 'node:child_process';
import { createPrivateKey, createPublicKey, X509Certificate } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
const projectDir = resolve(opt['project-dir'] ?? join(root, 'artifacts/club-empire'));
const EXPECT_SHA1 = (opt['expect-sha1'] ?? 'CCC484A72BAF7465C6F62C2EC057A2164CBC8A3F').replace(/:/g, '').toUpperCase();
const TEAM = opt.team ?? 'RHZ89SUV46';
const BUNDLE = opt.bundle ?? 'dk.asstudio.footballclubinc';

let failed = 0;
const ok = m => console.log(`  OK    ${m}`);
const bad = m => { failed++; console.log(`  FEJL  ${m}`); };
const info = m => console.log(`        ${m}`);
const done = () => {
  console.log(failed ? `\nRESULTAT: ${failed} fejl. STOP: start IKKE builden. Send skærmbilledet af denne tekst (den indeholder ingen hemmeligheder).`
    : '\nRESULTAT: alt OK. Du må gå videre til build-kommandoen (når builden er godkendt).');
  process.exit(failed ? 1 : 0);
};

function findOpenssl() {
  const candidates = [process.env.OPENSSL, 'openssl',
    'C:\\Program Files\\Git\\usr\\bin\\openssl.exe', 'C:\\Program Files\\Git\\mingw64\\bin\\openssl.exe',
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Programs\\Git\\usr\\bin\\openssl.exe')].filter(Boolean);
  for (const c of candidates) if (spawnSync(c, ['version'], { encoding: 'utf8' }).status === 0) return c;
  return null;
}
const openssl = findOpenssl();
const ssl = (args, input) => spawnSync(openssl, args, { input, maxBuffer: 16 * 1024 * 1024 });

console.log(`Tjek af lokale signeringsfiler (ingen netværk, intet ændres)\nProjektmappe: ${projectDir}\n`);
console.log('1. credentials.json');
const credPath = join(projectDir, 'credentials.json');
if (!existsSync(credPath)) { bad('credentials.json findes ikke i projektmappen (kopiér credentials.example.json, se dok. 20)'); done(); }
const rawText = readFileSync(credPath, 'utf8');
if (rawText.charCodeAt(0) === 0xfeff) bad('filen er gemt som "UTF-8 med BOM" – eas-cli kan ikke læse den. Gem som "UTF-8" i Notesblok');
let cred;
try { cred = JSON.parse(rawText.replace(/^\uFEFF/, '')); } catch (e) { bad(`ikke gyldig JSON (${e.message}). Brug / i stier, og skriv \\" hvis kodeordet indeholder "`); done(); }
const ios = cred?.ios;
const profilePath = ios?.provisioningProfilePath, p12Path = ios?.distributionCertificate?.path, password = ios?.distributionCertificate?.password;
if (typeof profilePath !== 'string' || typeof p12Path !== 'string' || typeof password !== 'string') { bad('mangler ios.provisioningProfilePath / distributionCertificate.path / password'); done(); }
if ([profilePath, p12Path, password].some(v => /<[^<>]*>/.test(v))) bad('der står stadig en <PLADSHOLDER> – udfyld alle tre felter');
const abs = p => (/^[A-Za-z]:[\\/]/.test(p) || p.startsWith('/') ? p : join(projectDir, p));
for (const [label, p] of [['profil', profilePath], ['P12', p12Path]]) existsSync(abs(p)) ? ok(`${label}-filen findes: ${p}`) : bad(`${label}-filen findes ikke: ${p}`);
const git = args => spawnSync('git', args, { cwd: projectDir, encoding: 'utf8' });
if (git(['check-ignore', '-q', 'credentials.json']).status === 0) ok('credentials.json er git-ignoreret');
else bad('credentials.json er IKKE git-ignoreret – STOP');
if (git(['ls-files', '--error-unmatch', 'credentials.json']).status === 0) bad('credentials.json er tracked i git – STOP');
if (failed) done();

console.log('\n2. P12 (certifikat + nøgle)');
if (!openssl) { bad('openssl blev ikke fundet (følger med Git for Windows: C:\\Program Files\\Git\\usr\\bin\\openssl.exe)'); done(); }
info(`openssl: ${openssl} (${ssl(['version']).stdout.toString().trim()})`);
const p12File = abs(p12Path);
const infoRes = ssl(['pkcs12', '-in', p12File, '-info', '-noout', '-passin', 'stdin'], password + '\n');
const infoText = infoRes.stdout.toString() + infoRes.stderr.toString();
if (infoRes.status !== 0 || /invalid password|mac verify (error|failure)/i.test(infoText)) {
  bad('P12-filen kan ikke åbnes med kodeordet i credentials.json (forkert kodeord eller forkert fil)'); done();
}
ok('kodeordet åbner P12-filen');
const macSha1 = /MAC:\s*sha1\b/i.test(infoText), tripleDes = /pbeWithSHA1And3-KeyTripleDES-CBC/i.test(infoText), pbes2 = /PBES2|AES-256/i.test(infoText);
if (macSha1 && tripleDes && !pbes2) ok('legacy-format (MAC sha1 + 3DES), som macOS på EAS-byggeserveren kan læse');
else bad(`ikke legacy-format (${(infoText.match(/MAC:[^\n]*/) || ['MAC ukendt'])[0].trim()}). Det er sandsynligvis den GAMLE P12, som fejlede med "macOS could not verify the PKCS#12 MAC". Brug AS-Studio-macos.p12`);
const certPem = ssl(['pkcs12', '-in', p12File, '-nokeys', '-clcerts', '-passin', 'stdin'], password + '\n').stdout.toString();
let cert;
try { cert = new X509Certificate(certPem.slice(certPem.indexOf('-----BEGIN CERTIFICATE-----'))); } catch { bad('fandt intet certifikat i P12-filen'); done(); }
const fp = cert.fingerprint.replace(/:/g, '').toUpperCase();
info(`certifikat: ${cert.subject.replace(/\n/g, ', ')}`);
info(`SHA-1: ${fp}   udløber: ${cert.validTo}`);
fp === EXPECT_SHA1 ? ok('SHA-1-fingeraftryk = dit Apple Distribution-certifikat') : bad(`SHA-1-fingeraftryk er ikke ${EXPECT_SHA1}`);
new Date(cert.validTo) > new Date() ? ok('certifikatet er ikke udløbet') : bad('certifikatet er udløbet');
// Private key stays in memory only; compared via its public half.
const keyPem = ssl(['pkcs12', '-in', p12File, '-nocerts', '-nodes', '-passin', 'stdin'], password + '\n').stdout.toString();
try {
  const keyStart = keyPem.search(/-----BEGIN (RSA |EC )?PRIVATE KEY-----/);
  const pub = createPublicKey(createPrivateKey(keyPem.slice(keyStart))).export({ type: 'spki', format: 'der' });
  pub.equals(cert.publicKey.export({ type: 'spki', format: 'der' })) ? ok('privat nøgle passer til certifikatet') : bad('privat nøgle passer IKKE til certifikatet');
} catch { bad('fandt ingen privat nøgle i P12-filen'); }

console.log('\n3. Provisioning-profil');
const cms = ssl(['cms', '-verify', '-noverify', '-inform', 'DER', '-in', abs(profilePath)]);
const plist = cms.stdout.toString('utf8');
if (cms.status !== 0 || !plist.includes('<plist')) { bad('profilen kan ikke læses (er det en .mobileprovision fra developer.apple.com?)'); done(); }
const flat = plist.replace(/[\t\r\n]/g, '');
const val = (key, tag = 'string') => flat.match(new RegExp(`<key>${key}</key>\\s*<${tag}>([^<]*)</${tag}>`))?.[1];
const name = val('Name'), exp = val('ExpirationDate', 'date'), appId = val('application-identifier');
const team = flat.match(/<key>TeamIdentifier<\/key>\s*<array>\s*<string>([^<]*)<\/string>/)?.[1];
info(`navn: ${name}   udløber: ${exp}   app-id: ${appId}`);
!/<key>ProvisionedDevices<\/key>/.test(flat) && !/<key>ProvisionsAllDevices<\/key>/.test(flat) && /<key>get-task-allow<\/key>\s*<false\/>/.test(flat)
  ? ok('type: App Store (ingen enhedsliste, get-task-allow false)') : bad('ikke en App Store-profil (Ad Hoc/Development/Enterprise)');
appId === `${TEAM}.${BUNDLE}` ? ok(`bundle id ${BUNDLE} og Team ID ${TEAM}`) : bad(`forkert app-id i profilen (forventet ${TEAM}.${BUNDLE})`);
team === TEAM ? ok(`TeamIdentifier ${TEAM}`) : bad(`TeamIdentifier er ${team}, forventet ${TEAM}`);
exp && new Date(exp) > new Date() ? ok('profilen er ikke udløbet') : bad('profilen er udløbet');
const certsB64 = [...(flat.match(/<key>DeveloperCertificates<\/key>\s*<array>(.*?)<\/array>/)?.[1] ?? '').matchAll(/<data>([^<]*)<\/data>/g)].map(m => m[1].replace(/\s/g, ''));
const profFps = certsB64.map(b => new X509Certificate(Buffer.from(b, 'base64')).fingerprint.replace(/:/g, '').toUpperCase());
info(`certifikat(er) i profilen: ${profFps.join(', ') || 'ingen'}`);
profFps[0] === fp ? ok('profilens certifikat = certifikatet i P12-filen') : bad('profilen er lavet til et ANDET certifikat end det i P12-filen');
done();
