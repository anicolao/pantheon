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

## Retraining results

Eight profiles completed 524,288 decisions each. Profiles 3 and 8 passed the paired confirmation gate after correction for all eight comparisons. Profile 8, checkpoint 7, was selected: +1.93 percentage points, simultaneous 95% interval [+0.07, +3.78]. All eight results, including failures, are in `training-confirmation.json`.

The initial independent holdout was inconclusive: 67.71% → 69.50%, +1.79 points, 95% interval [−0.24, +3.81]. After seeing that result, we declared one fixed larger replication of 14,000 fresh games per policy (1,000 seeds/opponent, both seats), with no interim testing or sample extension. Its 97.5% interval accounts conservatively for the two holdout looks. Do not present the initial holdout as a successful confirmation.

**Replication: 67.28% → 68.25%, +0.975 points, 97.5% interval [+0.198, +1.752].** All 28,000 replay records and paired identities were verified. These are different seeds from the rule study; compare policies within each study, not percentages across studies.

| Opponent | Untrained/new rule | Trained/new rule | Change |
|---|---:|---:|---:|
| Achilles | 70.70% | 70.83% | +0.13 pp |
| Doreios | 88.13% | 90.58% | +2.45 pp |
| Echo | 69.08% | 68.20% | −0.88 pp |
| Melia | 60.65% | 60.35% | −0.30 pp |
| Nereon | 72.75% | 78.00% | +5.25 pp |
| Perseus | 64.43% | 60.95% | −3.48 pp |
| Thaleia | 45.23% | 48.88% | +3.65 pp |

The overall training gain is small and not uniform: gains against Nereon and Thaleia accompany a regression against Perseus. Opponent-specific intervals in the JSON are descriptive, not corrected for seven subgroup comparisons. Opponents were frozen throughout; this is not an adapted-field or multiplayer balance claim.

Only Theseus's shipped actor changes. All seven opponent actors remain byte-identical. `candidate-model.json` and `theseus-candidate-checkpoint.tar.gz` preserve the selected actor and PPO checkpoint; hashes and extraction entry are in `candidate-recovery.json`. The exported tensors were verified exactly against the checkpoint. The old field is recoverable from `docs/research/pile43-final-2026-12-04/` and tag `models/pile43-final-20261204`.


Validation: 45 targeted reducer/schema tests passed (7,454 assertions), including Action, Treasure, and Territory selections, unchanged reveal count and phase, and mask legality. Type checking, production build, and staged E2E policy checks passed. Three shipped-model/production-driver tests passed (2,860 assertions), covering all eight leaders and multiplayer games. Parent PR #26 hosted CI is not green: its heuristic Temple teacher test exceeded the default 5-second timeout; this is distinct from these targeted validations.
