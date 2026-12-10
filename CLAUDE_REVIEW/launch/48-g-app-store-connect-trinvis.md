# 48 – Trin G: App Store Connect, trin for trin (10.12.2026)

**Til:** ejeren.
**Grundlag:**
- Røgtest af build 10: OK med én accepteret afvigelse (§0).
- K1–K4: OK.

**Teksterne** står i [43](43-app-store-connect.md). Denne fil giver **rækkefølgen** og kontrollerne. Menunavne i App Store Connect (ASC) er ikke kontrolleret af os; følg betydningen.

**Regler:**
- Alt kan rettes frem til indsendelsen.
- Tryk **aldrig** "Add for Review", "Submit for Review" eller "Submit to App Review" i trin G. Det er trin H og kræver din særskilte godkendelse.
- Aktivér ikke produktionskøb (C3). Udgiv ikke.
- Tag et skærmbillede af hver færdig side til min gennemgang (G7).

---

## 0. Vurdering af røgtesten og K1–K4

**Punkt 5 (Contact Support åbner ikke Mail) – accepteret, ikke en blokering.**
- Appen kalder iOS med et `mailto:`-link. Kan iOS ikke åbne en mail-app, viser appen med vilje teksten "No mail app could be opened. Write to kontakt@as-studio.dk." (`app/settings.tsx`).
- Det er den adresse, du så. Det er altså appens indbyggede reservevej, der virkede, og ikke et nedbrud. Det sker typisk, når Apples Mail-app er slettet eller ikke er sat op på telefonen.
- Kontakten er sikret tre steder: adressen i appen, supportsiden (Support URL) og kontaktfelterne i ASC. Det dækker Apples krav om en kontaktmulighed.
- **Ingen ny build.**
- **Valgfri kontrol (1 min):** Skriv `mailto:kontakt@as-studio.dk` i Safaris adressefelt på samme iPhone.
  - Åbner Safari heller ikke en mail-app, er det telefonens opsætning.
  - Åbner Safari Mail, men appen gør ikke, så sig det til mig. Det noteres til 2.0.1, men blokerer ikke.

**K1–K4 – godkendt:**
- **K3:** Loggen fra Republish i C2.5 er ikke dokumenteret. Fingeraftrykket i K3b er dog uændret, og det beviser objektivt, at databasen ikke blev ændret. Godkendt.

**Endelig GO/NO-GO:**

| Trin | Afgørelse |
|---|---|
| **G – App Store Connect** | **GO nu** |
| **H – Submit for Review** | **GO fredag 11.12.**, når G1–G6 er afkrydset og jeg har gennemgået G7. Ellers mandag 14.12. |
| **C3 – aktivering af live-køb** | **NO-GO** indtil Apples godkendelse og den rettede vejledning |
| **Release** | **NO-GO** indtil din særskilte godkendelse søndag 20.12. |

---

## G1 – Aftaler (først; kan blokere alt andet)

☐ ASC → **Business** (tidligere "Agreements, Tax, and Banking") → **Paid Apps** = **Active**, med skat og bank udfyldt.

Står den ikke som Active, kan IAP'erne ikke indsendes. **STOP**, og send mig et skærmbillede.

---

## G2 – In-App Purchases (kan tage tid; start her)

ASC → appen → **Monetization → In-App Purchases** (eller "Features → In-App Purchases").

**Remove Ads** og **Empire Investment** står i RevenueCat som "Missing Metadata". For hver af de to:
1. ☐ **Reference Name / Product ID:** ret dem ikke.
2. ☐ **Price:** se fil 43 §9. Remove Ads 39 kr., Empire Investment 179 kr.
3. ☐ **App Store Localization:** mindst én sprogversion, English (U.S.), med:
   - Display Name: `Remove Ads` / `Empire Investment`;
   - Description: `Removes the ads shown between matches.` / `Club cash worth about 340 minutes of income.`
4. ☐ **Review Information → Screenshot:** et skærmbillede af Shop-skærmen fra build 10, hvor produktet er synligt. Mærket "Apple Sandbox" er fint her.
5. ☐ **Review Notes** (valgfrit): `Shop: tap the cash balance at the top, or Business tab → Club shop.`
6. ☐ **Gem.** Status skal nu være **"Ready to Submit"**. Står der stadig "Missing Metadata": tag et skærmbillede af siden, og se, hvilket felt der er markeret.

☐ Kontrollér, at de **fire andre** (Small, Club, Major og Elite Investment) også står som **"Ready to Submit"**, med priserne 9, 19, 39 og 79 kr.

**STOP**, hvis et produkt ikke kan komme til "Ready to Submit".

---

## G3 – App Information (gælder appen, ikke kun versionen)

☐ Name, Subtitle, Category og Content Rights: fil 43 §1.
☐ **Privacy Policy URL:** `https://as-studio.dk/footballclubinc/privacy.html`.
☐ **Age Rating:** spørgeskemaet efter fil 43 §6. Resultat **4+**, Made for Kids **No**. Brug ikke "Override".

---

## G4 – App Privacy

Fil 43 §7, række for række. Ifølge din beslutning 15 skal User ID og Purchase History stå som **Linked: Yes**. Ingen datatype bruges til tracking.

☐ Tjek Googles rækker mod Googles side "App Store data disclosure" samme dag.
☐ Tryk **Publish** i App Privacy. Det offentliggør kun privatlivsetiketten sammen med appen, ikke appen selv.

---

## G5 – Pricing and Availability

☐ **Price:** Free.
☐ **Availability:** dit valg af lande (fil 43 §8).
☐ **Pre-order:** No.

---

## G6 – Versionssiden 2.0.0 (fil 43 §10)

1. ☐ **Version:** 2.0.0.
2. ☐ **Screenshots:** fil 43 §11. Kræves: 6,3" (1206 × 2622 eller 1179 × 2556). Anbefales: 6,9" (1320 × 2868).
   - Intet "Test Ad", "Apple Sandbox", "Load test save" eller "kids" må være synligt.
   - Settings må ikke vises.
3. ☐ **Promotional Text, Description, Keywords og What's New:** fil 43 §2–§5.
4. ☐ **Support URL:** `https://as-studio.dk/footballclubinc/`. Marketing URL er valgfri.
5. ☐ **Copyright:** `© 2026 AS Studio`.
6. ☐ **Build:** vælg **2.0.0 (10)**. Spørger ASC om eksportkontrol (encryption), skal svaret svare til buildets indstilling: ingen ikke-undtaget kryptering (`usesNonExemptEncryption: false`). Normalt spørger ASC slet ikke.
7. ☐ **In-App Purchases and Subscriptions:** "+" → vælg **alle 6**. Uden det bliver de ikke gennemgået.
8. ☐ **App Review Information:**
   - Sign-in required: **fra**.
   - Kontakt: dit navn, telefon og e-mail, kun i felterne og ikke i Notes.
   - **Notes:** fil 43 §12, ordret.
9. ☐ **Version Release:** **"Manually release this version"**. Det er afgørende for planen.
10. ☐ **Phased Release:** fra.
11. ☐ **Save.** Tryk **ikke** "Add for Review".

**Valgfrit, kun efter dit særskilte ja:** App Store Server Notifications → RevenueCat. Det giver hurtigere besked om refusioner. Det er ikke et krav for indsendelsen. Sig til, så sender jeg den præcise vejledning.

---

## G7 – Til min gennemgang (før H)

Send mig skærmbilleder af:
- Agreements (G1);
- de 6 IAP'er med status (G2);
- App Information og Age Rating (G3);
- App Privacy-oversigten (G4);
- Pricing (G5);
- hele versionssiden (G6): screenshots, tekster, valgt build, de 6 IAP'er, App Review Information og **Manual release**.

Jeg svarer med GO/NO-GO til H og den præcise H-vejledning.

---

## Log

| Trin | OK |
|---|---|
| G1 Paid Apps Active | ☐ |
| G2 6 × IAP "Ready to Submit" | ☐ |
| G3 App Information, 4+ | ☐ |
| G4 App Privacy publiceret | ☐ |
| G5 Pricing | ☐ |
| G6 Versionsside, build 10, 6 IAP, Manual release | ☐ |
| G7 Skærmbilleder sendt | ☐ |
