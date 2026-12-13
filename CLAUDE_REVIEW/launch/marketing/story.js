const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [IN, ICON, OUT] = process.argv.slice(2);
const W = 1080, H = 1920;
const d = f => `data:${f.endsWith('.png')?'image/png':'image/jpeg'};base64,` + fs.readFileSync(f).toString('base64');
const posts = [
 ['01_IMG_1733.jpeg','CAN YOU START','YOUR OWN CLUB?'],
 ['02_IMG_1739.jpeg','CAN YOU GROW IT','INTO AN EMPIRE?'],
 ['03_IMG_1736.png','CAN YOU FIND','THE NEXT TALENT?'],
 ['04_IMG_1731.png','CAN YOU BUILD','A DREAM SQUAD?'],
 ['05_IMG_1737.png','CAN YOU CLIMB','20 DIVISIONS?'],
 ['06_IMG_1734.png','CAN YOU','RUN THE CLUB?'],
 ['07_IMG_1738.png','CAN YOU WIN','WHEN IT MATTERS?'],
 ['08_IMG_1735.png','CAN YOU','MAKE HISTORY?'],
];
const css = `*{box-sizing:border-box}html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;font-family:'Inter Display','Inter',sans-serif}
.c{position:absolute;inset:0;background:radial-gradient(ellipse 760px 440px at 50% 420px,rgba(212,175,55,.18),rgba(212,175,55,0) 70%),linear-gradient(180deg,#0B1B3A 0%,#0F2246 55%,#13294F 100%)}
.frame{position:absolute;inset:24px;border:3px solid rgba(212,175,55,.55);border-radius:48px}
.kick{position:absolute;top:270px;left:0;right:0;text-align:center;color:#D4AF37;font:700 26px 'Inter';letter-spacing:.32em}
.kick:before,.kick:after{content:'';display:inline-block;width:52px;height:3px;background:#D4AF37;vertical-align:middle;margin:0 20px 5px}
.h{position:absolute;top:320px;height:300px;left:50px;right:50px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font-weight:900;font-size:92px;line-height:1.02}
.h span{display:block;color:#E2BD4A}
.phone{position:absolute;left:50%;transform:translateX(-50%);top:660px;width:640px;padding:12px;background:#050B18;border-radius:72px;box-shadow:0 0 0 3px #D4AF37,0 30px 70px rgba(0,0,0,.55)}
.phone img{display:block;width:100%;border-radius:60px}
.fade{position:absolute;left:0;right:0;bottom:0;height:640px;background:linear-gradient(180deg,rgba(19,41,79,0) 0%,rgba(19,41,79,.92) 30%,#13294F 45%)}
.tag{position:absolute;bottom:400px;left:0;right:0;text-align:center;color:#E9EEF7;font:700 30px 'Inter';letter-spacing:.04em}
.tag b{color:#E2BD4A}`;
const post = ([f,a,b]) => `<div class="c"><div class="frame"></div><div class="kick">FOOTBALL CLUB INC.</div>
<div class="h"><div>${a}<span>${b}</span></div></div><div class="phone"><img src="${d(path.join(IN,f))}"></div>
<div class="fade"></div><div class="tag">Football Club Inc · <b>Available on the App Store</b></div></div>`;
const launch = `<div class="c"><div class="frame"></div><div class="kick">FOOTBALL CLUB INC.</div>
<div style="position:absolute;top:430px;left:50%;margin-left:-190px;width:380px;height:380px;border-radius:22%;overflow:hidden;box-shadow:0 0 0 3px #D4AF37,0 30px 70px rgba(0,0,0,.5)"><img style="width:100%;height:100%;display:block" src="${d(ICON)}"></div>
<div style="position:absolute;top:870px;left:40px;right:40px;text-align:center;color:#fff;font-weight:900;font-size:118px;line-height:1">OUT <span style="color:#E2BD4A">NOW</span></div>
<div style="position:absolute;top:1020px;left:0;right:0;text-align:center;color:#E9EEF7;font:600 44px 'Inter'">Football Club Inc: Idle Tycoon</div>
<div style="position:absolute;top:1100px;left:0;right:0;text-align:center;color:rgba(233,238,247,.8);font:500 36px 'Inter'">Build your club from one pitch<br>to a packed stadium.</div>
<div style="position:absolute;top:1270px;left:50%;transform:translateX(-50%);padding:28px 60px;border-radius:999px;background:linear-gradient(180deg,#E9C65A,#C9A132);color:#0B1B3A;font:800 46px 'Inter';white-space:nowrap;box-shadow:0 18px 50px rgba(0,0,0,.4)">Available on the App Store</div>
<div style="position:absolute;top:1430px;left:0;right:0;text-align:center;color:rgba(233,238,247,.7);font:500 30px 'Inter'">Free download · In-app purchases</div></div>`;
(async()=>{
 const br=await chromium.launch(); const p=await br.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
 const items=[['00_OUT_NOW',launch],...posts.map((x,i)=>[`${String(i+1).padStart(2,'0')}_${(x[1]+' '+x[2]).replace(/[^A-Z0-9]+/g,'_').replace(/_$/,'')}`,post(x)])];
 for(const [n,body] of items){
  await p.setContent(`<!DOCTYPE html><html><head><style>${css}</style></head><body>${body}</body></html>`,{waitUntil:'load'});
  await p.evaluate(()=>document.fonts.ready);
  if(!(await p.$$eval('img',a=>a.every(i=>i.complete&&i.naturalWidth>0)))) throw new Error('img '+n);
  const ov=await p.$$eval('.h div',a=>a.map(e=>e.getBoundingClientRect().height)); 
  await p.screenshot({path:path.join(OUT,n+'.jpg'),type:'jpeg',quality:95}); console.log(n,ov.join());
 }
 await br.close();
})();
