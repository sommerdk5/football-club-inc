// Youth departments with many players: Children ~10 h (79 players, 8 teams) and Academy 60-team club (15 teams, 300 players).
const B = require('./base');
const { page, header, tabs, deptSeg, flag, pos, stars, lv } = B;
const { CHIP } = require('./squad');

const hdr10 = () => header({ kicker: 'SQUAD · DIV 15', cash: '$2586', net: '+$91.83/min', md: 'MATCHDAY 121', t: '4:59', hud: [['grey','+ Coaches','$3235'],['green','Train Noah Weber','$2.00']] });
const hdr60 = () => header({ kicker: 'SQUAD · DIV 20', cash: '$2.50M', net: '+$1331/min', md: 'MATCHDAY 25', t: '4:58', hud: [['gold','Promote 201','ready'],['grey','+ Coaches','$7.66e+24'],['green','Train Player','$2.00']] });

function jrow(name, nat, l, d, age, st, cap, extra = {}) {
  const pct = Math.min(100, Math.round(l / cap * 100));
  const ready = l >= cap;
  const right = extra.right || (ready
    ? `<div class="promo">Move up<small>→ ${B.DEPT[d + 1]}</small></div>`
    : `<div style="flex:none;width:70px;text-align:right"><div style="font:700 11.5px Inter;color:var(--mfg)">Lv ${l}/${cap}</div><div style="height:6px;border-radius:3px;background:var(--muted);margin-top:4px;overflow:hidden"><div style="width:${pct}%;height:100%;background:${B.DEPT_C[d]}"></div></div></div>`);
  const chips = (extra.chips || []).map(c => CHIP[c]).join('');
  return `<div class="prow" style="min-height:52px">${lv(l, d, 'sm')}
  <div class="grow"><div class="l1"><span class="nm">${name}</span>${flag(nat)}${chips}</div>
  <div class="meta">${extra.pos ? `<span class="pos" style="border-style:dashed">${B.pitch(extra.pos, 10)}~${extra.pos}</span>` : ''}<b style="color:var(--navy)">${age} y</b>${stars(st)}<span>fee +$0.50/min</span></div></div>${right}</div>`;
}

function teamRow(letter, name, div, place, n, lvRange, ready, open, form) {
  return `<div class="trow" style="display:flex;align-items:center;gap:10px;padding:8px 12px;min-height:50px;border-top:1px solid #ECEAD8;${open ? 'background:#F7F4E4' : ''}">
  <span style="flex:none;width:24px;height:24px;border-radius:7px;background:var(--navy);color:var(--chalk);font:800 12px/24px Inter;text-align:center">${letter}</span>
  <div class="grow"><div style="font:600 14px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${name}</div>
  <div class="meta" style="font-size:12px">${div}${place ? ` · <b style="color:var(--navy)">${place}</b>` : ''} · ${lvRange}</div></div>
  ${form ? `<span style="display:flex;gap:2px">${form.split('').map(f => `<span style="width:16px;height:16px;border-radius:4px;font:800 11px/16px Inter;text-align:center;color:#fff;background:${f === 'W' ? 'var(--pos)' : f === 'D' ? '#8E95A6' : 'var(--alert)'}">${f}</span>`).join('')}</span>` : ''}
  ${ready ? `<span class="chip c-ready">${ready} ↑</span>` : ''}
  <span style="font:700 16px Inter;color:var(--mfg);width:12px">${open ? '⌄' : '›'}</span></div>`;
}

function children10h(tall) {
  const needs = [
    jrow('Wesley de Souza', 'BR', 3, 0, 8, 4, 3, { chips: ['age'] }),
    jrow('Jonas Wagner', 'DE', 3, 0, 8, 3, 3, { chips: ['age'] }),
    jrow('Han Tae-hyun', 'KR', 3, 0, 7, 3, 3),
    jrow('Lucas Moreau', 'FR', 2, 0, 8, 2, 3, { chips: ['age'], right: `<div class="promo" style="background:var(--gold);color:var(--navy);box-shadow:0 2px 0 #C99A00">Train<small>$1.00 → Lv 3</small></div>` }),
  ];
  const teamA = [
    ['Oliver Bennett', 'GB', 2, 7, 3], ['Mateo Ruiz', 'ES', 2, 6, 2], ['Kenji Mori', 'JP', 2, 6, 3], ['Emil Sørensen', 'DK', 2, 7, 2], ['Samuel Okoye', 'NG', 1, 5, 4],
    ['Luca Bianchi', 'IT', 1, 6, 2], ['Noah Fischer', 'DE', 1, 5, 3], ['Hugo Lambert', 'FR', 1, 5, 1], ['Daan de Vries', 'NL', 1, 6, 2], ['Rui Carvalho', 'PT', 1, 5, 3],
  ].map(([n, c, l, a, s]) => jrow(n, c, l, 0, a, s, 3));
  return page(`${hdr10()}<div class="body">
${deptSeg(0, ['79', '7', '4', '2', '13'], { 0: ['4', 'g'], 1: ['1', 'r'] })}
<div class="card" style="margin-top:8px;padding:10px 12px;background:var(--navy);border-color:var(--navy);color:var(--chalk);box-shadow:0 2px 0 #000">
 <div style="display:flex;align-items:baseline;gap:8px"><span class="kick">CHILDREN · AGES 5–8 · LOCAL LEAGUE 5v5</span></div>
 <div style="display:flex;align-items:baseline;gap:8px;margin-top:3px"><span style="font:700 17px Inter">8 teams · 79 players</span><span style="margin-left:auto;font:600 12px Inter;color:#C9CFDD">Y-season 13 · R1/10</span></div>
 <div style="display:flex;gap:6px;margin-top:8px">${[['A', 'Div 2', '5th'], ['B', 'Div 3', '5th'], ['C', 'Div 4', '4th'], ['D', 'Div 6', '2nd'], ['+4', '', '']].map(([a, b, c]) => `<div style="flex:1;background:var(--navySoft);border-radius:9px;padding:5px 6px;text-align:center"><div style="font:800 12px Inter;color:var(--gold)">${a}</div><div style="font:600 11px Inter;color:#C9CFDD">${b || 'more'}</div><div style="font:700 12px Inter">${c || '›'}</div></div>`).join('')}</div>
</div>
<div class="card" style="margin-top:8px;overflow:hidden">
 <div class="sec"><span class="t">NEEDS YOU · 4</span><span class="r">Move up all 3 ›</span></div>${needs.join('')}
 <div class="note" style="padding:6px 12px 10px;font-size:12px">AGE LIMIT = turns 9 at season end. Ready players move up automatically then; Lucas needs 1 more level first.</div>
</div>
<div class="card" style="margin-top:8px;overflow:hidden">
 <div class="sec"><span class="t">TEAMS · 8</span><span class="r">tap to open</span></div>
 ${teamRow('A', 'Frostwick Beacons', 'Div 2', '5th', 10, 'Lv 1–2', 0, true, 'DDD')}
 ${tall ? teamA.join('') : teamA.slice(0, 2).join('')}
 ${tall ? [['B', 'Meadowcross Pioneers', 'Div 3', '5th', 10, 'Lv 1–3', 1, 'WWW'], ['C', 'Yewbank Plovers', 'Div 4', '4th', 10, 'Lv 1–3', 1, 'LWW'], ['D', 'Harbourside Anchors', 'Div 6', '2nd', 10, 'Lv 1–2', 0, 'WWD'], ['E', 'Cloverhithe Wrens', 'Div 7', '6th', 10, 'Lv 1–3', 1, 'LLD'], ['F', 'Sandhollow Larks', 'Div 8', '3rd', 10, 'Lv 1–2', 0, 'WDL'], ['G', 'Greyhaven Kites', 'Div 9', '1st', 10, 'Lv 1–3', 1, 'WWW'], ['H', 'Coldharbour Finches', 'Friendlies', '', 9, 'Lv 1', 0, '']].map(t => teamRow(t[0], t[1], t[2], t[3], t[4], t[5], t[6], false, t[7])).join('') : ''}
</div>
<div class="card" style="margin-top:8px;padding:10px 12px;display:flex;align-items:center;gap:10px"><div class="grow"><div style="font:700 14px Inter">Development</div><div class="note">Train all x1 · up to $32.00 · x1 / x5 / x10 / Max</div></div><div class="btn b-green" style="min-height:40px">Train all</div></div>
</div>${tabs()}`, { tall });
}

function academy60(tall) {
  const needs = [
    ['Jonas Berg', 'NO', 15, 18, 4, 'FWD', ['age']], ['Theo Whitlock', 'GB', 15, 18, 3, 'GK', ['age']], ['Malik Diallo', 'FR', 15, 17, 5, 'MID', []],
    ['Emil Sand', 'SE', 15, 18, 2, 'DEF', ['age']], ['Rafael Nunes', 'BR', 15, 18, 3, 'MID', ['age']],
  ].map(([n, c, l, a, s, p, ch]) => `<div class="prow" style="min-height:52px">${lv(l, 3, 'sm')}<div class="grow"><div class="l1"><span class="nm">${n}</span>${flag(c)}${ch.map(x => CHIP[x]).join('')}</div><div class="meta">${pos(p)}<b style="color:var(--navy)">${a} y</b>${stars(s)}<span>fee +$0.50</span></div></div><div class="promo">Promote<small>→ Senior</small></div></div>`);
  const teams = [
    ['A', 'Quillmere Ambers', 'Div 8', '1st', 20, 'Lv 13–15', 6, 'WWW'], ['B', 'Kilnbrook Avocets', 'Div 8', '1st', 20, 'Lv 13–15', 5, 'WWW'], ['C', 'Hollyquay Wagtails', 'Div 8', '1st', 20, 'Lv 12–15', 4, 'WWW'],
    ['D', 'Tinderholt Goldcrests', 'Div 9', '2nd', 20, 'Lv 12–15', 1, 'WDW'], ['E', 'Lockside Bitterns', 'Div 9', '1st', 20, 'Lv 11–14', 1, 'WWL'], ['F', 'Gullhaven Hedgehogs', 'Div 10', '3rd', 20, 'Lv 11–14', 1, 'DWW'],
    ['G', 'Vinegate Nightjars', 'Div 10', '1st', 20, 'Lv 10–14', 0, 'WWW'], ['H', 'Thimblewick Kestrels', 'Div 11', '4th', 20, 'Lv 10–13', 0, 'LWD'], ['I', 'Wheatley Cross Golds', 'Div 11', '2nd', 20, 'Lv 10–13', 0, 'WLW'],
    ['J', 'Ashcombe Herons', 'Div 12', '1st', 20, 'Lv 10–13', 0, 'WWW'], ['K', 'Brindle Moor Owls', 'Div 12', '5th', 20, 'Lv 10–12', 0, 'LLW'], ['L', 'Saltmarsh Terns', 'Div 13', '2nd', 20, 'Lv 10–12', 0, 'WDW'],
    ['M', 'Pebbleford Swifts', 'Div 13', '3rd', 20, 'Lv 10–12', 0, 'DWD'], ['N', 'Oakridge Robins', 'Div 14', '1st', 20, 'Lv 10–12', 0, 'WWW'], ['O', 'Fernley Larks', 'Div 14', '2nd', 20, 'Lv 10–11', 0, 'WDW'],
  ];
  const shown = tall ? teams : teams.slice(0, 3);
  return page(`${hdr60()}<div class="body">
${deptSeg(3, ['150', '225', '225', '300', '23/25'], { 3: ['18', 'g'] })}
<div class="card" style="margin-top:8px;padding:10px 12px;background:var(--navy);border-color:var(--navy);color:var(--chalk);box-shadow:0 2px 0 #000">
 <div class="kick">ACADEMY · AGES 16–18 · ACADEMY LEAGUE 11v11</div>
 <div style="display:flex;align-items:baseline;gap:8px;margin-top:3px"><span style="font:700 17px Inter">15 teams · 300 players</span><span style="margin-left:auto;font:600 12px Inter;color:#C9CFDD">Y-season 3 · R5/10</span></div>
 <div style="display:flex;gap:6px;margin-top:8px">${[['1st', '9 teams'], ['2nd–3rd', '5 teams'], ['4th+', '1 team'], ['Dev League', '12 teams']].map(([a, b]) => `<div style="flex:1;background:var(--navySoft);border-radius:9px;padding:5px 6px;text-align:center"><div style="font:800 12.5px Inter;color:var(--gold)">${a}</div><div style="font:600 11px Inter;color:#C9CFDD">${b}</div></div>`).join('')}</div>
</div>
<div class="card" style="margin-top:8px;overflow:hidden">
 <div class="sec"><span class="t">READY FOR SENIOR · 18</span><span class="r">Senior: 2 free slots</span></div>${needs.slice(0, tall ? 5 : 3).join('')}
 <div style="display:flex;gap:8px;padding:8px 12px 10px"><div class="btn b-ghost" style="flex:1;min-height:40px;font-size:13px">Show all 18 ›</div><div class="btn b-green" style="flex:1.3;min-height:40px;font-size:13px">Promote suggested 2<small>Berg FWD + Whitlock GK · why ›</small></div></div>
</div>
<div class="card" style="margin-top:8px;overflow:hidden">
 <div class="sec"><span class="t">TEAMS · 15</span><span class="r">sorted by division</span></div>
 ${shown.map(t => teamRow(t[0], t[1], t[2], t[3], t[4], t[5], t[6], false, t[7])).join('')}
 ${tall ? '' : `<div class="note" style="padding:8px 12px 12px">+ 12 more teams</div>`}
 ${teamRow('Dev', 'Development League', '12 teams', 'best: 3rd in its group', '—', 'collapsed', 0, false, '').replace('— players · collapsed', 'opens a table')}
</div>
</div>${tabs()}`, { tall });
}

function register(add) {
  add('a02-children-10h', children10h(false));
  add('a02-children-10h-full', children10h(true), { tall: true, scale: 1, dir: 'screens/full' });
  add('a03-academy-60teams', academy60(false));
  add('a03-academy-60teams-full', academy60(true), { tall: true, scale: 1, dir: 'screens/full' });
}
module.exports = { register, jrow, teamRow };
