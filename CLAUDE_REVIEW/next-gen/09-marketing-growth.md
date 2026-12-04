# 09 – Marketing og vækst (organisk, 0 kr. i betalt annoncering)

**Rolle:** Marketing & Growth Specialist · **Dato:** 2026-12-04 · **Gren:** `claude/next-gen-design` (kun analyse).
**Bygger på:** `CLAUDE_REVIEW/09-app-store.md` (parathed og afvisningsrisici), `05-player-retention.md`, `10-innovation.md` (historikbog, rekorder, Hall of Fame), `11-roadmap-draft.md`, `league-system/14-milepaele-oekonomi.md` og visuel retning V2 (`origin/claude/visual-grounds`).

**Mærkning:** **Gennemført (kodeanalyse)** = tjekket i koden på denne gren. **Verificeret (Apple-dok.)** = hentet fra Apples officielle sider 2026-12-04. **Antagelse** = erfaring eller platformpraksis, ikke verificeret. **Anbefaling** = mit forslag.

---

## 1. Status og fund

**Gennemført (kodeanalyse)** af `artifacts/club-empire` (app.json version 1.2.0, build 7):

1. **Der findes ingen delefunktion.** Der er ingen `Share`-kald, intet billede-eksport og ingen `react-native-view-shot`. Spillerne har ingen måde at vise deres klub frem på uden at tage et screenshot.
2. **Der findes ingen rating-prompt.** Der er hverken `expo-store-review` eller StoreKit-review-kald. Appen får dermed kun de anmeldelser, som spillere selv opsøger. Det er typisk de utilfredse (**antagelse**).
3. **Der findes ingen analytics-SDK.** Grep efter firebase, amplitude, mixpanel, posthog og sentry gav 0 hits. `NSPrivacyTracking: false`, og annoncerne er non-personalised (jf. 09-app-store F-06). Det er en styrke for privacy-labelen og et svagt punkt for måling.
4. **UI'et er kun på engelsk** (hardcodede strenge i `app/` og `components/`, ingen i18n). Ejeren og studiet er danske (`dk.asstudio`).
5. **Indholdet er "delbart"** og bygger på rigtige data:
   - organisk voksende klubområde (V2: "alt købt er synligt", faste ankre);
   - klubfarver og våbenskjold (`ClubBrand.tsx`);
   - permanente holdnavne og spilleridentiteter;
   - 20 divisioner (`config.ts: divisions: 20`);
   - ungdomsligaer med Ladder Playoff;
   - engangsmilepæle (første kamp, første sejr, første titel: `ls.kickoff`, `ls.youth-win`, `ls.first-trophy`);
   - sæsonhistorik.

   Der er dog intet "øjeblik", som appen selv fremhæver som delbart.
6. **Der er en metadata-flaskehals.** Ifølge 09-app-store §3 #21 og #26 er screenshots, beskrivelse og nøgleord ikke i repoet og ikke verificeret. ASO starter derfor fra nul.

**Konsekvens:** Al organisk vækst afhænger i dag af App Store-søgning og mund til mund. Ingen af dem er understøttet i produktet.

### Verificerede platformregler (Apple), som planen bygger på

| Regel | Kilde | Status |
|---|---|---|
| Navn og undertitel: hver maks. 30 tegn | App Store Connect Help → App information | **Verificeret** |
| Nøgleord: maks. 100 bytes. Gentag ikke app- eller firmanavn. Ingen andre apps' navne | ASC Help → Platform version information | **Verificeret** |
| Promotional text: 170 tegn, kan ændres uden ny version. Beskrivelse: 4.000 tegn | samme | **Verificeret** |
| App previews: 15–30 sek., op til 3 pr. sprog og enhedsstørrelse, 886×1920 portræt, maks. 30 fps, poster frame som standard ved 5 sek. | ASC Help → App preview specifications | **Verificeret** |
| Ingen varemærker, populære app-navne eller priser i metadata (2.3.7) | App Review Guidelines | **Verificeret** |
| In-App Events: navn 30, kort beskrivelse 50 og lang beskrivelse 120 tegn. Maks. 10 publicerede og 15 godkendte ad gangen. Maks. 31 dage. Synlig op til 14 dage før. Deep link påkrævet. Ingen priser. Gentagne daglige opgaver er "ikke gode kandidater" | developer.apple.com/app-store/in-app-events | **Verificeret** |
| Product Page Optimization: op til 3 varianter af ikon, screenshots og preview. Maks. 90 dage. Én test ad gangen | …/product-page-optimization | **Verificeret** |
| Custom Product Pages: op til 70. Kan variere screenshots, preview og promo-tekst, og kan have egne nøgleord. Deep link kræver iOS 18 | …/custom-product-pages | **Verificeret** |
| Campaign links `?pt=…&ct=…` (ct maks. 30 tegn) i App Analytics. Tal vises først fra 5 enheder | ASC Help → Manage campaigns | **Verificeret** |
| 5.6.1: "Use the provided API to prompt users to review your app … we will disallow custom review prompts" | Guidelines 5.6.1 | **Verificeret** |
| 3.2.2(x): man må ikke *tvinge* rating, review eller downloads for adgang. Man må belønne handlinger *i* appen (fx at se en annonce) | Guidelines 3.2.2(x) | **Verificeret** |
| 5.6.3: manipulation af "charts, search, reviews, or referrals" er ikke tilladt. Business-intro: "paid, incentivized … feedback" kan give udsmidning | Guidelines 5.6.3 | **Verificeret** |
| 4.5.4: push til markedsføring kræver eksplicit opt-in i UI og en mulighed for opt-out | Guidelines 4.5.4 | **Verificeret** |
| Tracking = sammenkædning med andre virksomheders data til annoncering eller måling. Data, der kun kobles på enheden, er ikke tracking. Fingerprinting er forbudt | developer.apple.com/app-store/user-privacy-and-data-use | **Verificeret** |
| Review-prompten vises maks. 3 gange pr. 365 dage, og systemet bestemmer, om den vises | Apple HIG/StoreKit. Fuld tekst kunne ikke hentes (siden er JS-renderet) | **Velkendt, ikke hentet i fuld tekst** |

---

## 2. Forslag

### F1. ASO-pakke v1 (metadata, nøgleord og lokalisering af butikssiden)
**Anbefaling.** Det giver mest effekt pr. time og kræver ingen kode.

- **Navn (≤30, tjekket med script):** `Football Club Inc: Idle Tycoon` (30 tegn). "Idle" og "Tycoon" bliver dermed søgbare uden at bruge nøgleordsfeltet.
- **Undertitel EN (≤30):** `Grow a club from grassroots up` (30) eller `From grassroots to Division 1` (29).
- **Undertitel DA (≤30):** `Byg din fodboldklub fra bunden` (30) eller `Fra græsrod til Division 1` (26).
- **Nøgleord EN (97 bytes):** `soccer,manager,stadium,academy,youth,league,builder,sim,incremental,offline,sports,coach,team`. Ord fra navnet gentages ikke. "soccer" dækker US.
- **Nøgleord DA (93 bytes):** `fodbold,manager,stadion,ungdom,akademi,liga,simulator,offline,sport,træner,talent,hold`. Bemærk, at æ, ø og å fylder 2 bytes.
- **"cup"/"pokal" tilføjes først, når en pokalturnering findes.** 2.3.7 kræver, at nøgleord "accurately describe your app".
- **Undgå varemærker** (FIFA, Football Manager, Top Eleven, klubnavne). De er forbudt ifølge 2.3.7, og 09-app-store #26 nævner også varemærkerisiko.
- **Promotional text (170):** roteres pr. sæsonbegivenhed uden ny build. Brug fx "Ny: Ungdomsligaer med Ladder Playoff – kan dit akademi tage pladsen på stigen?"
- **Lokalisering af butikssiden:** EN (primær) + DA nu. DE, NL og SV vurderes efter 60 dages data. **Antagelse:** Danmark er lille, men konkurrencen på danske nøgleord er lav, så rangering er realistisk. Ejerens netværk giver første anmeldelser.

Spillerværdi 2 · Udvikling **S** (kun ASC) · Risiko **lav** · Indtjening **3** · Principtjek: ✅. Beskrivelsen skal sige "betaling giver et forspring" og ikke love sejr.

### F2. Screenshots og preview-storyboard ("fra græsplæne til stadion")
**Anbefaling.** Screenshots skal vise *forvandling*, ikke menuer. Det er spillets unikke salgsargument ("alt købt er synligt", V2).

**6 screenshots (6.9", portræt):** én kort tekstlinje øverst og ægte spilbillede nedenunder. Apple-praksis kræver, at billederne viser appen i brug (**antagelse** ud fra 2.3.3, ikke hentet her).

1. "Start på en græsplæne": dag 1-anlæg med én bane og få spillere.
2. "Byg et anlæg, der vokser": V2 midtspil med kontorpark og flere baner.
3. "Dit stadion. Dine farver.": stadion med klubvåben og fuld tribune på kampdag (`Full time · 12,345 attended`).
4. "Udvikl talenter i akademiet": squad-liste med navne og nationalitet.
5. "Kæmp dig op gennem 20 divisioner": ligatabel med oprykningszone.
6. "Spil i dit tempo": idle- og offline-indtjening, ærligt formuleret (sæsoner kører kun med appen åben, jf. 05-retention).

**Preview (25 sek., 886×1920, uden voice-over, med tekstskilte):**

| Sek. | Billede | Skilt |
|---|---|---|
| 0–3 | Hurtig timelapse: græsplæne → stadion (poster frame ved 5 s skal være *slutbilledet*) | "Fra græsrod…" |
| 3–8 | Tryk på grund → køb bane → ny bane popper op | "Byg" |
| 8–13 | Kampdag: tilskuerstrøm, kampresultat | "Spil" |
| 13–18 | Ungdomshold vinder titel (milepæl `ls.first-trophy`) | "Vind" |
| 18–23 | Ligatabel, oprykningspil | "Ryk op" |
| 23–25 | Logo + undertitel | — |

Brug Product Page Optimization til at teste screenshot 1 ("græsplæne" mod "fuldt stadion") i 60–90 dage.

Spillerværdi 1 · Udvikling **S–M**. Kræver en optagebar build og et dev-save pr. fase. Et "fotomodus"-flag, der skjuler HUD, er nice-to-have. Risiko **lav** · Indtjening **3** · Principtjek ✅.

### F3. "Sæsonkort" og "Klubtidslinje" (delbare øjeblikke i produktet)
**Anbefaling (kræver kode, så ikke på denne gren).** Det er den vigtigste produktændring for organisk vækst.

- **Sæsonkort** (portræt 1080×1920, så det passer til Stories, TikTok og Shorts):
  - klubvåben og farver, klubnavn, sæson og division, placering og point;
  - tilskuerrekord;
  - "Årets spiller" (fiktivt navn);
  - en lille isometrisk miniature af anlægget.

  Kortet tilbydes ved sæsonafslutning og ved oprykning. Knappen hedder "Del" og er aldrig automatisk.
- **Klubtidslinje:** 4–6 snapshots af anlægget gennem klubbens historie (sæson 1, første stadion, første oprykning, nu). Den kan deles som billedcollage og senere som kort video. Den bygger på historikbogen fra 10-innovation. Snapshots gemmes som *tilstandsdata* (fx `layoutV2`-input pr. milepæl), ikke som billeder. V2's layout er en ren funktion af tilstanden, så anlægget kan gentegnes (**gennemført kodeanalyse** af V2-designdok. §0).
- **Teknik (antagelse):**
  - React Natives indbyggede `Share` kan dele tekst og URL uden ny afhængighed;
  - billede kræver fx `react-native-view-shot` (ny native afhængighed, ny build) eller server-render (afvises: ingen nye tjenester);
  - del-linket bør være et campaign link (`ct=share_season`), så effekten kan måles uden tracking.
- **Privacy:** Kortet indeholder kun fiktive data. Der skal ingen kontakter og ingen fotobibliotek-adgang til (den indbyggede iOS-delingsmenu håndterer "Gem billede"). Det undgår at genåbne 09-app-store F-02.

Spillerværdi **4** (stolthed, personlig tilknytning) · Udvikling **M** · Risiko **lav** · Indtjening **2** (indirekte via installs) · Principtjek ✅. Simpelt foran, fordi data allerede findes bagved.

### F4. Rating-prompt-politik
**Anbefaling.** Brug kun den officielle API (`expo-store-review` → StoreKit `requestReview`). Ingen egen "Kan du lide spillet?"-dialog, fordi 5.6.1 forbyder "custom review prompts", og filtrering af glade og utilfredse spillere er manipulation (5.6.3).

**Regler (anbefaling):**
1. Spørg tidligst efter **3 sessioner fordelt på mindst 2 dage**, og tidligst 20 min. efter første kamp.
2. Spørg kun lige *efter* et positivt øjeblik, når spilleren er klar til at lukke en dialog:
   - første rigtige sejr (`ls.youth-win`);
   - første titel (`ls.first-trophy`);
   - oprykning af seniorholdet;
   - stadion bygget.
3. Spørg **aldrig**:
   - efter nedrykning, gældsfælde eller negativ kasse (jf. 03 F3);
   - efter en reklame;
   - i købsflowet;
   - ved appstart;
   - i de første 2 sessioner.
4. Spørg højst én gang pr. 120 dage pr. installation (lokalt i AsyncStorage). Systemet begrænser i forvejen til 3 gange pr. 365 dage, og et kald garanterer ikke, at prompten vises.
5. Ingen belønning for rating. Det er et "incentivized feedback"-brud, som giver risiko for udsmidning af Developer Program.
6. Spørg ikke i versioner med kendte fejl. Gør triggeren fjernstyrbar via et feature-flag i eksisterende serverconfig, hvis det findes, og ellers hardcodet "fra".

Spillerværdi 1 · Udvikling **S** (ny afhængighed + ny build) · Risiko **lav** · Indtjening **3** (rating er den største ASO-faktor ud over relevans; **antagelse**) · Principtjek ✅.

### F5. In-App Events-kalender (gratis eksponering i App Store)
**Anbefaling.** In-App Events vises på produktsiden, i søgning og i redaktionelle flader (**verificeret**). Men Apple fraråder "repetitive daily tasks". Events skal altså være *rigtigt* indhold, og de kræver en deep link (appen har `scheme: "club-empire"`; universal links anbefales).

| Event (≤30 tegn) | Badge | Forudsætning |
|---|---|---|
| "Youth Leagues Kick Off" | Major Update | RC 1.2.0 (findes) |
| "The Ladder Playoff Season" | New Season | findes (Ladder Playoff) |
| "Winter Cup" (dec–jan) | Challenge | kræver pokalturnering (10-innovation) |
| "Build Your Dream Stadium Week" | Challenge | kun hvis der er et reelt mål i spillet, fx en stadionmilepæl |
| "Club History Book" | Major Update | kræver historikbog |
| "Transfer Window Opens" | New Season | kræver transfermarked |

Kadence: 1 event pr. 4–6 uger og aldrig uden ny indholdsværdi. Billeder skal være 16:9 og 9:16 uden tekst og logo. Det skal angives, om IAP er påkrævet (svar: nej).

Spillerværdi 2 · Udvikling **S** pr. event, når indholdet findes · Risiko **lav** (mid, hvis events ikke har reelt indhold → afvisning af eventet) · Indtjening **3** · Principtjek ✅.

### F6. Indholdsstrategi for TikTok, Instagram Reels og YouTube Shorts
**Anbefaling.**

**Format:**
- 9:16, 10–30 sek., krog i første sekund;
- ægte gameplay, ingen falske "fake ads";
- tekst på skærmen fordi de fleste ser uden lyd (**antagelse**);
- licensfri eller platformens egen musik.

**Kadence:**
- 3 korte videoer om ugen, med de samme klip krydspostet til alle tre platforme;
- 1 Reels/Story med sæsonkort fra en rigtig spiller (med tilladelse);
- 1 længere YouTube-video (5–8 min.) pr. måned, fx "100 sæsoner på 8 minutter" eller devlog.

**Budget:** 2–3 timer om ugen. Optagelse via iOS-skærmoptagelse og et dev-save pr. fase.

**Bio-links:** campaign links `ct=tiktok_bio`, `ct=ig_bio` og `ct=yt_bio`. Til en video med et bestemt tema bruges en Custom Product Page (fx "stadion-siden" med stadion-screenshots).

**10 konkrete videokoncepter**

1. **"Fra græsplæne til stadion på 30 sekunder"**: timelapse af det samme anlæg gennem 6 faser (V2-ankre). Flagskibet, kan genbruges månedligt med nye klubber.
2. **"Kampdag set fra luften"**: tilskuerstrøm, fuld tribune, slutfløjt med tilskuertal. Rolig ASMR-stil uden snak.
3. **"Kan et rent akademi rykke op?"**: serie i 3 dele med kun ungdomsspillere. Bygger på strategibots fra simuleringerne (youth-strategi).
4. **"Ladder Playoff: alt eller intet"**: Development-gruppevinderen udfordrer et stigehold. Vis cliffhanger og resultat i næste video.
5. **"Min første titel"**: milepælen `ls.first-trophy` med reaktion (voice-over af udvikleren eller en spiller).
6. **"Hvad sker der med pensionerede spillere?"**: en spiller følges fra akademi til pension. Hall of Fame, når den findes.
7. **"Dag 1 mod dag 30"**: split-screen af det samme save. Viser progression ærligt.
8. **"Udviklerens dagbog: derfor er der ingen pay-to-win"**: 30 sek. om princippet "forspring, ikke garanti". Det bygger tillid hos en målgruppe, der er træt af P2W (**antagelse**).
9. **"Gæt divisionen"**: vis et anlæg, og seerne gætter divisionen i kommentarerne. Svaret kommer i en pinned kommentar. Driver kommentarer og dermed algoritme (**antagelse**).
10. **"Seernes klubber"**: indsendte sæsonkort (F3) bedømmes, "ugens klub". Det er brugerskabt indhold og kræver F3 og samtykke.

**Danske nicher:** dansk tekst på 1 ud af 3 videoer i de første 8 uger (lav konkurrence). Derefter primært engelsk.

Spillerværdi 1 · Udvikling **S** (proces, ingen kode) · Risiko **lav–mid** (tidsforbrug, uforudsigelig algoritme) · Indtjening **3** · Principtjek ✅.

### F7. Community: én hjemmebase, ikke fem
**Anbefaling.**

- **Reddit:** deltag i relevante subreddits (fx incremental- og tycoon-spil) med devlogs og spørgsmål, ikke reklame. Ret dig efter hver subreddits regler for selvpromovering (**antagelse**: mange har et "kun X % egen promo"-princip og faste "self-promo"-dage). En egen subreddit først, når der er ca. 1.000 aktive spillere (**antagelse**).
- **Discord:** én server med kanalerne `#announcements`, `#share-your-club`, `#bugs`, `#ideas` og `#testflight`. Den er samtidig TestFlight-rekrutteringskanal. Discord kræver 13+ (**antagelse** ud fra Discords vilkår, ikke hentet). Link til den fra More-fanen sammen med privatlivslinket fra 09-app-store F-03.
- **Feedback-loop:** "ideas" → offentlig roadmap-post hvert kvartal. Det kobler retention (05) med marketing.
- **Ikke:** Facebook-gruppe, X/Twitter eller egen forum. De tager for meget tid til et lille team.

Spillerværdi 3 · Udvikling **S** · Risiko **mid** (moderation og tidsforbrug, toksicitet) · Indtjening **2** · Principtjek ✅.

### F8. Henvisning uden ulovlige incitamenter, og måling uden tracking
**Anbefaling.**

**Henvisning:**
- Spillet er singleplayer og har ingen konti, så klassiske "inviter en ven og få X"-koder er tekniske og regelmæssige minefelter. 5.6.3 nævner "referrals" som noget, der ikke må manipuleres. Belønning for installs kan ikke verificeres uden tracking og tilbyder et udnyttelsesloop (falske installs → cash).
- **Anbefales i stedet:** delbare *artefakter* (F3) med et campaign link og en *kosmetisk* gave til *afsenderen*, som ikke afhænger af, om nogen installerer. Fx en "Sæsonkort-ramme" i klubfarver, der låses op første gang man deler.
- **Forbehold:** Belønning for selve dele-handlingen er en gråzone. 3.2.2(x) tillader incitamenter til handlinger *i appen*, men delingen sker ud af appen. Anbefal derfor ingen cash eller økonomisk værdi, kun kosmetisk, og få ejerens accept. Det sikreste er slet ingen belønning.

**Måling uden ATT:**
- App Store Connect **App Analytics**: impressions, product page views, konvertering, kilder og Custom Product Page-sammenligning.
- **Campaign links** pr. kanal og video (`ct=tt_timelapse01`).
- **In-App Event-analytics.**
- Product Page Optimization-tests.

Alt sammen er aggregeret hos Apple og kræver ingen SDK (**verificeret**). Retention kan ses i App Analytics for spillere, der deler data med udviklere (**antagelse** om opt-in-andel).

**Valgfrit senere:** egne, aggregerede, anonyme hændelser til egen server (fx "sæson 1 fuldført"). De må ikke kobles til tredjepartsdata, og der må ikke bruges IDFA eller fingerprinting. Ifølge Apples definition er det ikke tracking, men det skal stå i App Privacy-labelen og i politikken.

**Anbefaling:** ingen tredjeparts-analytics-SDK. Det bevarer `NSPrivacyTracking: false` og et rent privacy-label, som kan bruges som salgsargument ("ingen tracking").

Spillerværdi 2 · Udvikling **S** (links) / **M** (egne hændelser) · Risiko **lav** · Indtjening **2** · Principtjek ✅.

### Prioritering

| # | Forslag | Spillerværdi | Udv. | Risiko | Indtjening | Hvornår |
|---|---|:---:|:---:|:---:|:---:|---|
| F1 | ASO-pakke + DA-lokalisering | 2 | S | lav | 3 | før offentlig lancering |
| F2 | Screenshots + preview | 1 | S–M | lav | 3 | før lancering |
| F4 | Rating-politik | 1 | S | lav | 3 | 1.2.x/1.3 |
| F8 | Campaign links / måling | 2 | S | lav | 2 | dag 1 |
| F3 | Sæsonkort + klubtidslinje | 4 | M | lav | 2 | 1.3 |
| F5 | In-App Events | 2 | S/event | lav | 3 | fra lancering, 1 pr. 4–6 uger |
| F6 | Kortvideo-strategi | 1 | S (tid) | lav–mid | 3 | 4 uger før lancering |
| F7 | Discord + Reddit | 3 | S | mid | 2 | ved lancering |

### Lokaliseringsprioritet
**Anbefaling.**

| Hvad | Hvornår | Hvorfor |
|---|---|---|
| Butiksside (metadata) EN + DA | nu | Billigt, og DA-søgninger har lav konkurrence |
| Spil-UI på engelsk | uændret | Global rækkevidde |
| Spil-UI på dansk | efter i18n-fundament (M) | Kræver udtrækning af alle hardcodede strenge, så det er ikke en lille opgave |
| DE/NL/ES (fodboldmarkeder) | når data viser trafik | Først metadata, så UI |

Fodboldsprog er en fælde: "soccer" (US) mod "football" (UK/EU). Brug "soccer" i EN-US-nøgleord, og behold "football" i navnet.

---

## 3. Udfordringer til andre roller og til roadmappen

1. **Til innovation og game design (cup, transfermarked, internationale turneringer):** Uden et *synligt, delbart* resultat bliver de ikke til marketing. Hver ny feature bør levere ét "øjeblik" (en skærm, der fortjener et screenshot) og én In-App Event-kandidat. Ellers bliver de kun til tal i en liste, og indholdskalenderen (F5 og F6) løber tør.
2. **Til monetization:** Belønnede reklamer og interstitials ved kampdag og oprykning ødelægger netop de øjeblikke, der skal bruges til rating-prompt og deling. Der bør være en "fredet zone" omkring milepæle: ingen interstitial 60 sek. før og efter. Ellers rammes ratingen (**antagelse**).
3. **Til retention og push-forslag:** Push må ikke bruges som marketing uden eksplicit opt-in og en mulighed for opt-out (4.5.4). "Din kamp venter"-push er funktionel. "Nyt event!"-push er markedsføring og kræver særskilt samtykke i UI.
4. **Til roadmappen (11/12):** Den nævner ikke deling, rating eller lokalisering. Sæsonkortet (F3) koster M og bør ligge i 1.3 sammen med historikbogen, som allerede leverer dataene. Ellers bygges historikbogen uden eksportformat, og arbejdet skal laves om.
5. **Til visuel retning (V2):** Mange "liv"-detaljer og tætte anlæg ser godt ud på iPad, men på en 9:16-telefonvideo er de ulæselige. En "fotomodus" eller kamerapreset til timelapse (fast vinkel, skjult HUD) er nødvendig for F2 og F6. Ellers skal hvert klip redigeres manuelt.
6. **Til App Store-parathed (09):** Marketing før lancering er spild, hvis F-01 (IAP under review) og F-04 (testtekster) ikke er løst. En afvist eller "beta-lignende" første version rammer de første anmeldelser, som er sværest at rette op på.
7. **Gældsfælden (03 F3)** er også et marketingproblem. Spillere, der sidder fast, skriver 1-stjernes anmeldelser om "pay-to-escape". Rettelsen bør være lanceret, før der investeres i organisk trafik.

---

## 4. Antagelser og ikke-verificeret

- Ingen metadata i App Store Connect er set (kræver adgang, som ikke gives).
- Rating-prompten med maks. 3 gange pr. 365 dage er velkendt Apple-adfærd, men Apples side kunne ikke hentes i fuld tekst her.
- Platformpraksis for TikTok, Instagram, YouTube, Reddit og Discord (længde, lyd, regler for selvpromovering, aldersgrænser) er erfaringsbaseret. Der er ikke hentet officielle sider.
- Alle effektskøn (rating som ASO-faktor, konverteringsløft, lav konkurrence på DA-nøgleord) er **antagelser**, indtil App Analytics leverer data.
- Teknikken for billede-deling (`react-native-view-shot`) er ikke testet. Det er en ny native afhængighed og kræver en ny build.

**Kilder (hentet 2026-12-04):**
- developer.apple.com/app-store/review/guidelines (2.3.7, 2.3.10, 3.2.2(x), 4.5.4, 5.6.1, 5.6.3)
- …/app-store/in-app-events
- …/app-store/product-page-optimization
- …/app-store/custom-product-pages
- …/app-store/user-privacy-and-data-use
- developer.apple.com/help/app-store-connect/ (app-information, platform-version-information, app-preview-specifications, view-app-analytics/manage-campaigns)
