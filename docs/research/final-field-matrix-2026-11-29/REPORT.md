# Eight-leader heads-up RL matrix

28,000 replay-verified games; 500 fresh seeds per pairing, each with both starting orders. Entries are row-leader win share (ties count as half).

| Leader | Thaleia | Nereon | Melia | Doreios | Echo | Theseus | Achilles | Perseus |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Thaleia | — | 69.1% | 31.1% | 62.2% | 49.2% | 75.0% | 72.2% | 74.5% |
| Nereon | 30.9% | — | 25.2% | 59.2% | 54.3% | 59.7% | 56.0% | 63.4% |
| Melia | 68.8% | 74.8% | — | 86.5% | 78.0% | 87.9% | 85.0% | 93.0% |
| Doreios | 37.8% | 40.8% | 13.5% | — | 45.6% | 40.6% | 48.3% | 46.4% |
| Echo | 50.8% | 45.7% | 22.1% | 54.4% | — | 65.8% | 58.8% | 53.3% |
| Theseus | 25.0% | 40.3% | 12.1% | 59.4% | 34.2% | — | 42.5% | 49.5% |
| Achilles | 27.8% | 44.0% | 15.0% | 51.7% | 41.2% | 57.5% | — | 44.5% |
| Perseus | 25.5% | 36.6% | 7.1% | 53.6% | 46.7% | 50.4% | 55.5% | — |

## Matchup uncertainty

| Pairing | First leader’s share | Approx. 95% CI | W / T / L | Mean turns |
|---|---:|---:|---:|---:|
| Echo vs Thaleia | 50.8% | 46.5–55.2% | 417 / 183 / 400 | 11.6 |
| Echo vs Nereon | 45.7% | 41.4–50.1% | 416 / 82 / 502 | 13.8 |
| Echo vs Melia | 22.1% | 18.6–25.9% | 199 / 43 / 758 | 11.7 |
| Echo vs Doreios | 54.4% | 50.1–58.8% | 505 / 79 / 416 | 12.7 |
| Echo vs Theseus | 65.8% | 61.5–69.8% | 547 / 221 / 232 | 13.2 |
| Echo vs Achilles | 58.8% | 54.4–63.0% | 477 / 221 / 302 | 12.9 |
| Echo vs Perseus | 53.3% | 48.9–57.6% | 473 / 120 / 407 | 13.1 |
| Thaleia vs Nereon | 69.1% | 64.9–73.0% | 645 / 92 / 263 | 12.6 |
| Thaleia vs Melia | 31.1% | 27.2–35.3% | 286 / 51 / 663 | 10.5 |
| Thaleia vs Doreios | 62.2% | 57.9–66.3% | 540 / 164 / 296 | 11.7 |
| Thaleia vs Theseus | 75.0% | 71.0–78.6% | 663 / 174 / 163 | 11.8 |
| Thaleia vs Achilles | 72.2% | 68.1–75.9% | 641 / 162 / 197 | 11.9 |
| Thaleia vs Perseus | 74.5% | 70.5–78.1% | 695 / 100 / 205 | 13.1 |
| Nereon vs Melia | 25.2% | 21.6–29.2% | 226 / 53 / 721 | 11.3 |
| Nereon vs Doreios | 59.2% | 54.8–63.4% | 559 / 65 / 376 | 13.1 |
| Nereon vs Theseus | 59.7% | 55.3–63.9% | 549 / 95 / 356 | 13.4 |
| Nereon vs Achilles | 56.0% | 51.6–60.2% | 511 / 97 / 392 | 13.0 |
| Nereon vs Perseus | 63.4% | 59.1–67.6% | 588 / 93 / 319 | 12.8 |
| Melia vs Doreios | 86.5% | 83.2–89.2% | 839 / 52 / 109 | 10.8 |
| Melia vs Theseus | 87.9% | 84.7–90.5% | 857 / 44 / 99 | 11.3 |
| Melia vs Achilles | 85.0% | 81.6–87.8% | 823 / 53 / 124 | 11.2 |
| Melia vs Perseus | 93.0% | 90.4–94.9% | 923 / 13 / 64 | 11.2 |
| Doreios vs Theseus | 40.6% | 36.4–45.0% | 373 / 66 / 561 | 12.1 |
| Doreios vs Achilles | 48.3% | 43.9–52.7% | 407 / 152 / 441 | 12.7 |
| Doreios vs Perseus | 46.4% | 42.0–50.7% | 434 / 59 / 507 | 11.6 |
| Theseus vs Achilles | 42.5% | 38.2–46.9% | 316 / 218 / 466 | 12.8 |
| Theseus vs Perseus | 49.5% | 45.2–53.9% | 406 / 179 / 415 | 13.0 |
| Achilles vs Perseus | 44.5% | 40.2–48.9% | 346 / 198 / 456 | 12.0 |

## Interpretation

Average share against the seven equally weighted opponents: Melia 82.0%, Thaleia 61.9%, Echo 50.1%, Nereon 49.8%, Achilles 40.3%, Perseus 39.3%, Doreios 39.0%, Theseus 37.6%.
Across the balanced pairings, the starting player took 51.3% of win credit.

Intervals account for the two starts sharing a game seed, but not variation across independent training runs. They are descriptive pointwise intervals, not simultaneous guarantees across 28 comparisons. These results measure this frozen trained field under current expansion rules; they do not establish intrinsic leader balance or strength against humans. Final matrix games were not used to select checkpoints.
