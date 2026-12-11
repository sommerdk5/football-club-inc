const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const dataUrl = f => `data:${f.endsWith('.png')?'image/png':'image/jpeg'};base64,` + fs.readFileSync(f).toString('base64');
const IN = process.argv[2], OUT = process.argv[3];
const shots = [
 ['01_IMG_1733.jpeg','BUILD YOUR FOOTBALL','EMPIRE'],
 ['02_IMG_1739.jpeg','GROW YOUR','CLUB'],
 ['03_IMG_1736.png','DEVELOP YOUR OWN','TALENT'],
 ['04_IMG_1731.png','BUILD YOUR DREAM','SQUAD'],
 ['05_IMG_1737.png','CLIMB 20','DIVISIONS'],
 ['06_IMG_1734.png','EXPAND YOUR','STADIUM'],
 ['07_IMG_1738.png','COMPETE FOR','GLORY'],
 ['08_IMG_1735.png','CREATE YOUR','LEGACY'],
];
const html = (img, a, b, zoom, W, H) => `<!DOCTYPE html><html><head><style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#0B1B3A}
.c{zoom:${zoom};position:relative;width:1320px;height:2868px;overflow:hidden;
 background:radial-gradient(ellipse 900px 520px at 50% 330px,rgba(212,175,55,.16),rgba(212,175,55,0) 70%),
 linear-gradient(180deg,#0B1B3A 0%,#0F2246 55%,#13294F 100%);font-family:'Inter Display','Inter',sans-serif}
.frame{position:absolute;inset:30px;border:3px solid rgba(212,175,55,.55);border-radius:64px}
.kick{position:absolute;top:118px;left:0;right:0;text-align:center;color:#D4AF37;font:700 34px 'Inter';letter-spacing:.32em}
.kick:before,.kick:after{content:'';display:inline-block;width:70px;height:3px;background:#D4AF37;vertical-align:middle;margin:0 26px 6px}
h1{position:absolute;top:180px;height:460px;left:80px;right:80px;margin:0;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font-weight:900;font-size:118px;line-height:1.0;letter-spacing:-.005em;text-wrap:balance}
h1 span{color:#E2BD4A}
.phone{position:absolute;left:50%;bottom:104px;transform:translateX(-50%);padding:18px;background:#050B18;border-radius:112px;
 box-shadow:0 0 0 3px #D4AF37,0 40px 90px rgba(0,0,0,.55)}
.phone img{display:block;height:2068px;width:auto;border-radius:94px}
</style></head><body><div class="c"><div class="frame"></div><div class="kick">FOOTBALL CLUB INC.</div>
<h1><div>${a} <span>${b}</span></div></h1><div class="phone"><img src="${dataUrl(img)}"></div></div></body></html>`;
(async () => {
 const br = await chromium.launch();
 for (const [W,H] of [[1320,2868],[1206,2622]]) {
  const p = await br.newPage({ viewport:{width:W,height:H}, deviceScaleFactor:1 });
  for (const [i,[f,a,b]] of shots.entries()) {
   await p.setContent(html(path.join(IN,f),a,b,W/1320,W,H), {waitUntil:'load'});
   await p.evaluate(() => document.fonts.ready);
   const nat = await p.$eval('.phone img', e => e.complete && e.naturalWidth);
   if (!nat) throw new Error('image not loaded '+f);
   const h1 = await p.$eval('h1 div', e => e.getBoundingClientRect().height);
   await p.screenshot({ path: path.join(OUT, `${W}x${H}`, `${String(i+1).padStart(2,'0')}_${(a+' '+b).replace(/ /g,'_')}.png`) });
   console.log(W, i+1, 'h1', Math.round(h1));
  }
  await p.close();
 }
 await br.close();
})();
