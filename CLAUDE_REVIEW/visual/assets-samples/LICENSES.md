# CC0-samples (Kenney) – licens verificeret 2026-12-03

**Kun samples til vurdering.** Intet af dette er lagt i appen, og intet er købt. Ingen konti er oprettet.

## 1. Hvordan licensen er verificeret (førstehånds)

| Kilde | Status fra dette miljø (2026-12-03) |
|---|---|
| `kenney.nl` / `www.kenney.nl` | DNS og proxy er tilladt, men **kenney.nl's egen server svarer `403 Forbidden`** på alle stier (også `/robots.txt` og forsiden) til sessionens klient. `www.kenney.nl` 301-omdirigerer til kenney.nl og får også 403. Jeg har **ikke** forsøgt at omgå det (fx med falsk user-agent). Kenney's support/licens-side er derfor **ikke** læst direkte |
| `opengameart.org` | **Tilgængelig.** Kenney (brugeren "Kenney") har selv uploadet pakkerne dér. Licensfeltet på hver pakkes side er læst, og den downloadede zip indeholder Kenney's egen `License.txt` (læst og kopieret med herunder) |
| `creativecommons.org` (CC0-teksten) | Blokeret af sessionens proxy (403 fra egress). Link nedenfor |
| quaternius.com, kaylousberg.com, poly.pizza, ambientcg.com | Blokeret (forbindelse afvist). Ikke forsøgt omgået. Ikke verificeret |

**Licens for alle pakker herunder:** *Creative Commons Zero (CC0 1.0 Universal)*, https://creativecommons.org/publicdomain/zero/1.0/
- Kommerciel brug: **ja**. `License.txt`: "You may use these graphics in personal and commercial projects" / "You can use this content for personal, educational, and commercial purposes".
- Videredistribution i en app-binær: **ja**. CC0 er en afkaldserklæring på alle rettigheder, så der er ingen krav om kildetekst eller share-alike.
- Kreditering: **ikke krævet** ("Credit (Kenney or www.kenney.nl) would be nice but is not mandatory"). Anbefaling: nævn "Kenney (kenney.nl), CC0" i More → Credits som god skik.
- Forbehold: Kenney's navn og logo er ikke en del af CC0-indholdet. Brug dem ikke som branding. Den betalte "Kenney Isometric Assets" på itch.io er et **andet** produkt og er ikke brugt.

## 2. Pakker, URL'er og filer

| Mappe | OpenGameArt-side (licensfelt: CC0, uploader: Kenney) | Zip (sha256, første 16 tegn) | Filer kopieret hertil |
|---|---|---|---|
| `kenney-isometric-city/` | https://opengameart.org/content/isometric-city | `isometricCity.zip` (`d8629a1afd6b6dc4`) | `License.txt`, `cityTiles_000.png`, `cityTiles_036.png`, `cityTiles_064.png` |
| `kenney-isometric-buildings/` | https://opengameart.org/content/isometric-buildings-1 | `Isometric Buildings.zip` (`0894214e3b604f3e`) | `License.txt`, `Sample.png`, `buildingTiles_000.png`, `buildingTiles_010.png` |
| `kenney-isometric-vehicles/` | https://opengameart.org/content/isometric-vehicles-1 | `isometricVehicles.zip` (`c272c3976687a7bd`) | `License.txt`, `sedan-blue-carBlue2_000.png` |
| `kenney-sports-pack/` | https://opengameart.org/content/sports-pack-350 | `kenney_sportsPack.zip` (`add348e98ab9e23d`) | `License.txt`, `Sample1.png`, `element (1).png` |
| `kenney-nature-kit/` | https://opengameart.org/content/nature-kit | `Nature Kit (2.1).zip` (`fa7974a0d342bfe6`) | `License.txt`, `tree_blocks_NE.png`, `tree_default_NE.png` |
| `kenney-city-kit-suburban/` | https://opengameart.org/content/city-kit-suburban | `kenney_city-kit-suburban_2.0.zip` (`5869c35cf30b1c87`) | `License.txt`, `building-type-a.glb`, `colormap.png` (kopieret fra `Models/GLB format/Textures/`), `Preview (Variation A).png` |
| `kenney-car-kit/` | https://opengameart.org/content/car-kit | `kenney_car-kit_3.1.zip` (`bea03c38f340af6d`) | `License.txt`, `sedan.glb`, `colormap.png` |
| `kenney-mini-characters/` | https://opengameart.org/content/mini-characters | `kenney_mini-characters_2.0.zip` (`f8b09b081c2bb88b`) | `License.txt`, `Preview.png` |

Også downloadet og licenstjekket, men ikke kopieret hertil (størrelse): `isometric-landscape`, `isometric-road-tiles` (`roadTiles_v2.zip`, egen `readme.txt` med samme ordlyd, uden ordet "CC0", men OGA-siden siger CC0), `city-kit-commercial` (bruges i `lean/kenney-bake`-demoen), `modular-buildings`, `isometric-blocks`, `city-kit-roads`. Alle har licensfeltet "CC0" på OpenGameArt.

**Ikke brugt fra OpenGameArt:** assets fra andre uploadere. Hvert asset på OGA har sin egen licens (CC0, CC-BY, OGA-BY, CC-BY-SA, GPL). Regel for projektet: kun CC0, eller CC-BY/OGA-BY med navngivning i Credits. **Ingen GPL, CC-BY-SA (share-alike), NC eller ND.** GPL og share-alike kan kræve, at afledte værker og evt. appen udgives under samme licens, og passer ikke til en lukket App Store-app.

## 3. Vurdering af stil-fit med retning A (kort, se `07 §2`)

- **2D-iso-pakkerne** (Isometric City/Buildings/Vehicles, 2014): fliser på 99–132 px i bredden, eget lys og egen palet. De er for lavopløste til A ved @2x/@3x og bryder A's lysregel. **Passer ikke** som bygninger. Højst som reference.
- **3D-kits** (City Kit Suburban/Commercial, Car Kit, Nature Kit): kan renderes med A's kamera (2:1 dimetrisk, 34 px pr. højdeenhed) og A's lysregel i three.js. Se `lean/kenney-bake/` og `lean/renders/kenney-vs-a.png`. Formen (afrundede Kenney-kanter) er stadig genkendelig, men duer som **baggrund/omgivelser** (forstadshuse, by, biler) uden for klubbens egne bygninger.
- **Sports Pack** (top-down): forkert perspektiv til A's iso-baner.
