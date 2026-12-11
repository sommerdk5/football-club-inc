# 50 – G7: afsluttende kontrol og H: indsendelse (11.12)

Status: **G7 AFVENTER EJERENS SKÆRMBILLEDER**. H kræver GO fra Claude **og** ejerens særskilte ja.
Ingen kode-, build- eller databaseændringer. Intet trykkes i ASC, ud over det der står her.

## Del 1 – Send mig disse skærmbilleder (G7)

| # | Hvor i ASC | Det kontrollerer jeg | Krav for GO |
|---|---|---|---|
| 1 | Business → **Agreements** | Paid Apps | **Active** |
| 2 | App → **App Information** | navn, undertitel, kategori, Age Rating | Football Club Inc. · 4+ · Made for Kids: No |
| 3 | **App Privacy** (oversigten, gerne 2–3 billeder) | 9 datatyper, Linked, Tracking og formål | præcis tabel v3 (fil 48 G4); "Data Used to Track You": **ingen**; status **Published** |
| 4 | **Pricing and Availability** | pris, lande | **Free**; **China mainland ikke valgt**; ingen pre-order |
| 5 | **In-App Purchases** (listen) | 6 produkter, status | alle 6 synlige og i udkastet; ingen "Missing Metadata" |
| 6 | Version **2.0.0** – øverst (screenshots) | 6,3"- og 6,9"-sættet | **8 billeder i hver**, rækkefølge 1–8 |
| 7 | Version 2.0.0 – tekster | Promotional Text, Description, Keywords, Support URL, Copyright | fil 43 §2–§4, `https://as-studio.dk/footballclubinc/`, `© 2026 AS Studio` |
| 8 | Version 2.0.0 – **Build** | valgt build | **2.0.0 (10)** |
| 9 | Version 2.0.0 – **App Review Information** | sign-in, kontakt, Notes | sign-in **fra**; kontakt i felterne; Notes = fil 43 §12 med den rettede supportsætning; ingen kontaktdata i Notes |
| 10 | Version 2.0.0 – **Version Release** | udgivelsesmåde | **Manually release this version**; phased release fra |
| 11 | App Review → **Drafts** (udkastet åbnet) | indhold | **7 elementer**: 2.0.0 + 6 IAP. **Ikke indsendt** |

Tip: billederne må gerne være beskåret. Det vigtige er, at feltværdierne kan læses.

## Del 2 – Mit svar
Jeg svarer med **GO** eller **NO-GO** pr. punkt. Ved NO-GO nævner jeg præcis, hvilket felt der skal rettes.

## Del 3 – H: indsendelse (først efter mit GO og jeres særskilte ja)
1. ☐ App Review → **Drafts** → åbn udkastet → kontrollér de **7 elementer** igen.
2. ☐ Tryk **Submit for Review**. Det er det eneste tryk, der sender noget til Apple.
3. ☐ Spørger ASC om **export compliance**: "None of the algorithms mentioned above" (buildet har `usesNonExemptEncryption: false`, så det sker normalt ikke).
4. ☐ Spørger ASC om **Content Rights** / **Advertising Identifier (IDFA)**: IDFA = **No** (appen bruger ikke IDFA, uden ATT). Content Rights: kun vores eget indhold / licenseret CC0.
5. ☐ Kontrollér status: version **"Waiting for Review"**, IAP'er **"Waiting for Review"**. Tag et skærmbillede og send det.
6. ☐ **Ændr intet** under review. Tryk **ikke** "Release", når Apple godkender. Udgivelsen kræver jeres særskilte godkendelse den 20.12.

**STOP**, hvis noget af følgende sker: ASC viser andre spørgsmål end ovenfor, udkastet ikke har 7 elementer, eller en IAP mangler. Send et skærmbillede.

## Efter indsendelsen (til orientering, intet gøres nu)
- **Afvisning:** læs beskeden i Resolution Center, og send den til mig. Svar ikke Apple, før vi har talt sammen.
- **Godkendt:** C3 (aktivering af live-køb) med den rettede vejledning, senest 19.12. Den kræver jeres særskilte godkendelse.
- **20.12:** manuel udgivelse, efter jeres særskilte godkendelse. Derefter AdMob D3.

## G7-resultat 11.12 aften – **GO til H** (med 2 minutters selvkontrol lige før tryk)
Grundlag: ejerens G7-rapport (8 punkter) og ChatGPTs visuelle gennemgang, holdt op mod fil 43, 48, 49 og BESLUTNINGSLOG.

| # | Punkt | Resultat |
|---|---|---|
| 1 | Screenshots: 8 nye i rækkefølge 1–8; gamle 6 fjernet; versionen lagt i kladden igen | ✔ Billederne er godkendte originaler fra build 10-koden (QA fil 49) |
| 2 | App Information: navn/undertitel, Games · Simulation/Strategy, 4+ | ✔ som beslutningen. Content Rights "No": accepteret (ingen tredjepartsindhold som video/musik/nyheder; grafikken er appens egen eller CC0-licenseret) |
| 3 | 6 IAP Ready for Review, i kladden | ✔ |
| 4 | App Privacy publiceret, 9 typer, ingen "Data Used to Track You", Linked og Not Linked vises | ✔ svarer til tabel v3 (1–6 linked, 7–9 not linked). Formålene pr. række er ikke set af Claude, men App Privacy kan rettes når som helst uden ny version → **ikke blocker** |
| 5 | Free, DK basis, 174 lande, China mainland fra, Apple Silicon Mac fra | ✔ |
| 6 | 2.0.0 (10), tekster, URL'er, copyright, sign-in fra, kontakt + Notes, Manual release | ✔. Description og Notes er ikke set i fuld længde → selvkontrol S1 |
| 7 | Agreements, bank, skat Active; **DSA In Review (27 EU-lande)** | ✔ for indsendelse. ⚠ DSA skal være godkendt før udgivelsen 20.12, ellers er appen ikke tilgængelig i EU, herunder Danmark → opfølgning |
| 8 | Kladde: 7 elementer, ikke indsendt | ✔ |

**Selvkontrol lige før "Submit for Review" (ikke blockers, 2 min):**
- S1 ☐ Åbn **Review Notes**. Teksten er fil 43 §12, og Contact Support-sætningen er den rettede ("If the device cannot open a mail app …"). Ingen telefon/e-mail i Notes. Åbn **Description**, og rul til bunden: teksten er fil 43 §3, uden afkortning.
- S2 ☐ Kladden viser stadig **7 elementer** og **2.0.0 (10)**.

Er S1 eller S2 ikke opfyldt: ret det (muligt så længe intet er indsendt) eller STOP og skriv til mig.

**Ingen reelle blockers.** H udføres efter del 3 ovenfor.

**Opfølgning efter indsendelse:**
- DSA-status: tjek dagligt. Skal være godkendt før 20.12.
- C3 senest 19.12, efter Apples godkendelse og ejerens særskilte ja.
- Release 20.12 kun efter ejerens særskilte ja.
