# Acropolis count sweep

Exploratory heads-up study: 100 seeds per unordered leader matchup, both starting seats; 200 games per matchup and 5,600 per count. All four counts share seeds, seats, markets and frozen models. 22,400 total games, each replay verified. Melia uses draw-one/discard-one and retrained ppo-8; other leaders use final frozen field models. No models retrained for pile size. Ties count half. Equal turns enabled.

Game length means completed turns per player (rounds); total individual player turns is twice this in heads-up. Three-empty-pile endings remain enabled.

| Acropolis/player | Total pile | Mean rounds | Mean individual turns |
|---|---:|---:|---:|
| 2 | 4 | 10.07 | 20.13 |
| 3 | 6 | 12.55 | 25.11 |
| 4 | 8 | 15.52 | 31.04 |
| 5 | 10 | 18.64 | 37.29 |

| Leader | 2/player | 3/player | 4/player | 5/player | Best | Closest to 50% |
|---|---:|---:|---:|---:|---|---|
| Achilles | 48.4% | 47.9% | 49.2% | 52.7% | 5 | 4 |
| Perseus | 50.0% | 41.5% | 35.6% | 32.7% | 2 | 2 |
| Doreios | 42.9% | 42.8% | 45.4% | 45.1% | 4 | 4 |
| Theseus | 41.8% | 41.7% | 42.1% | 44.1% | 5 | 5 |
| Echo | 57.4% | 50.5% | 51.1% | 53.8% | 2 | 3 |
| Melia | 46.8% | 53.4% | 54.0% | 51.2% | 4 | 5 |
| Nereon | 55.4% | 56.7% | 50.2% | 44.8% | 3 | 4 |
| Thaleia | 57.4% | 65.6% | 72.3% | 75.6% | 5 | 2 |

Each leader faces all seven opponents equally (1,400 games per count). Best and closest are descriptive sample rankings, not proof of statistical superiority; no multiplicity-adjusted inference is made. Full pairwise results, leader-specific game lengths and approximate seed-block confidence intervals are in analysis.json.

Production source, models and deployment are unchanged.
