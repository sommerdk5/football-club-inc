# 06 – Lovlige, gratis eller selvproducerede grafiske assets

Formål: Bevæge os fra "simple geometriske former i kode" til rig, sammenhængende kunst uden licensrisiko og uden betaling.

## 0. Verifikationsstatus (vigtigt)

- **Kildesiderne kunne ikke åbnes fra dette miljø.** kenney.nl, quaternius.com, kaylousberg.com, ambientcg.com, poly.pizza og docs.expo.dev er blokeret af sessionens netværksregler (DNS-fejl). GitHub-repoer uden for sessionen er også blokeret.
- Licensoplysningerne nedenfor kommer derfor fra **søgeresultater**, der citerer kildesiderne, og fra officielle dokumentationssider, som søgningen viste (fx docs.ambientcg.com/license og Blender-manualen). De er **ikke** førstehåndsverificeret.
- **Derfor er der ikke downloadet nogen samples** til branchen. Kravet var, at licensen klart tillader videredistribution, og det kan jeg ikke bekræfte på kildesiden herfra.
- **Før første brug** skal en person åbne kildesiden og pakkens LICENSE-fil og gemme begge (URL, dato, licenstekst) i `artifacts/club-empire/assets/<pakke>/LICENSE-SOURCE.txt` og i `ART_LICENSE.md`. Ønskes det, at agenten gør det, skal værterne tillades i miljøets netværksindstillinger.

## 1. Kilder (CC0/permissive)

| Kilde | Licens (iflg. søgning) | Kreditering | Kommerciel brug / i app | Indhold relevant for os | Bedste fit (A/B/C) | Licensrisiko |
|---|---|---|---|---|---|---|
| **Kenney** (kenney.nl) | CC0 1.0 for assets på asset-siderne. Logo/brand er forbeholdt | Ikke krævet ("Kenney" valgfrit) | Ja | *Isometric City/Buildings/Roads* (2D iso-sprites), *City Kit* 3D-serier, *Sports Pack* (top-down, inkl. fodbold), *Isometric Miniature*-serier. Ingen isometrisk stadionpakke fundet | A (iso-sprites som stilreference/byggesten), C (3D-kits → render) | **Lav**. Bemærk: "Kenney Isometric Assets" på itch.io er en separat betalt pakke med ukendt licens. Brug ikke |
| **Quaternius** | CC0 (iflg. pakkesider/itch.io). Én kilde nævner, at rå assets ikke må videresælges som assets | Ikke krævet | Ja | Low-poly bygninger, natur, figurer, køretøjer, animerede mennesker (glTF/FBX) | C, og B via Blender-render | **Lav–middel**. Tjek hver pakke. Undgå at gøre rå modeller tilgængelige som separate filer (render dem til sprites) |
| **KayKit (Kay Lousberg)** | CC0 1.0 for de gratis "Bits"-pakker (README/itch.io). Unity Asset Store-versionen er et separat betalt produkt | Ikke krævet | Ja | *City Builder Bits* (veje, bygninger, biler, træer), *Restaurant Bits*, karakterpakker | C, og B via render | **Lav** for gratis GitHub/itch-versioner. Tjek LICENSE.txt |
| **Poly Pizza** | Blandet pr. model: mest CC-BY, noget CC0 (arkiv af Google Poly m.fl.) | **Ja for CC-BY** (navn + link) | Ja med kreditering | Mange enkeltmodeller (stadion-props, biler, træer) | C/B | **Middel**. Licens skal registreres pr. model. Krediteringsliste i appen (More → Credits) kræves ved CC-BY |
| **OpenGameArt** | Pr. asset: CC0, CC-BY, OGA-BY, CC-BY-SA, GPL/LGPL | CC0: ikke krævet (link ønskes). Øvrige: ja | CC0/CC-BY/OGA-BY: ja. **CC-BY-SA/GPL: undgå** (share-alike) | Spredt kvalitet. Sports-/stadion-sprites findes | A/B (sjældent i én stil) | **Middel–høj**. Kun CC0 eller CC-BY/OGA-BY med fuld registrering. Tjek, at uploaderen er ophavspersonen |
| **ambientCG** | CC0 1.0 for alle assets (docs.ambientcg.com/license). Gælder også previews | Ikke krævet | Ja, også rå filer i et spil | PBR-teksturer: græs, asfalt, beton, mursten, tagpap, HDRI-himle | B/C (materialer i Blender-render). A: kun som farvereference | **Lav** |
| **Poly Haven** (tilsvarende) | CC0 (polyhaven.com/license) | Ikke krævet | Ja | HDRI-lys, teksturer, få modeller | B/C (lys til render) | **Lav** |
| **Blender** (værktøj) | GPL gælder kun programmet, ikke det, man laver med det (Blender-manualen) | – | Ja | Pipeline til forrendering | Alle | **Lav**. Brug ikke Blenders logo/splash/ikoner |

**Regler for alle kilder:** Ingen assets fra kommercielle spil, ripper-sites, "free download"-sider uden klar licens, Sketchfab-modeller med NC/ND, eller modeller af rigtige stadioner/varemærker (klublogoer, sponsorlogoer, ligaer). Ingen rigtige klubnavne. Alle klubtegn tegnes i kode som i dag.

## 2. Selvproduktion

### 2.1 Blender-forrender-pipeline (anbefalet hovedvej for B og C, og mulig for A)
1. **Kit:** CC0-modeller (Kenney/KayKit/Quaternius) + egne blokmodeller. Ét fælles materialebibliotek (ambientCG/Poly Haven-teksturer eller rene farver for A).
2. **Fast scene-skabelon:** Orthografisk kamera, der matcher spillets 2:1-projektion (`project(x,y) = ((x−y)·17, (x+y)·8.5)`; kamera-rotation 45° om Z, ca. 60° fra lodret). Én fast sol + HDRI, så alt får samme lys og skyggeretning.
3. **Klubfarve-lag:** Render en separat maske (Cryptomatte eller "AOV") for de flader, der skal tintes med `primary`/`secondary`. Appen tinter ved runtime. Crest og navn tegnes i kode.
4. **Batch-render via Python-script:** hver bygning × 4 trin × (evt.) identitetsvariant → PNG med alpha → atlas-pakning (fx free-tex-packer-cli eller eget script) → WebP/PNG + manifest (udvider `sprite-manifest.json`-formatet: footprint, baseY).
5. **Figurer:** Lav-poly menneske (CC0 eller egen) med gang-/løbecyklus renderet i 4–8 retninger × 4–8 frames, i neutral farve + maske til trøjefarve.
6. **Omkostning:** 0 kr. i software. Tid: 1–2 dage til skabelon + pipeline, derefter ca. 0,5–1 dag pr. bygning med 4 trin (kitbash + justering).

**Juridisk:** Output er vores eget værk (Blender-GPL omfatter ikke output). Ved CC0-input er afledte renders frie. Ved CC-BY-input kræves kreditering i appen.

### 2.2 AI-assisteret kunst
- **Status i dag:** Appen har allerede AI-genererede PNG-sprites (`ART_LICENSE.md`).
- **Ophavsret (USA):** US Copyright Office, Part 2-rapporten (29. jan. 2025): Rent AI-genereret output er ikke ophavsretligt beskyttet. AI som værktøj i en menneskeligt styret proces udelukker ikke beskyttelse, men beskyttelsen dækker kun den "perceptible human expression". Konsekvens: Rent AI-genererede sprites kan frit kopieres af konkurrenter, og vi kan ikke håndhæve rettigheder til dem. EU/DK-praksis kræver ligeledes menneskelig skabende indsats. (Ikke juridisk rådgivning.)
- **Risici:** (1) Værktøjets vilkår (ejerskab af output, kommerciel brug, især for gratis konti); (2) output, der ligner eksisterende spil eller varemærker (logoer, sponsorer, rigtige stadioner); (3) inkonsistent stil og perspektiv, som er svær at styre til et 2:1-iso-grid; (4) omdømme/anmeldelser, hvis "AI-art" opleves som billigt.
- **Anbefaling:** Brug AI til koncept, moodboards og teksturvariation, ikke som endelig asset uden menneskelig efterbehandling. Gem værktøj, version, dato og prompt pr. asset. Ingen prompts med navne på spil, studier eller kunstnere. Ingen betalte værktøjer eller konti uden ejerens godkendelse.

### 2.3 Kode-genereret (retning A)
Skia-paths med fælles lys-regel (top lys, venstre mellem, højre mørk), afledt fra klubfarve via HSL. 0 kr. og ingen licensrisiko, men den mest arbejdskrævende vej til "rig" detalje. Bedst til tintbare dele (tage, bander, flag, tribunesæder) og som fallback.

## 3. Fit pr. retning

| | A – flad vektor-iso | B – forrenderede diorama-sprites | C – low-poly 3D |
|---|---|---|---|
| Bedste kilde | Kode (Skia-paths) + Kenney iso-sprites som reference | Blender-render af KayKit/Kenney/Quaternius + ambientCG-materialer | KayKit/Quaternius/Kenney 3D, forrenderet (anbefalet) eller realtid |
| Kvalitetsloft med gratis assets | Middel. Detaljer koster kodetid | **Højt.** Bagt lys/skygge giver "kommercielt" udtryk billigt | Middel–højt. Kits er tydeligt genkendelige ("Kenney-look"), så de skal kitbashes/omfarves |
| Filstørrelse (anslået) | Meget lille (< 0,5 MB) | 3–8 MB (atlasser, WebP, @2x) | Forrenderet: som B. Realtid: 2–6 MB glTF + teksturer + three.js ca. 1 MB JS |
| Licensrisiko | Meget lav | Lav (CC0-input), middel ved CC-BY | Lav (CC0-kits) |
| Klubfarve | Trivielt | Via maske-lag | Via materiale (realtid) eller maske (forrenderet) |

## 4. Kilder (søgeresultater, ikke førstehånds)

- Kenney support/licens: https://kenney.nl/support (blokeret herfra) · GitHub-spejl: https://github.com/ETdoFresh/kenney.nl
- Kenney Sports Pack: https://kenney.nl/assets/sports-pack · Kenney isometric (betalt, ukendt licens): https://kenney.itch.io/kenney-isometric-assets
- KayKit City Builder Bits: https://kaylousberg.itch.io/city-builder-bits · https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0 · https://poly.pizza/bundle/City-Builder-Bits-1wLdnIddSx
- Quaternius LowPoly Bundle: https://quaternius.itch.io/quaternius-lowpoly-bundle · https://opengameart.org/content/fantasy-props-megakit
- ambientCG: https://docs.ambientcg.com/license
- Poly Haven: https://polyhaven.com/license
- Poly Pizza (sekundær): https://app.cinevva.com/guides/free-3d-model-sites
- OpenGameArt FAQ: https://opengameart.org/content/faq · OGA-BY: https://opengameart.org/content/oga-by-30-faq
- Blender og GPL: https://docs.blender.org/manual/en/latest/getting_started/about/license.html
- US Copyright Office, AI Part 2: https://copyright.gov/newsnet/2025/1060.html · https://copyright.gov/ai/
