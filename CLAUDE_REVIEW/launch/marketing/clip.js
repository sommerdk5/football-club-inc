// 15 s promo, 1080x1920, 30 fps. Deterministic: each frame is rendered from t.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [IN, ICON, OUT, IDX] = process.argv.slice(2);
const FPS = 30, DUR = 9, W = 1080, H = 1920;
const d = f => `data:${f.endsWith('.png')?'image/png':'image/jpeg'};base64,` + fs.readFileSync(f).toString('base64');
const ALL = [ // [file, white part, gold part]
 ['01_IMG_1733.jpeg','CAN YOU START','YOUR OWN CLUB?'],
 ['02_IMG_1739.jpeg','CAN YOU GROW IT','INTO AN EMPIRE?'],
 ['03_IMG_1736.png','CAN YOU FIND','THE NEXT TALENT?'],
 ['04_IMG_1731.png','CAN YOU BUILD','A DREAM SQUAD?'],
 ['05_IMG_1737.png','CAN YOU CLIMB','20 DIVISIONS?'],
 ['06_IMG_1734.png','CAN YOU','RUN THE CLUB?'],
 ['07_IMG_1738.png','CAN YOU WIN','WHEN IT MATTERS?'],
 ['08_IMG_1735.png','CAN YOU','MAKE HISTORY?'],
];
const scenes = [ALL[+IDX]];
const html = `<!DOCTYPE html><html><head><style>
*{box-sizing:border-box}html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#0B1B3A;font-family:'Inter Display','Inter',sans-serif}
#bg{position:absolute;inset:0;background:radial-gradient(ellipse 760px 460px at 50% 300px,rgba(212,175,55,.18),rgba(212,175,55,0) 70%),linear-gradient(180deg,#0B1B3A 0%,#0F2246 55%,#13294F 100%)}
#frame{position:absolute;inset:26px;border:3px solid rgba(212,175,55,.55);border-radius:56px}
.layer{position:absolute;inset:0;opacity:0}
.kick{position:absolute;top:190px;left:0;right:0;text-align:center;color:#D4AF37;font:700 30px 'Inter';letter-spacing:.32em}
.kick:before,.kick:after{content:'';display:inline-block;width:60px;height:3px;background:#D4AF37;vertical-align:middle;margin:0 22px 6px}
.h{position:absolute;top:250px;height:320px;left:50px;right:50px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font-weight:900;font-size:96px;line-height:1.02;text-wrap:balance}
.h div span{display:block}
.h span{color:#E2BD4A}
.phone{position:absolute;left:50%;top:620px;width:680px;padding:14px;background:#050B18;border-radius:86px;box-shadow:0 0 0 3px #D4AF37,0 36px 80px rgba(0,0,0,.55);overflow:hidden}
.scr{border-radius:72px;overflow:hidden;height:1450px}
.scr img{display:block;width:100%;height:auto;transform-origin:50% 0}
.icon{position:absolute;left:50%;border-radius:22%;overflow:hidden;box-shadow:0 0 0 3px #D4AF37,0 30px 70px rgba(0,0,0,.5)}
.icon img{display:block;width:100%;height:100%}
.big{position:absolute;left:60px;right:60px;text-align:center;color:#fff;font-weight:900;line-height:1.0}
.sub{position:absolute;left:0;right:0;text-align:center;color:#E9EEF7;font:600 44px 'Inter'}
.pill{position:absolute;left:50%;transform:translateX(-50%);padding:30px 64px;border-radius:999px;background:linear-gradient(180deg,#E9C65A,#C9A132);color:#0B1B3A;font:800 50px 'Inter';white-space:nowrap;box-shadow:0 18px 50px rgba(0,0,0,.4)}
.small{position:absolute;left:0;right:0;text-align:center;color:rgba(233,238,247,.75);font:500 32px 'Inter'}
</style></head><body><div id="bg"></div><div id="frame"></div>
<div class="layer" id="intro"><div class="kick">FOOTBALL CLUB INC.</div>
 <div class="icon" id="iIcon" style="width:420px;height:420px;top:560px;margin-left:-210px"><img src="${d(ICON)}"></div>
 <div class="big" id="iH" style="top:1100px;font-size:92px">THINK YOU COULD<br><span style="color:#E2BD4A">RUN A FOOTBALL CLUB?</span></div></div>
${scenes.map((s,i)=>`<div class="layer" id="s${i}"><div class="kick">FOOTBALL CLUB INC.</div><div class="h"><div id="h${i}">${s[1]} <span>${s[2]}</span></div></div>
 <div class="phone" id="p${i}"><div class="scr"><img id="m${i}" src="${d(path.join(IN,s[0]))}"></div></div></div>`).join('')}
<div class="layer" id="end">
 <div class="icon" id="eIcon" style="width:360px;height:360px;top:330px;margin-left:-180px"><img src="${d(ICON)}"></div>
 <div class="big" id="eH" style="top:780px;font-size:92px">FOOTBALL CLUB INC.</div>
 <div class="sub" id="eS" style="top:900px;color:#E2BD4A;font-weight:700">Idle Tycoon</div>
 <div class="big" id="eT" style="top:1030px;font-size:120px;color:#E2BD4A">PROVE IT.</div>
 <div class="pill" id="eP" style="top:1290px">Available on the App Store</div>
 <div class="small" id="eF" style="top:1460px">Free download · In-app purchases</div>
</div>
<script>
const cl=(x)=>Math.max(0,Math.min(1,x)), eo=(x)=>1-Math.pow(1-cl(x),3), sm=(x)=>{x=cl(x);return x*x*(3-2*x)};
const $=id=>document.getElementById(id);
const fade=(t,a,b,f=0.35)=>sm((t-a)/f)*(1-sm((t-(b-f))/f));
window.renderAt=t=>{
 // intro 0-2.6
 let o=0; $('intro').style.opacity=o;
 let k=eo(t/0.9); $('iIcon').style.transform='translateY('+(60*(1-k))+'px) scale('+(0.8+0.2*k)+')';
 let h=eo((t-0.5)/0.8); $('iH').style.opacity=h; $('iH').style.transform='translateY('+(40*(1-h))+'px)';
 // scenes 2.3 + i*2.3, each 2.6 long (0.3 overlap)
 for(let i=0;i<1;i++){const a=0,b=3.6;$('s'+i).style.opacity=1-sm((t-(b-0.3))/0.3);
  const p=eo((t-a)/0.7); $('p'+i).style.transform='translate(-50%,'+(140*(1-p))+'px)';
  const q=eo((t-a-0.15)/0.6); $('h'+i).style.opacity=q; $('h'+i).style.transform='translateY('+(30*(1-q))+'px)';
  const z=cl((t-a)/3.6); $('m'+i).style.transform='scale('+(1+0.05*z)+')';}
 // end 11.5-15
 const e=3.3; $('end').style.opacity=sm((t-e)/0.35);
 const ei=eo((t-e)/0.7); $('eIcon').style.transform='scale('+(0.75+0.25*ei)+')';
 [['eH',0.2],['eS',0.35],['eT',0.5],['eP',0.75],['eF',0.95]].forEach(([id,dl])=>{const v=eo((t-e-dl)/0.6);$(id).style.opacity=v;$(id).style.transform=(id==='eP'?'translateX(-50%) ':'')+'translateY('+(30*(1-v))+'px)';});
 const pul=t>e+1.6?1+0.03*Math.sin((t-e-1.6)*4):1; $('eP').style.transform+=' scale('+pul+')';
};
</script></body></html>`;
(async()=>{
 const br=await chromium.launch(); const p=await br.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
 await p.setContent(html,{waitUntil:'load'}); await p.evaluate(()=>document.fonts.ready);
 const ok=await p.$$eval('img',a=>a.every(i=>i.complete&&i.naturalWidth>0)); if(!ok) throw new Error('img');
 fs.mkdirSync(OUT,{recursive:true});
 for(let f=0;f<FPS*DUR;f++){await p.evaluate(t=>window.renderAt(t),f/FPS);
  await p.screenshot({path:path.join(OUT,String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94});}
 await br.close();
})();
