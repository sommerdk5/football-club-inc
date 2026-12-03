# R2b – Season Challenge, simuleret (målt)

Kilde: `research-retention-challenge.ts`. Bots ændrer ikke adfærd efter udfordringen (passiv gennemførelse). Spillerens valg = ensartet tilfældig af de tre. Alle tre tilbud evalueres.

| Strategi | Profil | Seed | Sæsoner | Valgt gennemført | 0–10 t | 10–100 t | 100–500 t | 500–1000 t | Safe p̂/faktisk | Stretch | Identity | Era (n) | Maks. hul mellem gennemførte (0–10/10–100/100–500/500–1000 t) | Længste stime uden succes (sæsoner) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|---:|
| balanced | active | 0 | 1200 | 0.515 | 0.5 | 0.556 | 0.517 | 0.507 | 0.727/0.703 | 0.304/0.318 | 0.537/0.557 | 0.095/0.05 (20) | 5/6.67/10.83/6.67 | 12 |
| balanced | active | 1 | 1200 | 0.516 | 0.5 | 0.602 | 0.517 | 0.5 | 0.733/0.698 | 0.307/0.317 | 0.546/0.532 | 0.099/0 (11) | 3.33/5/6.67/8.33 | 9 |
| balanced | sporadic | 0 | 1200 | 0.521 | 0.5 | 0.519 | 0.529 | 0.515 | 0.741/0.712 | 0.309/0.349 | 0.539/0.533 | 0.099/0.065 (31) | 3.33/4.17/9.17/6.67 | 10 |
| commercial | active | 0 | 1200 | 0.514 | 0.583 | 0.491 | 0.517 | 0.515 | 0.726/0.713 | 0.325/0.375 | 0.532/0.51 | 0.096/0.043 (23) | 2.5/7.5/11.67/6.67 | 13 |
| elite | active | 0 | 1200 | 0.524 | 0.417 | 0.528 | 0.544 | 0.51 | 0.736/0.745 | 0.318/0.345 | 0.51/0.511 | 0.105/0.079 (38) | 4.17/5.83/5/6.67 | 7 |
| senior | active | 0 | 1200 | 0.532 | 0.417 | 0.574 | 0.527 | 0.53 | 0.739/0.7 | 0.339/0.373 | 0.522/0.522 | 0.095/0 (11) | 2.5/5/7.5/5.83 | 8 |
| senior | sporadic | 0 | 1200 | 0.507 | 0.417 | 0.509 | 0.548 | 0.475 | 0.735/0.711 | 0.304/0.337 | 0.529/0.518 | 0.1/0 (13) | 2.5/4.17/6.67/9.17 | 10 |
| talent | active | 0 | 1200 | 0.495 | 0.5 | 0.444 | 0.506 | 0.495 | 0.707/0.655 | 0.302/0.302 | 0.518/0.488 | – (0) | 3.33/5.83/7.5/9.17 | 10 |
| talent | sporadic | 0 | 1200 | 0.509 | 0.583 | 0.472 | 0.512 | 0.512 | 0.684/0.651 | 0.296/0.284 | 0.566/0.589 | – (0) | 3.33/5.83/5.83/7.5 | 8 |
| youth | active | 0 | 1200 | 0.536 | 0.75 | 0.463 | 0.535 | 0.545 | 0.733/0.731 | 0.311/0.337 | 0.529/0.522 | 0.093/0 (12) | 2.5/7.5/5.83/5 | 8 |

## Kalibrering (alle tilbud, alle kørsler samlet): forventet p̂ mod faktisk

| p̂-spand | n | faktisk |
|---|---:|---:|
| 0.0–0.1 | 155 | 0.116 |
| 0.1–0.2 | 1386 | 0.219 |
| 0.2–0.3 | 5046 | 0.271 |
| 0.3–0.4 | 5373 | 0.372 |
| 0.4–0.5 | 4711 | 0.453 |
| 0.5–0.6 | 3548 | 0.561 |
| 0.6–0.7 | 7472 | 0.635 |
| 0.7–0.8 | 5897 | 0.729 |
| 0.8–0.9 | 2127 | 0.772 |
| 0.9–1.0 | 283 | 0.788 |

## Kategorier og identiteter (andel af tilbud / sæsoner)

| Strategi | Profil | Seed | sporting | youth | development | club | history | era | Identitet-proxy (sæsoner) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| balanced | active | 0 | 59 % | 3 % | 28 % | 1 % | 7 % | 1 % | sportingGiant 495, academyPowerhouse 389, communityClub 310, talentFactory 6 |
| balanced | active | 1 | 58 % | 2 % | 29 % | 2 % | 8 % | 0 % | sportingGiant 472, academyPowerhouse 418, communityClub 304, talentFactory 6 |
| balanced | sporadic | 0 | 60 % | 3 % | 29 % | 1 % | 6 % | 1 % | academyPowerhouse 461, sportingGiant 436, communityClub 295, talentFactory 8 |
| commercial | active | 0 | 63 % | 0 % | 29 % | 0 % | 8 % | 1 % | sportingGiant 1175, talentFactory 13, academyPowerhouse 11, communityClub 1 |
| elite | active | 0 | 58 % | 5 % | 29 % | 0 % | 6 % | 1 % | sportingGiant 600, academyPowerhouse 592, talentFactory 7, communityClub 1 |
| senior | active | 0 | 64 % | 0 % | 29 % | 0 % | 6 % | 0 % | sportingGiant 1177, talentFactory 13, academyPowerhouse 9, communityClub 1 |
| senior | sporadic | 0 | 63 % | 0 % | 29 % | 1 % | 6 % | 0 % | sportingGiant 1173, academyPowerhouse 14, talentFactory 13 |
| talent | active | 0 | 34 % | 1 % | 56 % | 4 % | 5 % | 0 % | talentFactory 1198, academyPowerhouse 2 |
| talent | sporadic | 0 | 33 % | 3 % | 57 % | 4 % | 2 % | 0 % | talentFactory 1199, commercialPowerhouse 1 |
| youth | active | 0 | 59 % | 4 % | 29 % | 2 % | 6 % | 0 % | communityClub 655, sportingGiant 537, talentFactory 8 |

## Skabeloner (alle kørsler): antal tilbud, gns. p̂ (efter selvkalibrering), gns. rå p̂, faktisk

| Skabelon | n | p̂ | rå p̂ | faktisk |
|---|---:|---:|---:|---:|
| goals | 3991 | 0.63 | 0.66 | 0.63 |
| defence | 3930 | 0.63 | 0.65 | 0.63 |
| streak | 3902 | 0.66 | 0.68 | 0.65 |
| points | 3795 | 0.61 | 0.66 | 0.63 |
| senior-grads | 3363 | 0.44 | 0.49 | 0.46 |
| promotions | 3155 | 0.42 | 0.47 | 0.43 |
| child-to-youth | 3144 | 0.45 | 0.45 | 0.45 |
| capped | 2726 | 0.44 | 0.46 | 0.45 |
| top-3 | 1322 | 0.64 | 0.66 | 0.63 |
| above-rival | 1173 | 0.48 | 0.47 | 0.44 |
| top-2 | 1027 | 0.52 | 0.53 | 0.51 |
| back-to-back | 953 | 0.28 | 0.31 | 0.27 |
| all-top-half | 491 | 0.26 | 0.31 | 0.20 |
| best-season | 472 | 0.27 | 0.34 | 0.26 |
| bounce-back | 471 | 0.33 | 0.33 | 0.33 |
| stay-up | 408 | 0.84 | 0.84 | 0.88 |
| win-title | 311 | 0.34 | 0.37 | 0.31 |
| register-b | 232 | 0.27 | 0.50 | 0.01 |
| two-junior-titles | 204 | 0.22 | 0.25 | 0.21 |
| first-title-here | 200 | 0.32 | 0.39 | 0.24 |
| no-walkovers | 180 | 0.48 | 0.45 | 0.53 |
| homegrown-xi | 171 | 0.40 | 0.50 | 0.36 |
| invincibles | 159 | 0.10 | 0.11 | 0.04 |
| two-promotions | 123 | 0.30 | 0.33 | 0.23 |
| new-best | 64 | 0.45 | 0.59 | 0.27 |
| streak-record | 15 | 0.43 | 0.54 | 0.13 |
| unbeaten | 14 | 0.58 | 0.62 | 0.21 |
| senior-debut | 4 | 0.50 | 0.50 | 0.50 |
