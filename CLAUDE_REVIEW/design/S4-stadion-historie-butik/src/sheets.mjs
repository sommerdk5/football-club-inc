// Before/after contact sheets. Before = baseline screenshots (00-baseline/screens), after = ../screens.
import { page, writeOut, asset, ringBadge, crest } from './lib.mjs';

const B = (id) => `../../00-baseline/screens/${id}.png`;
const A = (id) => `../screens/${id}.png`;
const css = `
body{background:#F3F1E7}
.sheet-page{padding:28px 32px 34px;background:#F3F1E7;color:var(--navy);font-family:var(--font-ui)}
h1{font:800 28px/34px var(--font-ui)} .lead{font:500 15px/21px var(--font-ui);color:var(--mutedFg);margin-top:4px;max-width:1500px}
.row{margin-top:22px}
.row h2{font:800 18px/22px var(--font-ui);display:flex;align-items:center;gap:10px}
.tag{font:800 11px/1 var(--font-ui);letter-spacing:.08em;padding:5px 8px;border-radius:7px;text-transform:uppercase}
.tb{background:#5E6253;color:#fff}.ta{background:var(--turf);color:#fff}.tr{background:#E4482F;color:#fff}.tn{background:var(--navy);color:var(--gold)}
.items{display:flex;gap:16px;margin-top:10px;align-items:flex-start}
.it{flex:none}
.it img.ph{display:block;border-radius:22px;box-shadow:0 0 0 1px rgba(20,33,61,.18),0 8px 18px rgba(20,33,61,.12)}
.it .c{font:700 13px/17px var(--font-ui);margin-top:8px}
.it .d{font:500 12px/16px var(--font-ui);color:var(--mutedFg);margin-top:2px}
.arrow{align-self:center;font:800 28px var(--font-ui);color:var(--mutedFg)}
.box{background:#FFFBF0;border:1px solid #D6D6BE;border-radius:16px;padding:14px 16px;font:500 13px/19px var(--font-ui)}
.box b{font-weight:800}
.strip{display:flex;gap:10px;margin-top:10px}
.st{width:214px;flex:none;background:#FFFBF0;border:1px solid #D6D6BE;border-radius:18px;overflow:hidden;box-shadow:0 3px 0 #D6D6BE}
.st .art{height:172px;position:relative;overflow:hidden}
.st .art img{width:100%;height:100%;object-fit:cover}
.st .art .rb{position:absolute;right:6px;bottom:6px;background:rgba(255,251,240,.92);border-radius:14px;padding:2px}
.st .art .dv{position:absolute;left:8px;top:8px;font:800 11px/1 var(--font-ui);letter-spacing:.06em;padding:5px 7px;border-radius:7px}
.st .tx{padding:10px 12px 12px}
.st .cap{font:700 26px/1 var(--font-display)}
.st .cap small{font:600 12px var(--font-ui);color:var(--mutedFg)}
.st .n{font:700 14px/18px var(--font-ui);margin-top:4px}
.st .d{font:500 12px/16px var(--font-ui);color:var(--mutedFg);margin-top:2px}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:18px}
`;
const item = (src, c, d = '', w = 300) => `<div class="it" style="width:${w}px"><img class="ph" src="${src}" style="width:${w}px"><div class="c">${c}</div>${d ? `<div class="d">${d}</div>` : ''}</div>`;
const sheet = (id, title, lead, inner, w) => `<div class="sheet-page" id="${id}" style="width:${w}px"><h1>${title}</h1><div class="lead">${lead}</div>${inner}</div>`;
const row = (tagCls, tag, title, items) => `<div class="row"><h2><span class="tag ${tagCls}">${tag}</span>${title}</h2><div class="items">${items}</div></div>`;

// 1 · Stadium progression
const tiers = [
  ['g-10min.jpg', 'd4', 'DIV 20', '10 min', '—', 'Grass pitch & rail', 'Ingen tribune endnu. "Future stadium"-skilt viser, hvor det kommer.', null],
  ['g-1h.jpg', 'd4', 'DIV 18', '≈ 1 t', '—', 'Clubhouse & changing rooms', 'Klubhus, omklædning, flere baner (V2 distrikter).', null],
  ['stand-L1.jpg', 'd4', 'DIV 15', '≈ 10 t', '580', 'Terraces · L1', 'Første seniorstadion. Tal = baseline mid-10h.', null],
  ['stand-L2.jpg', 'd3', 'DIV 10', '≈ 20 t', '≈ 2,400', 'Covered stands · L2', 'Tag, klubfarver, navneskilt.', null],
  ['stand-L3.jpg', 'd2', 'DIV 5', '≈ 30 t', '≈ 5,000', 'Two-tier · L3', 'Overetage, VIP-boks.', null],
  ['stand-L4.jpg', 'd1', 'DIV 1', '≈ 45 t', '7,960', 'Full bowl · L4', 'Lukket skål. Tal = baseline late-1000h.', 0],
  ['g-100h-md.jpg', 'd1', 'DIV 1 · RING 5', '≈ 150 t', '12,820', 'Rings 1–5', '+10 % pr. ring, kun tjente penge. Kunst: ring = overetage/hjørne.', 5],
  ['g-stress-md.jpg', 'd1', 'DIV 1 · RING 10', '≈ 1,000 t', '20,650', 'All 10 rings', 'Drømmen ud over 500 t (plan/05 P7).', 10],
];
const tierCol = { d1: 'background:#F4C430;color:#14213D', d2: 'background:#C9D2E3;color:#14213D', d3: 'background:#E2B48A;color:#14213D', d4: 'background:#DDF2E3;color:#12592F' };
const strip = `<div class="strip">${tiers.map(([img, c, dv, h, cap, n, d, rings]) => `<div class="st"><div class="art"><img src="${asset(img)}" style="object-position:${img.startsWith('stand') ? '50% 10%' : '50% 55%'}"><span class="dv" style="${tierCol[c]}">${dv}</span>${rings !== null ? `<span class="rb">${ringBadge(rings, 54, { next: rings < 10 })}</span>` : ''}</div><div class="tx"><div class="cap">${cap} <small>seats</small></div><div class="n">${n}</div><div class="d">${h} · ${d}</div></div></div>`).join('')}</div>`;
const s1 = sheet('01-stadion-progression-foer-efter', 'Stadion & faciliteter · progression Div 20 → Div 1 + 10 stadionringe (PROTOTYPE)',
  'Bygger på den godkendte A+C-hybrid og grounds V2 (organisk layout, alt købt er synligt). Kunsten i båndet er de eksisterende renders fra <b>claude/visual-research</b> (stand L1–L4) og <b>claude/visual-grounds</b> V2 (10 min/1 t/100 t/stress) – vist i standardpaletten (grøn); spillet omfarver efter klubfarver (V0-ark 09). Ringe: 10 × +10 %, kun tjente penge, bag funktionsflag (beslutning 28/29). Timer og pladstal mellem 580 og 7.960 er illustrative.',
  row('tb', 'Før · RC 1.2.0', 'Stadion = tal, lister og advarsler (3,8–5,0 skærme scroll)', [item(B('bz-01-stadium-10min'), 'bz-01 · 10 min', 'Grå knap, ingen visualisering'), item(B('bz-02-stadium-10h'), 'bz-02 · 10 t', '556/580 seats'), item(B('bz-03-stadium-1000h'), 'bz-03 · 1000 t', '4 advarsler, 7.960 seats'), item(B('bz-15-grounds-zoomed-out-1000h'), 'bz-15 · grounds 1000 t', 'Stadion er en lille del af plot-gitteret')].join('')) +
  `<div class="row"><h2><span class="tag ta">Efter</span>Progressionsbånd – samme kunststil hele vejen; ringe-badge er det nye signatur-element</h2>${strip}</div>` +
  row('ta', 'Efter', 'Stadium-fanen og ring-milepælen', [item(A('st-01-stadium-after'), 'st-01 · Stadium (Div 1, ring 2)', 'Kunst øverst, én næste ring, pris i "≈ kampdage", maks. 2 problemer'), item(A('st-02-ring-complete'), 'st-02 · Ring åbnet', 'Halvt ark, badge fyldes (600 ms), → Club History'), `<div class="box" style="width:600px;align-self:stretch"><b>Behold</b>: forecast-tal, kampagne/sponsor-kort, standnavne, "Build"-knapper og tal i dag.<br><b>Ændr</b>: stadionet vises som stadion (hero med kunst), næste store mål (ring) står øverst, problemer begrænses til de 2 vigtigste med pris direkte på knappen. Ringen fortæller en historie: "East upper tier", ikke "+10 %".<br><b>Hvorfor</b>: ejerens princip "stadionudvidelser skal føles som reelle milepæle" og bz-01…03 viser 3,8–5,0 skærme scroll uden et billede af stadionet.<br><b>Kræver</b>: 3–4 nye ring-sprites pr. stadion-niveau (overetage, hjørner, tag) i A+C-hybriden – reuse-audit nævner allerede manglende VIP/stewards. Ringe-badgen er ren SVG.</div>`].join('')), 2050);

// 2 · Match
const s2 = sheet('02-kampoplevelse-foer-efter', 'Kampoplevelse · resultat, tabeløjeblik, oprykning (PROTOTYPE)',
  'Idle-venligt: kampene kører stadig hvert 5. aktive minut, bannerets plads og tid (4,8 s / 7 s) er uændret, og intet kræver et tryk. Fuldskærm bruges kun til få æra-øjeblikke og kan springes over. Reducer bevægelse: statiske varianter.',
  row('tb', 'Før · RC 1.2.0', 'Kampbanner (nav-08) – i dag: score-boks + tekst; oprykning = samme banner i guld i 7 s', [item(B('nav-08-matchday-banner'), 'nav-08 · kampbanner', '"CLUB FIRST: first Youth League title" – ungdomsnyhed fylder banneret'), item(B('lg-10-senior-table-10h'), 'lg-10 · tabel', 'Tabellen ligger på holdsiden; ingen bevægelse vises'), `<div class="box" style="width:520px;align-self:stretch"><b>Det virker i dag</b>: banneret er kort, læsbart, ikke-blokerende, tryk → detaljer. Det beholdes som niveau 1.<br><br><b>Mangler</b>: hvem scorede, hvad betød det for tabellen, og en skelnen mellem en almindelig sejr og klubbens største dag. Oprykning til Div 1 ("begyndelsen på en ny æra", ejeren) ser ud som enhver anden oprykning.</div>`].join('')) +
  row('ta', 'Efter', 'Tre niveauer: 1 kamp · 2 titel/oprykning · 3 æra-øjeblik', [item(A('mt-01-result-banner'), 'mt-01 · Niveau 1: kampbanner', 'Målscorere, ▲ tabelplads, ungdom i én chip, synlig nedtælling'), item(A('mt-02-table-moment'), 'mt-02 · Tabeløjeblik (tryk "Details")', 'Rækken glider 3.→2.; op-/nedrykningslinjer'), item(A('mt-05-promotion-regular'), 'mt-05 · Niveau 2: oprykning', 'Dagens guld-banner + divisionsmærke + "Trophy added"'), item(A('mt-03-promotion-div1'), 'mt-03 · Niveau 3: Div 1-æra', 'Fuldskærm, spring over efter 0,6 s; ingen reklame'), item(A('mt-04-promotion-div1-reduce-motion'), 'mt-04 · Reducer bevægelse', 'Ingen konfetti/skalering; fade 120 ms')].join('')), 1700);

// 3 · Cup
const s3 = sheet('03-pokal-lodtraekning-bracket-sensation', 'Pokal · båndet lodtrækning, bracket, "Giant killing" og historik (PROTOTYPE)',
  'Findes ikke i RC 1.2.0 (intet "før"). Format efter plan/05 §5.3 (godkendt retning, endeligt efter simulering): spilleren + 3 klubber fra hvert af 5 bånd à 4 divisioner, runder med ligarunde 3/6/9/12, lavest rangerede har hjemmebane, ingen ekstra reklamer. Navnet "Challenge Cup" er en pladsholder (eget, intet varemærke). Præmier vist i $ efter planens ME-skala.',
  row('ta', 'Efter', 'Liga-fanen får segmentet Cup; sensationen gemmes i Club History', [item(A('cp-01-cup-draw'), 'cp-01 · Lodtrækning', 'Din kamp øverst (underdog-chance), alle 5 bånd synlige'), item(A('cp-02-cup-bracket'), 'cp-02 · Bracket', '"Your path" + resultater; overraskelser markeret'), item(A('cp-03-giant-killing'), 'cp-03 · Giant killing', 'Niveau 3-øjeblik: stempel, divisionsforskel, præmie, gemt'), item(A('cp-04-cup-history-entry'), 'cp-04 · Historik-post', 'Club History › Cup: "Greatest giant killings"')].join('') + `<div class="box" style="width:330px;align-self:stretch"><b>Hvorfor sådan</b><br>• Ejeren: "en sensation skal føles som en stor præstation" → eget stempel + plads i rekorderne (antal divisioner).<br>• Båndene gør "alle divisioner er med" synligt.<br>• Underdog-procenten er ærlig (styrke betyder noget).<br>• Ingen ny fane; Cup er et segment i League.<br><br><b>Åbent</b>: navn på pokalen; om sejrschancen skal vises (den gør i ligaen i dag).</div>`), 1720);

// 4a · Club History hub + growth
const s4a = sheet('04a-club-history-hub-vaekst', 'Club History · hub og vækst: ny klub → 100 t → 1000 t (PROTOTYPE)',
  'Signatur-identitet: "klubbens museum" – mørk navy med guldfolie, kapitel-tidslinje (æraer), trofæhylde med spotlys. Samme sted vokser med klubben: tomt men lovende ved 10 min, levende ved 100 t, overskueligt ved 1000 t (kapitler, ×n, Legends XI som forside). Indgang: League › History (erstatter "Trophies"-segmentet; S2 bør afgøre placering).',
  row('tb', 'Før', 'Trophies-segmentet og holdsidens History (RC) + next-gen-prototype', [item(B('lg-08-trophies-10h'), 'lg-08 · Trophies 10 t', '4,5 skærme; titler som ens gule kasser', 260), item(B('lg-09-trophies-1000h'), 'lg-09 · Trophies 1000 t', '5,6 skærme; 1.189 titler, ingen hierarki', 260), item(B('lg-12-senior-history-1000h'), 'lg-12 · Senior › History', 'Liste "S99 8 Div 2 · 6th"', 260), item('../../../../../fci-nextgen/CLAUDE_REVIEW/next-gen/plan/prototypes/03-legendernes-mur.png', 'next-gen 03 · Legendernes mur', 'Tidligere prototype (indhold genbrugt)', 260)].join('')) +
  row('ta', 'Efter', 'Én Club History-hub i tre aldre', [item(A('ch-02-hub-empty-new-club'), 'ch-02 · Ny klub (10 min)', 'Tom tilstand med silhuetter, "kommende legender", første post om 3:48'), item(A('ch-01-hub-100h'), 'ch-01 · 100 t', 'Kapitel 3, 31 seniortrofæer, 2 venter på optagelse'), item(A('ch-03-hub-1000h'), 'ch-03 · 1000 t', '12 kapitler foldet, ×n-tællere, Legends XI-strip')].join('') + `<div class="box" style="width:420px;align-self:stretch"><b>Behold</b>: alle tal fra Trophies (titler, oprykninger, rekordbog, topscorere, milestones) – de flyttes ind i sektionerne, intet slettes.<br><br><b>Ændr</b>: hierarki (store hædre > oprykningstitler > ungdom), trofæer som kunst i stedet for gule kasser, kapitler i stedet for endeløse lister.<br><br><b>Data</b>: hub, Trophy Room, Records kan bygges på eksisterende data (plan/08); Hall of Legends, Former Players og komplet sæsonlog kræver N1/N3/N7/N8 (plan/09).</div>`), 1780);

// 4b · sections
const s4b = sheet('04b-club-history-sektioner', 'Club History · Trophy Room, Hall of Legends, induktion, Records, Season Archive, Former Players (PROTOTYPE)',
  'Data er konsistente med baseline (Testbridge Rovers, Noé Dupont, He Peng m.fl.) og plan/09 (4 legende-mærker, 4–9 legender pr. 100 sæsoner, grundlæggergenerationen). Spillerrækker genbruger S3s sprog (niveau-cirkel, flag, positions-tag, Farewell). Legends XI: spilleren vælger selv 11 af de optagne; ingen loft på Hallen.',
  row('ta', 'Efter', 'Sektioner (100 t)', [item(A('ch-04-trophy-room'), 'ch-04 · Trophy Room', 'Hylder med spotlys; næste mål som silhuet', 280), item(A('ch-05-hall-of-legends'), 'ch-05 · Hall of Legends', 'Legends XI-væg, Icons i guld, "2 await induction"', 280), item(A('ch-06-induct-legend'), 'ch-06 · Optagelse', 'Plakette + 6 faste indskrifter; "Not now" uden straf', 280), item(A('ch-07-club-records'), 'ch-07 · Club Records', 'Store tal, "record watch", aktive rekordholdere', 280), item(A('ch-08-season-archive'), 'ch-08 · Season Archive', 'Kapitler, divisionsbadges (S1-tiers), foldede årtier', 280), item(A('ch-09-former-players'), 'ch-09 · Former Players', 'Søg + filtre; "Induct ›" direkte i rækken', 280)].join('')) +
  `<div class="grid3"><div class="box"><b>Mærker (plan/09 §2.2)</b><br>Club servant = neutral · Club legend = guldkant · One-club legend = klubfarve + guld · Icon = guld-gradient (S1 --c-elite, kun legender). Ingen regnbue-rarity.</div><div class="box"><b>Spilleren optager selv</b><br>Kvalifikation er automatisk og udløber aldrig; optagelse er et roligt valg fra farvelkortet, Former Players eller Hall-banneret. Ingen pop-up-pres, ingen fritekst (ingen moderation).</div><div class="box"><b>Tomme tilstande</b><br>Records: "—" + "Set the first record". Legends: "kommende legender" (3 mest lovende). Archive: "Season 1 starts when your senior team is ready". Former: "Every player who leaves will be remembered here".</div></div>`, 1880);

// 4c · farewell
const s4c = sheet('04c-farewell-season-afskedskort', 'Farewell Season og afskedskort (PROTOTYPE)',
  'En positiv, følelsesladet milepæl – ikke en straf. Forløb (plan/09 §3.2): annoncering ved sæsonslut → "Final season"-chip på spillerkortet (S3) → "Last match"-banner → afskedskort i sæsonoverblikket → valgfri optagelse. Ingen styrketal og ingen "replacement needed" på kortet; ingen reklame i forløbet.',
  row('ta', 'S3 → S4', 'Farewell Season på spillerkortet (S3) fører til afskedskortet (S4)', [item('../../S3-trup-spillere/screens/b03-card-veteran-farewell.png', 'S3 b03 · Final season (S3s design)', 'Brugt som forgænger; S4 genbruger rejse-linje C-Y-T-A-S og rosetter'), `<div class="arrow">→</div>`, item(A('ch-10-farewell-card'), 'ch-10 · Afskedskort (sæsonoverblik)', 'Tak-tone, rejse, livstidstal, hædre, sidste kamp, mærke + "Induct"'), `<div class="arrow">→</div>`, item(A('ch-06-induct-legend'), 'ch-06 · Optagelse (valgfri)', 'Plakette i Hall of Legends'), `<div class="box" style="width:380px;align-self:stretch"><b>Koordinering med S3</b><br>S3s b03 viser 950 seniorkampe på 18 sæsoner – det kan motoren ikke give (12 ligakampe/sæson ⇒ maks. 216). S4 bruger 204 kampe / 22 seniorsæsoner, men følger S3 i niveau (160) og "31 sæsoner i klubben". Bør rettes i S3 eller forklares (pokalkampe tæller ikke i RC).<br><br><b>Kort kan deles</b> (beslutning 5: deling uden belønning). Kortet er designet som et billede, der også giver mening uden for spillet.</div>`].join('')), 1720);

// 6 · Shop
const s6 = sheet('06-butik-foer-efter', 'Butik · præsentation af eksisterende køb (PROTOTYPE)',
  '<b>Kun præsentation.</b> Samme 5 pakker + Remove ads, samme navne, samme mekanik (præcis belønning låses ved "Review"). <b>Priser er baseline-pladsholdere ($0.99–$19.99, Remove ads $3.99), ikke App Store-tiers</b>, og mærket "placeholder". Pakkernes værdi = rewardMinutes [12, 30, 70, 150, 340] × aktuel netto ($91,83/min). Empire vises med 340 min (400 er godkendt til planen, ikke implementeret). Ingen "best value"-skilte, nedtællinger, knaphed eller forudvalgte køb.',
  row('tr', 'Før · REKONSTRUERET', 'sh-02/03/05 er rekonstruerede iOS-sandbox-skærme (mocks; layout og tekst er appens)', [item(B('sh-02-shop-ios-sandbox'), 'sh-02 · Butik (RECON)', '"Income-based cash · exact reward shown before purchase" ×5 – man kan ikke se, hvad man får'), item(B('sh-03-shop-ios-confirm-cash'), 'sh-03 · Bekræft (RECON)', 'Viser $2,750 club cash, men ikke hvad det svarer til'), item(B('sh-05-shop-ios-ad-free'), 'sh-05 · Ad-free ejet (RECON)', 'Ejet-tilstand er kun en tekstlinje')].join('')) +
  row('ta', 'Efter', 'Hvad får jeg, hvad koster det, hvad følger ikke med', [item(A('sh-a1-shop-after'), 'sh-a1 · Butik', 'Beløb i dag + "min of income" pr. pakke; pris på knappen (≥ 44 pt)'), item(A('sh-a2-confirm-after'), 'sh-a2 · Review-ark', '"You get exactly $2,755", ærlige forbehold, "Not now" lige så stor'), item(A('sh-a3-ad-free-owned-after'), 'sh-a3 · Ad-free ejet', 'Tydelig ejet-tilstand + hvad det betyder'), item(A('sh-a1-shop-after-full'), 'sh-a1 · hele siden', 'Remove ads med ✓/✗-liste og Restore', 300)].join('')), 1720);

writeOut('sheets.html', page([s1, s2, s3, s4a, s4b, s4c, s6].join('\n'), css));
