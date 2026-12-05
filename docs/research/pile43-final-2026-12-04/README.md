# Final eight-leader field

The weakest-first league reached its declared stopping condition at batch 112: all eight leaders completed a non-improving batch against the same field. There were 29 accepted promotions. The final promotion was Thaleia in batch 104. This is an operational plateau under the tested training setup, not proof that further improvements are impossible.

Rules: 4 Acropolis and 3 market Action copies per player; Melia draws one then discards one. The previously accepted Deploy and Perseus/Stillness rules remain in effect. Proven economic stalemates are learner losses in research only; live game ending rules are unchanged.

## Development matrix

Row leader win shares; ordinary ties split. 5,600 games, 100 paired seeds in both seats per matchup. Fixed development seeds, not an independent final evaluation. All matrix replay metadata were verified.

| Leader | Thaleia | Perseus | Melia | Echo | Nereon | Achilles | Doreios | Theseus | Mean |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Thaleia | — | 77.75% | 68.50% | 51.75% | 80.25% | 73.75% | 69.25% | 84.75% | 72.29% |
| Perseus | 22.25% | — | 51.50% | 44.75% | 77.75% | 67.25% | 67.25% | 66.50% | 56.75% |
| Melia | 31.50% | 48.50% | — | 62.25% | 44.25% | 67.00% | 64.75% | 73.75% | 56.00% |
| Echo | 48.25% | 55.25% | 37.75% | — | 49.25% | 64.50% | 53.25% | 68.25% | 53.79% |
| Nereon | 19.75% | 22.25% | 55.75% | 50.75% | — | 50.75% | 56.00% | 57.00% | 44.61% |
| Achilles | 26.25% | 32.75% | 33.00% | 35.50% | 49.25% | — | 44.75% | 61.25% | 40.39% |
| Doreios | 30.75% | 32.75% | 35.25% | 46.75% | 44.00% | 55.25% | — | 36.25% | 40.14% |
| Theseus | 15.25% | 33.50% | 26.25% | 31.75% | 43.00% | 38.75% | 63.75% | — | 36.04% |

## Validation and recovery

`confirmation-gates.json` records recomputed gates for batches 62–112. Eight candidate profiles per batch, each trained for 2,097,152 decisions with eight screens; selections confirmed on 3,584 fresh paired games. Confidence intervals are corrected for the eight profiles within each batch; they do not provide a global guarantee across the entire adaptive run. Final batches 105–112 all used the same accepted field.

The shipped actor files are exact copies of the selected exports. `portable-manifest.json` records their hashes and the matching training-checkpoint hashes. Extract `checkpoints.tar.gz` into a recovery directory to restore all eight PPO checkpoints. Actor paths in the portable manifest are repository-relative; checkpoint paths are relative to that extraction directory. Original local paths remain recorded separately in runtime provenance.

The archive is for retraining/recovery; it is not bundled into the web app. No planner or hidden-opponent information is added. Heads-up strength was measured; multiplayer remains playtest-only.
