const { renderAll } = require('./render');
const fs = require('fs');
const only = process.argv[2];
const shots = [];
const add = (name, html, o = {}) => shots.push({ name, html, ...o });
const S = require('./squad');
add('a01-senior-1000h', S.seniorScreen(false));
add('a01-senior-1000h-full', S.seniorScreen(true), { tall: true, scale: 1, dir: 'screens/full' });
for (const f of ['./youth', './card', './flows', './season']) { try { require(f).register(add); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } }
fs.mkdirSync(__dirname + '/../screens/full', { recursive: true });
renderAll(only ? shots.filter(s => s.name.startsWith(only)) : shots).then(m => {
  const f = __dirname + '/metrics.json';
  const old = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {};
  fs.writeFileSync(f, JSON.stringify({ ...old, ...m }, null, 1));
});
