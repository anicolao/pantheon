# Theseus: unrestricted leader Seek

Stacked on PR #26. Theseus still triggers after resolving his first Hermes Action each turn and still reveals two cards; he may now take any one revealed card rather than only an Action. Ariadne’s Thread and Labyrinth Scout retain their own filters. No other rule or model changes are included in the initial comparison.

## Frozen-policy rule comparison

All eight models are frozen to the final 4-Acropolis/3-Action field. 1,400 games per rule version: 100 paired seeds against each of seven opponents, both seats. All 2,800 replay records and cross-arm seed/setup identities verified. The seed namespace is distinct from league development and confirmation seeds.

Overall: 36.21% → 66.04%; delta +29.82 points, paired 95% interval [27.06, 32.58].

| Opponent | Old trigger | Any-card trigger | Change |
|---|---:|---:|---:|
| Achilles | 39.50% | 71.25% | +31.75 pp |
| Doreios | 55.50% | 90.25% | +34.75 pp |
| Echo | 38.25% | 68.25% | +30.00 pp |
| Melia | 21.75% | 55.75% | +34.00 pp |
| Nereon | 44.75% | 75.50% | +30.75 pp |
| Perseus | 36.75% | 57.50% | +20.75 pp |
| Thaleia | 17.00% | 43.75% | +26.75 pp |

## Retraining protocol

Train only Theseus from his accepted PPO checkpoint against the frozen seven-opponent field under the new rule. Initial batch: eight predeclared learning-rate/entropy/temperature profiles, 524,288 decisions per profile, eight checkpoint screens of 896 games, then 3,584 fresh paired confirmation games per profile against the untrained model under the same new rule. Promotion requires a positive lower bound after correction for eight profile comparisons. A selected candidate receives a further independent 1,400-game paired holdout against the unchanged model under the new rule. Training and evaluation seeds are separate from the rule-comparison seeds.

Retraining is in progress. No newly trained actor is shipped yet. A failed confirmation or holdout will be reported, not treated as an improvement.

Validation: 45 targeted reducer/schema tests passed (7,454 assertions), including Action, Treasure, and Territory selections, unchanged reveal count and phase, and mask legality. Type checking passed.
