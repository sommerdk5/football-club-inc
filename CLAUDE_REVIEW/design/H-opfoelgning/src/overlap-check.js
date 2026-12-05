// H-opfoelgning: DOM overlap check for proto/*.html. Reports
//  (a) text boxes overlapping other text boxes (not ancestor/descendant),
//  (b) scroll-content text partly covered by dock / tab bar / toast (visible-through artefacts),
//  (c) text boxes clipped by an overflow:hidden ancestor (cut mid-line).
// Run: nice -n 19 node src/overlap-check.js <proto-dir> [filter]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const dir = path.resolve(process.argv[2]); const filter = process.argv[3];
const CHECK = () => {
  const vis = (el) => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.opacity !== '0'; };
  const texts = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('.proto,.status,.illus,svg,.tabbar')) continue; if (document.querySelector('.scrim') && !el.closest('.sheet,.toast,.tip,.lift,.dock')) continue;
    const own = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if (!own.length || !vis(el)) continue;
    const rg = document.createRange(); rg.selectNodeContents(el);
    // visible part only: intersect with every overflow-clipping ancestor
    let clip = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    for (let p = el; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p);
      if (s.overflow !== 'visible' || s.overflowY !== 'visible') { const q = p.getBoundingClientRect(); clip = { left: Math.max(clip.left, q.left), top: Math.max(clip.top, q.top), right: Math.min(clip.right, q.right), bottom: Math.min(clip.bottom, q.bottom) }; } }
    for (const r0 of rg.getClientRects()) { const r = { left: Math.max(r0.left, clip.left), top: Math.max(r0.top, clip.top), right: Math.min(r0.right, clip.right), bottom: Math.min(r0.bottom, clip.bottom) }; r.width = r.right - r.left; r.height = r.bottom - r.top;
      if (r.width > 2 && r.height > 2) texts.push({ el, r, t: el.textContent.trim().slice(0, 40) }); }
  }
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const out = { textOverlap: [], covered: [], clipped: [] };
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const A = texts[i], B = texts[j]; if (A.el.contains(B.el) || B.el.contains(A.el) || A.el === B.el) continue;
    const vo = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top); const a = inter(A.r, B.r); if (a > 6 && vo > 5) out.textOverlap.push(`${A.t} × ${B.t} (${Math.round(a)}pt²)`);
  }
  const overlays = [...document.querySelectorAll('.dock,.toast')].map(e => ({ e, r: e.getBoundingClientRect() }));
  for (const T of texts) {
    if (T.el.closest('.dock,.tabbar,.toast,.sheet,.tip,.scrim,.fade-bottom')) continue;
    for (const O of overlays) { if (O.e.contains(T.el)) continue;
      if (getComputedStyle(O.e).zIndex !== 'auto' && O.e.className.includes('sheet')) continue;
      const a = inter(T.r, O.r); if (a > 4 && a < T.r.width * T.r.height * 0.98) out.covered.push(`${T.t} ↔ ${O.e.className} (${Math.round(100 * a / (T.r.width * T.r.height))}%)`); }
    // clipped by overflow ancestor
    let p = T.el.parentElement;
    while (p && p !== document.body) { const s = getComputedStyle(p);
      if ((s.overflow === 'hidden' || s.overflowY === 'hidden') && !p.classList.contains('app')) { const pr = p.getBoundingClientRect();
        if (T.r.bottom > pr.bottom + 1 && T.r.top < pr.bottom - 1 && !p.classList.contains('scroll')) out.clipped.push(`${T.t} in .${p.className}`); break; }
      p = p.parentElement; }
  }
  const uniq = (a) => [...new Set(a)];
  return { textOverlap: uniq(out.textOverlap), covered: uniq(out.covered), clipped: uniq(out.clipped) };
};
(async () => {
  const b = await chromium.launch(); const res = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html') && (!filter || f.includes(filter))).sort()) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    await p.goto('file://' + path.join(dir, f)); await p.evaluate(() => document.fonts.ready);
    res[f] = await p.evaluate(CHECK); await ctx.close();
    const r = res[f]; const n = r.textOverlap.length + r.covered.length + r.clipped.length;
    console.log(f.padEnd(36), n ? `OVERLAP ${r.textOverlap.length} COVERED ${r.covered.length} CLIPPED ${r.clipped.length}` : 'ok');
    for (const k of ['textOverlap', 'covered', 'clipped']) for (const x of r[k].slice(0, 6)) console.log('   ', k, x);
  }
  await b.close();
  if (process.argv[4]) fs.writeFileSync(process.argv[4], JSON.stringify(res, null, 1));
})();
