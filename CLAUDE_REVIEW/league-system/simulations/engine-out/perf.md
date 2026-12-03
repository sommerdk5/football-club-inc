# Performance, determinisme og RNG-isolation (engine-perf.ts)

Node v22.23.5, CI-container (V8 med JIT), 4 vCPU.

## 1. Pris pr. fælles kampdag (playMatchday) mod antal klubhold

| Klubhold | Grupper | Kampe simuleret pr. kampdag | gns. µs/kampdag (alm.) | gns. µs (sæsonskifte) | maks µs | state-størrelse (JSON, efter 100 sæsoner) |
|---:|---:|---:|---:|---:|---:|---:|
| 5 | 5 | 20 | 39.3 | 493.9 | 7617 | 19.9 KB |
| 13 | 13 | 52 | 87.8 | 525.5 | 5929 | 41.9 KB |
| 25 | 25 | 100 | 74.2 | 538.9 | 6367 | 75.7 KB |
| 41 | 41 | 164 | 122.9 | 884.3 | 4302 | 119.0 KB |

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

Klub efter 30 aktive timer (175 spillere): **30.3 µs** pr. snapshot.

