# Performance, determinisme og RNG-isolation (engine-perf.ts)

Node v22.23.5, maskine: CI-container (V8 med JIT).

## 1. Pris pr. fælles kampdag (playMatchday) mod antal klubhold

| Klubhold | Grupper | Kampe simuleret pr. kampdag | gns. µs/kampdag (alm.) | gns. µs (sæsonskifte) | maks µs | state-størrelse (JSON, efter 100 sæsoner) |
|---:|---:|---:|---:|---:|---:|---:|
| 5 | 5 | 20 | 82.8 | 701.7 | 32714 | 19.9 KB |
| 13 | 13 | 52 | 69.8 | 472.5 | 7021 | 41.9 KB |
| 25 | 25 | 100 | 80.2 | 595.5 | 5741 | 75.7 KB |
| 41 | 41 | 164 | 127.3 | 958.3 | 6531 | 119.0 KB |

## 2. Lagring efter 860 sæsoner (~1.000 aktive timer) med 41 klubhold

| historyLimit | JSON-størrelse |
|---:|---:|
| 40 | 121 KB |
| ubegrænset | 798 KB |

## 3. Determinisme

balanced/active/seed 3, 25 t kørt to gange: **identisk** output (alle checkpoints, tabeller, events).

## 4. RNG-isolation

600 aktive minutter med sim.ts-autopiloten, med og uden prototype-kampdage hvert 5. minut: engine-state (inkl. g.rng, kasse, spillere, liga) er **byte-identisk**.

## 5. Snapshot (fordeling af spillere på hold + styrkefaktorer)

Klub efter 30 aktive timer (175 spillere): **43.8 µs** pr. snapshot.

