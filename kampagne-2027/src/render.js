const { chromium } = require('playwright');
const path=require('path');
(async()=>{
  const files=process.argv.slice(2);
  const b=await chromium.launch();
  const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:+(process.env.DSF||1)});
  for(const f of files){
    await p.goto('file://'+path.resolve(f));
    await p.evaluate(()=>document.fonts.ready);
    await p.waitForTimeout(300);
    const out=process.env.OUT? path.join(process.env.OUT,path.basename(f,'.html')+'.png') : f.replace('.html','.png');
    await p.locator('.c').screenshot({path:out});
    console.log(out);
  }
  await b.close();
})();
