# Melia draw/discard retraining

Frozen opponents; 4,194,304 training decisions; eight checkpoints; 896 screening games and 3,584 fresh paired confirmation games. Final browser-runtime comparison reuses the previous 7,000 matrix games, so it is a matched comparison, not a new untouched holdout. Ties count half. No deployment.

| Opponent | Original rule | New rule, old model | New rule, trained |
|---|---:|---:|---:|
| echo | 77.95% | 37.15% | 63.35% |
| achilles | 84.95% | 29.35% | 52.10% |
| doreios | 86.50% | 8.15% | 52.40% |
| perseus | 92.95% | 50.95% | 75.95% |
| theseus | 87.90% | 39.65% | 67.85% |
| nereon | 74.75% | 21.00% | 36.60% |
| thaleia | 68.85% | 11.45% | 35.50% |

Means: {"original": 0.8197857142857143, "untrained": 0.2824285714285714, "trained": 0.5482142857142857}

Fresh confirmation accepted: True
