# Weakest-first league: Acropolis 4/player, market Actions 3/player

Recovery tag: `models/pre-acropolis4-actions3-20261129` (model archive and all trainable checkpoints). Melia starts from the accepted draw-one/discard-one ppo-8 checkpoint. The other seven leaders start from the final full-field models. No deployment is performed by the training controller.

## Rules and baseline

Each Acropolis pile contains 4 copies per player; each market Action pile contains 3 copies per player. Unique starting temples remain out of the supply. Melia draws one, then must discard one, after resolving her first matching Action. All other mechanics are unchanged.

The initial heads-up ranking uses the action-size sweep's 100 seeds per matchup with both seats: Perseus 36.25%, Theseus 41.32%, Doreios 47.36%, Achilles 48.21%, Echo 49.61%, Nereon 51.21%, Melia 55.18%, Thaleia 70.86%. Perseus trains first. His hardest matchup is Thaleia, against whom his baseline share is 13.25%.

## Batch and stopping protocol

`scripts/rl/expansion/plateau_league.py` trains one leader at a time against the frozen current field. It starts four parallel candidate runs, adding candidates up to eight after sustained CPU utilization below 90%. Each candidate has eight environment workers, 2,097,152 decisions, eight saved checkpoints, 896 screening games, and 3,584 fresh paired confirmation games. The eight learning/exploration profiles are declared before the run.

A candidate is promoted only if its paired improvement's lower confidence bound exceeds zero. Bounds use independent two-seat seed blocks and a Bonferroni correction for all eight candidate families in that batch, including profiles not launched. This is a per-batch test; it does not provide a global error guarantee over indefinite sequential batches. Train/evaluation seeds differ between batches and candidates. Screening selects checkpoints; confirmation is fresh. Matrix ranking uses fixed development seeds for comparability, not independent confirmation.

After a promotion, refresh the full matrix and continue training the same leader. A batch with no significantly positive candidate marks that leader as operationally plateaued, and training moves to the weakest unchecked leader. Any promotion clears all plateau marks because opponents changed. Stop once all eight leaders have a failed-improvement batch against the same current field. This is failure to detect further improvement, not proof of statistical equivalence or a theoretical skill ceiling.

CPU is sampled every 30 seconds; progress reports are recorded every 10 minutes and on transitions. Other projects are left untouched. The 90% utilization target is monitored, not guaranteed during startup, checkpoint I/O, or evaluation transitions.

## Recovery and monitoring

Artifacts: `balance-diagnostics/pile43-plateau-league-20261129/`.

- `source/`: immutable source snapshot used by this run.
- `protocol.json`: hashes, candidates, seeds and statistical protocol.
- `latest-field.json`: accepted field only.
- `state.json`: promotions, plateau marks and current matrix.
- `progress.json`, `progress-reports.jsonl`, `utilization.jsonl`: live progress and utilization.
- `batch-*/candidate-*`: checkpoints, evaluation games and confirmation results.
- `STOP`: creating this file requests a checkpointed stop.

Run dependencies through `nix develop /tmp/pantheon-design-nix#rl` (the project's exact flake and lock). Resume with the same source snapshot and `--resume`; an interrupted batch's saved artifacts remain recoverable and the controller starts a fresh batch. No unrelated files or projects are modified.

## Local validation before promotion

- `bun test tests/backend/pile-quantities.test.ts tests/backend/actions.test.ts tests/backend/expansion.test.ts`: 64 passed.
- `bun run test:simulation`: 149 passed. Historical replay checks retain exact results using their recorded old pile quantities; current-rule tests use the new supplies.
- `bun test tests/tooling`: 323 passed, including public-information invariance, bot-driver reloads and multi-player games.
- `bun run check`: zero errors and warnings.

Commands ran through the pinned Nix environment. Browser E2E and deployment are not part of this training run.
