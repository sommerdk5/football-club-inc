// Beregner WCAG 2.x kontrastforhold for farvepar brugt i Football Club Inc (constants/colors.ts + hardkodede værdier).
// Kør: node CLAUDE_REVIEW/simulations/ux-contrast.js
function hex(h){h=h.replace('#','');let a=1;if(h.length===8){a=parseInt(h.slice(6),16)/255;h=h.slice(0,6);}return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16),a};}
function blend(fg,bg){const f=hex(fg),b=hex(bg);const m=k=>Math.round(f[k]*f.a+b[k]*(1-f.a));return '#'+['r','g','b'].map(k=>m(k).toString(16).padStart(2,'0')).join('');}
function opac(fg,o,bg){const f=hex(fg),b=hex(bg);return '#'+['r','g','b'].map(k=>Math.round(f[k]*o+b[k]*(1-o)).toString(16).padStart(2,'0')).join('');}
function L(h){const c=hex(h);return ['r','g','b'].map(k=>{let v=c[k]/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}).reduce((s,v,i)=>s+v*[0.2126,0.7152,0.0722][i],0);}
function ratio(a,b){const x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
const C={text:'#14213D',background:'#EEF1E2',card:'#FFFBF0',primary:'#1B7A43',primaryEdge:'#12592F',primarySoft:'#DDF2E3',alert:'#E4482F',unavailable:'#CDD0C4',unavailableForeground:'#4F5346',primaryForeground:'#FFF8EC',secondary:'#14213D',secondaryForeground:'#FFF8EC',muted:'#E3E3CF',mutedForeground:'#5E6253',accent:'#F4C430',destructive:'#B3261E',navySoft:'#24345E',positive:'#2E7F45',turf:'#3FA35B',goldSoft:'#FFF0BF',coralSoft:'#FCE0D7',turfSoft:'#DCEFD2',mint:'#9BE5AE',rose:'#FFA594',sky:'#CFE6E0'};
const pairs=[
 ['Brødtekst foreground på background',C.text,C.background,'ui.tsx'],
 ['Muted (13pt) på card','#5E6253',C.card,'ui.tsx:268'],
 ['Muted på background','#5E6253',C.background,'ui.tsx:268'],
 ['Muted på muted (Seg inaktiv label 12pt)',C.mutedForeground,C.muted,'ui.tsx:236'],
 ['Primær knap: primaryForeground på primary',C.primaryForeground,C.primary,'ui.tsx:211'],
 ['Utilgængelig knap: unavailableForeground på unavailable',C.unavailableForeground,C.unavailable,'ui.tsx:211'],
 ['Utilgængelig knap sub-tekst (opacity .85)',opac(C.unavailableForeground,0.85,C.unavailable),C.unavailable,'ui.tsx:225'],
 ['Danger knap',C.primaryForeground,C.destructive,'ui.tsx:211'],
 ['Gold knap: foreground på accent',C.text,C.accent,'ui.tsx:213'],
 ['Ghost knap: foreground på muted',C.text,C.muted,'ui.tsx:213'],
 ['Header kicker accent på secondary (11pt)',C.accent,C.secondary,'ui.tsx:161'],
 ['HUD label accent på navySoft (10pt)',C.accent,C.navySoft,'ui.tsx:76'],
 ['HUD NET mint på navySoft',C.mint,C.navySoft,'ui.tsx:77'],
 ['HUD NET rose på navySoft',C.rose,C.navySoft,'ui.tsx:77'],
 ['HUD "SENIOR XI" #FFF8ECB8 på navySoft',blend('#FFF8ECB8',C.navySoft),C.navySoft,'ui.tsx:82'],
 ['Quick-chip utilgængelig: chalk på #FFF8EC24 over navy',C.secondaryForeground,blend('#FFF8EC24',C.secondary),'ui.tsx:96'],
 ['Quick-chip aktiv: chalk på primary',C.secondaryForeground,C.primary,'ui.tsx:96'],
 ['Alert-tekst (#E4482F) på card (12pt warnings)',C.alert,C.card,'index.tsx:206, squad.tsx:123'],
 ['Alert-tekst på background',C.alert,C.background,'business.tsx:63'],
 ['Destructive tekst på card',C.destructive,C.card,'index.tsx:190'],
 ['Positive tekst på card',C.positive,C.card,'index.tsx:189'],
 ['Primary tekst på card',C.primary,C.card,'ui.tsx:194'],
 ['Kicker primary på primarySoft (Campaign-kort)',C.primary,C.primarySoft,'Stadium.tsx:115'],
 ['Muted på primarySoft',C.mutedForeground,C.primarySoft,'Stadium.tsx:116'],
 ['Muted på goldSoft',C.mutedForeground,C.goldSoft,'Stadium.tsx:122'],
 ['Kicker primary på goldSoft (Sponsor-kort)',C.primary,C.goldSoft,'Stadium.tsx:121'],
 ['Tab bar inaktiv mutedForeground på card',C.mutedForeground,C.card,'(tabs)/_layout.tsx:40'],
 ['Tab bar aktiv primary på card',C.primary,C.card,'(tabs)/_layout.tsx:39'],
 ['Turf "W" chip: chalk på turf',C.secondaryForeground,C.turf,'league.tsx:239'],
 ['Alert "L" chip: chalk på alert',C.secondaryForeground,C.alert,'league.tsx:239'],
 ['Draw chip: chalk på mutedForeground',C.secondaryForeground,C.mutedForeground,'league.tsx:233'],
 ['Score box WIN: chalk på turf (9pt "WIN")','#FFF8EC',C.turf,'ui.tsx:126'],
 ['League hero sekundær tekst opacity .7 på secondary',opac(C.secondaryForeground,0.7,C.secondary),C.secondary,'league.tsx:307'],
 ['Stadium "/ seats" opacity .6 på secondary',opac(C.secondaryForeground,0.6,C.secondary),C.secondary,'Stadium.tsx:95'],
 ['Gate fejltekst opacity .75 på secondary',opac(C.secondaryForeground,0.75,C.secondary),C.secondary,'ui.tsx:285'],
 ['Milestone claimed (opacity .55) muted på card',opac(C.mutedForeground,0.55,C.card),C.card,'more.tsx:270'],
 ['FirstSteps done (opacity .55) foreground på card',opac(C.text,0.55,C.card),C.card,'FirstSteps.tsx:60'],
 ['Plot-label NAVY opacity .55 på græs #CFE3B4',opac('#14213D',0.55,'#CFE3B4'),'#CFE3B4','Grounds.tsx:83'],
 ['Afdelingsdot YOUTH #FF8A3D på card (ikke-tekst, 3:1)', '#FF8A3D',C.card,'Grounds.tsx:24'],
 ['Afdelingsdot CHILDREN #F4C430 på card (ikke-tekst)', '#F4C430',C.card,'Grounds.tsx:24'],
 ['Player-level tekst foreground på DEPT Talent #E4482F','#14213D','#E4482F','squad.tsx:113'],
 ['Player-level tekst foreground på DEPT Youth #FF8A3D','#14213D','#FF8A3D','squad.tsx:113'],
 ['Player-level chalk på Academy #4F7CFF','#FFF8EC','#4F7CFF','squad.tsx:113'],
 ['Toast: background-farve på foreground',C.background,C.text,'ui.tsx:180'],
 ['Grounds hint NAVY på #FFFBF0D9 over sky',C.text,blend('#FFFBF0D9','#BFDCC8'),'Grounds.tsx:~596'],
 ['Grounds tæller GOLD 9pt på #14213DE8 over sky',C.accent,blend('#14213DE8','#BFDCC8'),'Grounds.tsx:~592'],
 ['Win-chance rose #FFA594 på navySoft',C.rose,C.navySoft,'league.tsx:305'],
 ['Cover-tekst turf på card (11pt)',C.turf,C.card,'Stadium.tsx:48'],
 ['Pris i utilg. preview: unavailableForeground på muted',C.unavailableForeground,C.muted,'GroundUpgrade.tsx:165'],
];
console.log('| Par | Forgrund | Baggrund | Forhold | AA normal (4.5) | AA stor/ikke-tekst (3.0) | Kilde |');
console.log('|---|---|---|---|---|---|---|');
for(const [n,f,b,src] of pairs){const r=ratio(f,b);console.log(`| ${n} | ${f} | ${b} | ${r.toFixed(2)}:1 | ${r>=4.5?'OK':'FEJL'} | ${r>=3?'OK':'FEJL'} | ${src} |`);}
