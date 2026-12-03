const { chromium } = require('playwright');
(async () => {
  const dir = '/home/user/fci-league/CLAUDE_REVIEW/league-system/mockups';
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const f of ['matchday-early','matchday-mid','matchday-banner','team-detail','trophy-cabinet','department-youth']) {
    await p.goto('file://' + dir + '/' + f + '.html'); await p.waitForTimeout(150);
    await p.screenshot({ path: dir + '/' + f + '.png', fullPage: f !== 'matchday-banner' });
    console.log(f, await p.evaluate(() => document.body.scrollHeight));
  }
  await b.close();
})();
