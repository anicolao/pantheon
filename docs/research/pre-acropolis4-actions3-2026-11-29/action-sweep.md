# Action pile count sweep

Exploratory heads-up study: 100 seeds per unordered leader matchup, both starting seats; 200 games per matchup and 5,600 per count. All three counts share seeds, seats, markets and frozen models. 16,800 total games, each replay verified. Melia uses draw-one/discard-one and retrained ppo-8; other leaders use final frozen field models. Acropolis fixed at 4/player (8 total). Each of the 12 market Action piles has 2, 3 or 4 copies per player; starting temples are unchanged. No models retrained for pile size. Ties count half. Equal turns enabled.

Game length means completed turns per player (rounds); total individual player turns is twice this in heads-up. Three-empty-pile endings remain enabled.

| Actions/player | Copies per Action pile | Mean rounds | Mean individual turns |
|---|---:|---:|---:|
| 2 | 4 | 15.35 | 30.70 |
| 3 | 6 | 15.59 | 31.18 |
| 4 | 8 | 15.52 | 31.04 |

| Leader | 2/player | 3/player | 4/player | Best | Closest to 50% |
|---|---:|---:|---:|---|---|
| Achilles | 45.7% | 48.2% | 49.2% | 4 | 4 |
| Perseus | 42.0% | 36.2% | 35.6% | 2 | 2 |
| Doreios | 47.7% | 47.4% | 45.4% | 2 | 2 |
| Theseus | 39.2% | 41.3% | 42.1% | 4 | 4 |
| Echo | 51.2% | 49.6% | 51.1% | 2 | 3 |
| Melia | 56.4% | 55.2% | 54.0% | 2 | 4 |
| Nereon | 55.5% | 51.2% | 50.2% | 2 | 4 |
| Thaleia | 62.2% | 70.9% | 72.3% | 4 | 2 |

Each leader faces all seven opponents equally (1,400 games per count). Best and closest are descriptive sample rankings, not proof of statistical superiority; no multiplicity-adjusted inference is made. Full pairwise results, leader-specific game lengths and approximate seed-block confidence intervals are in analysis.json.

Production source, models and deployment are unchanged.

| Actions/player | Three-pile only | Acropolis only | Both |
|---|---:|---:|---:|
| 2 | 1595 | 2535 | 1470 |
| 3 | 471 | 3929 | 1200 |
| 4 | 151 | 4568 | 881 |
