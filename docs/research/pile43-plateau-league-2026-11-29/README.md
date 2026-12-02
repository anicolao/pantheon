# Weakest-first league: Acropolis 4/player, market Actions 3/player

Recovery tag: `models/pre-acropolis4-actions3-20261129` (model archive and all trainable checkpoints). Melia starts from the accepted draw-one/discard-one ppo-8 checkpoint. The other seven leaders start from the final full-field models. No deployment is performed by the training controller.

## Rules and baseline

Each Acropolis pile contains 4 copies per player; each market Action pile contains 3 copies per player. Unique starting temples remain out of the supply. Melia draws one, then must discard one, after resolving her first matching Action. All other mechanics are unchanged.

The initial heads-up ranking uses the action-size sweep's 100 seeds per matchup with both seats: Perseus 36.25%, Theseus 41.32%, Doreios 47.36%, Achilles 48.21%, Echo 49.61%, Nereon 51.21%, Melia 55.18%, Thaleia 70.86%. Perseus trains first. His hardest matchup is Thaleia, against whom his baseline share is 13.25%.

## Batch and stopping protocol

`scripts/rl/expansion/plateau_league.py` trains one leader at a time against the frozen current field. The revised scheduler starts all eight candidate runs together. The initial batch used four with adaptive expansion; late launches caused a long period below the utilization target as earlier candidates finished. Each candidate has eight environment workers, 2,097,152 decisions, eight saved checkpoints, 896 screening games, and 3,584 fresh paired confirmation games. The eight learning/exploration profiles are declared before the run.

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

## Scheduler revision and warm starts

During the first batch, completed candidates freed cores while late-started profiles still had substantial training remaining. Four useful Perseus continuations were launched from the best independently confirmed checkpoint to seed the next batch, restoring utilization above 98%. These continuations are not promoted directly.

`--checkpoint` selects the learner's warm start; `--reference-checkpoint` separately selects the actual accepted incumbent for screening and confirmation. Warm starts must match every opponent actor hash, are used only for the first resumed batch, and still pass a fresh paired promotion test against that batch's incumbent. Later batches start from the latest accepted checkpoint.

The first batch's rules and results remain unchanged. After it is recorded, the orchestrator requests a checkpointed controller stop, saves warm-start artifacts, and resumes with eight synchronized candidates. `sourceRevisions` retains the old source hashes and records the scheduler/trainer-only upgrade; changes to game or observation code are forbidden by this upgrade path. The run's `pipeline.py`, `pipeline-status.json`, and `warm-starts-first-batch.json` record this transition.

Statistical-gate unit tests additionally check that a gain passing an uncorrected 95% test can fail the eight-candidate correction, that a sufficiently strong gain passes, and that mismatched paired game identities are rejected.

## First promotion

Perseus candidate 2 (`ppo-8`) was accepted after all eight candidates finished. Five passed the corrected gate. On its 3,584 fresh paired confirmation games, win share increased from 37.26% to 42.44%, a +5.18 percentage-point gain (simultaneous 95% interval +2.47 to +7.88 points).

The refreshed development matrix gives Perseus 42.21%; an additional 5,600-game matrix on independent seeds gives 41.68%. Thaleia remains his hardest matchup (16.25% and 16.50% respectively). Theseus is now weakest (41.04% development, 38.82% independent), but Perseus continues until a batch fails the improvement gate. `first-promotion.json` records both matrices and the selected actor hash. The extra matrix was not used for promotion or checkpoint selection.

The scheduler handoff completed successfully. Batch 2 was interrupted during the handoff, with its artifacts retained; synchronized training resumes as batch 3. Four profiles use screened continuation checkpoints and four start from the accepted incumbent. All compare against the accepted first-promotion checkpoint. The one-use warm-start manifest was consumed and cleared after all eight jobs launched.

## First plateau and Theseus training

Perseus's next completed batch (batch 3) produced no candidate passing the eight-profile corrected gate. The largest observed gain was candidate 1: +2.30 percentage points, with simultaneous 95% interval -0.36 to +4.97 points. This does not establish equivalence; it meets the declared operational plateau criterion. The accepted first-promotion model is retained. `perseus-first-plateau.json` records all eight comparisons.

Batch 4 starts eight Theseus candidates against the unchanged current field. His development-matrix win share is 41.04%, with Thaleia the hardest opponent (15.25% Theseus share). The additional independent field audit gives 38.82% overall and 13.5% against Thaleia. Perseus's plateau mark will be cleared if any later leader is promoted.

## Theseus first promotion

All eight Theseus profiles in batch 4 passed fresh paired confirmation with the eight-profile correction. Candidate 2 (`ppo-7`) was selected: 46.22% versus 39.09% on 3,584 paired confirmation games, a +7.13 percentage-point gain (simultaneous 95% interval +4.95 to +9.31 points). `theseus-first-promotion.json` records every comparison, the selected actor hash, and the refreshed development matrix.

Theseus's refreshed matrix share is 46.07%; Thaleia remains his hardest opponent (19.50% Theseus share). Perseus is again weakest at 40.14%. The promotion clears Perseus's earlier plateau mark because his opponents changed. Batch 5 continues Theseus training from the accepted `ppo-7` checkpoint, using eight synchronized profiles without speculative warm starts.

## Theseus plateau and Perseus retest

No batch-5 profile passed the improvement gate. Five profiles selected the incumbent, giving exactly zero paired change; the three selected trained checkpoints scored -1.58, -2.29, and -1.76 percentage points relative to their baselines. `theseus-first-plateau.json` records all comparisons. The accepted Theseus model is retained and marked operationally plateaued against the current field.

Batch 6 returns to Perseus, currently weakest at 40.14% development-matrix share, with Thaleia the hardest opponent (16.25% Perseus share). His earlier plateau is no longer valid after Theseus's promotion. Eight new profiles start from the accepted Perseus checkpoint against the latest field.

## Perseus plateau against promoted Theseus

Batch 6 found no significant Perseus improvement against the updated field. Five profiles selected the incumbent. The three trained selections produced paired changes of -0.49, -1.65, and +1.74 percentage points; the positive result's simultaneous 95% interval was -0.69 to +4.18 points. The accepted Perseus model is retained. `perseus-retest-plateau.json` records all eight comparisons.

Theseus and Perseus now have plateau marks against the same field. Batch 7 trains Doreios, the weakest unchecked leader, with eight profiles. His development-matrix win share is 45.36%; the improved Theseus is his hardest matchup (34.75% Doreios share).

A separate 5,600-game audit of this field uses fresh seeds, recorded in `second-promotion-independent-audit.json`. It gives Theseus 46.07%, Perseus 39.61%, and Doreios 44.89% overall. This audit is descriptive and was not used for promotion, checkpoint selection, or training order.

## Doreios plateau and Achilles training

Batch 7 produced no significant Doreios improvement. Four profiles selected the incumbent; the four trained selections changed win share by +1.67, +0.84, -1.98, and +0.86 percentage points. The largest gain had a simultaneous 95% interval of -0.80 to +4.15 points. The accepted model is retained. `doreios-first-plateau.json` records all eight comparisons.

Theseus, Perseus, and Doreios now meet the operational plateau criterion against the same field. Batch 8 trains Achilles with eight profiles. His current development-matrix win share is 48.07%; Thaleia is his hardest opponent, with Achilles winning a 30.00% share.

## Achilles first promotion

Five of the eight batch-8 profiles passed fresh paired confirmation with the eight-profile correction. Candidate 3 (`ppo-2`) had the largest confirmed gain and was selected: 51.28% versus 47.74% over 3,584 paired confirmation games, a +3.54 percentage-point gain (simultaneous 95% interval +1.82 to +5.27 points). `achilles-first-promotion.json` records all comparisons, the actor hash, and the refreshed development matrix.

The refreshed matrix gives Achilles 50.93% overall, up from 48.07%; Thaleia remains his hardest opponent (32.75% Achilles share). Batch 9 continues training Achilles from the accepted checkpoint. This promotion clears the Theseus, Perseus, and Doreios plateau marks because their opponents changed.

## Achilles plateau and Perseus retest

No batch-9 profile passed the corrected improvement gate. Two profiles selected the incumbent. The six trained selections changed paired win share by +0.60, +0.45, -0.32, -0.08, +0.88, and +0.86 percentage points. The largest gain had a simultaneous 95% interval of -1.08 to +2.84 points. The accepted Achilles model is retained and meets the operational plateau criterion. `achilles-first-plateau.json` records all eight comparisons.

Batch 10 returns to Perseus, the weakest unchecked leader against the updated field. His development-matrix win share is 39.79%, with Thaleia the hardest opponent (16.25% Perseus share). Only Achilles currently has a valid plateau mark; earlier marks were cleared by his promotion.

## Perseus plateau against promoted Achilles

Batch 10 found no significant Perseus improvement. Two profiles selected the incumbent. The six trained selections changed paired win share by +1.23, -1.73, +2.12, -0.98, +1.41, and +0.92 percentage points. The largest gain had a simultaneous 95% interval of -0.33 to +4.57 points. The accepted Perseus model is retained. `perseus-after-achilles-plateau.json` records all comparisons.

Achilles and Perseus now meet the operational plateau criterion against the same field. Batch 11 returns to Doreios, currently weakest among unchecked leaders at 44.86% development-matrix share. Theseus is his hardest development matchup (34.75% Doreios share).

An additional independent 5,600-game field audit gives Achilles 51.21%, Perseus 40.43%, and Doreios 46.00% overall. Doreios's hardest matchup on these fresh seeds is Thaleia (34.00%). `third-promotion-independent-audit.json` records this descriptive audit; it was not used for promotion, checkpoint selection, or training order.

## Doreios plateau against promoted Achilles

No batch-11 profile passed the corrected improvement gate. One selected the incumbent. The seven trained selections changed paired win share by -2.16, +1.91, -0.33, -0.08, -0.10, +0.67, and +0.49 percentage points. The largest gain had a simultaneous 95% interval of -0.51 to +4.33 points. The accepted Doreios model is retained. `doreios-after-achilles-plateau.json` records all eight comparisons.

Achilles, Perseus, and Doreios now meet the operational plateau criterion against the same field. Batch 12 returns to Theseus, weakest among the remaining unchecked leaders at 45.50% development-matrix share. Thaleia is his hardest opponent (19.50% Theseus share).

## Batch 12 power-loss recovery

The machine lost power during Theseus batch 12 confirmation. All eight training runs and checkpoint selections had finished and survived on disk; no confirmation result had completed. After verifying that the controller and its workers were absent, confirmation was restarted from the saved incumbent and selected checkpoints, using the original evaluation prefixes, 3,584-game samples, and unchanged promotion gate. Immutable engine and training source hashes were checked against the original protocol before launching recovery.

Recovery runs only evaluation workers, without allocating unused training environments. It will finalize batch 12 using the original eight-profile correction and then resume the existing league controller. Training is not repeated and no candidate is selected using partial confirmation results. The machine is back on AC power; the first recovery utilization check measured 99.89% CPU busy. Recovery artifacts and logs remain in the run directory alongside the original checkpoints.

## Theseus plateau and Echo training

Batch 12 confirmation recovered successfully. Every saved confirmation game passed replay verification. Two profiles selected the incumbent; the six trained selections changed paired win share by -0.64, -0.52, -0.11, -0.49, -1.48, and -2.58 percentage points. None passed the corrected improvement gate, so the accepted Theseus model is retained. `theseus-after-achilles-plateau.json` records all eight comparisons.

Achilles, Perseus, Doreios, and Theseus now meet the operational plateau criterion against the same field. The recovered controller automatically launched batch 13 for Echo, with eight profiles. Echo's development-matrix share is 47.96%; Melia is his hardest opponent (37.00% Echo share). Nereon, Melia, and Thaleia remain unchecked after Echo unless another promotion clears these marks.

## Echo first promotion

Two batch-13 profiles passed the eight-profile corrected confirmation gate. Candidate 8 (`ppo-8`) had the largest confirmed gain: +3.19 percentage points over 3,584 paired confirmation games, with simultaneous 95% interval +0.55 to +5.84 points. Candidate 3 also passed (+2.89 points, interval +0.31 to +5.47). Every completed confirmation game passed replay verification. `echo-first-promotion.json` records all eight comparisons, the selected actor hash, and the refreshed development matrix.

Echo's development share increases from 47.96% to 50.71%. Nereon is now his hardest matchup (39.75% Echo share). This promotion clears Achilles, Perseus, Doreios, and Theseus's plateau marks because their opponents changed. Batch 14 continues Echo training from the accepted checkpoint against the updated field. CPU usage briefly dropped while final confirmation jobs drained and the matrix refreshed; training then resumes with all eight profiles.

## Echo second promotion

Candidate 3 (`ppo-7`) was the only batch-14 profile to pass corrected confirmation: +2.80 percentage points over 3,584 paired games, with simultaneous 95% interval +0.10 to +5.51 points. The lower bound is close to zero, but passes the predeclared gate. Candidate 2's larger screening gain did not confirm; its fresh paired gain was +1.35 points (interval -1.22 to +3.92). Every confirmation game passed replay verification. `echo-second-promotion.json` records all comparisons, the accepted actor hash, and the refreshed development matrix.

Echo's fixed development-matrix share is 50.54%, slightly below the prior model's 50.71%; this descriptive matrix does not override the fresh paired confirmation gate. Thaleia is now his hardest development opponent (43.00% Echo share). Batch 15 continues Echo from the newly accepted checkpoint. All plateau marks remain cleared. CPU usage briefly fell as confirmation jobs drained and the next batch initialized.

## Echo third promotion

Two batch-15 profiles passed corrected confirmation. Candidate 5 (`ppo-7`) had the largest confirmed gain: +3.01 percentage points over 3,584 paired games, with simultaneous 95% interval +0.36 to +5.66 points. Candidate 1 also passed (+2.80 points, interval +0.12 to +5.49). Every confirmation game passed replay verification, and the selected actor hash was verified. `echo-third-promotion.json` records all comparisons and the refreshed development matrix.

Echo's development-field share rises to 56.79%; Thaleia remains his hardest opponent (51.25% Echo share). Batch 16 continues Echo training from this checkpoint. All plateau marks remain cleared. CPU utilization returned to 99.84% after the evaluation-to-training handoff.

## Echo plateau and Perseus retest

No batch-16 profile passed corrected confirmation. Five selected the incumbent; the three trained selections changed paired win share by -0.61, +0.46, and +1.33 percentage points. The largest gain had a simultaneous 95% interval of -1.13 to +3.78 points. Every confirmation game passed replay verification. The accepted Echo model is retained; `echo-first-plateau.json` records all eight comparisons.

Echo now meets the operational plateau criterion against the current field. Batch 17 returns to Perseus, the weakest unchecked leader at 38.32% development-matrix share. Thaleia is his hardest opponent (16.25% Perseus share). The earlier plateau marks remain invalidated by Echo's promotions, so seven leaders still need a non-improving batch against this field.

## Perseus plateau against promoted Echo

No batch-17 profile passed corrected confirmation. Four selected the incumbent; the four trained selections changed paired win share by +1.72, -1.30, +0.10, and -4.02 percentage points. The largest gain had a simultaneous 95% interval of -0.80 to +4.23 points. All 12 distinct confirmation samples contained 3,584 games and passed replay verification; incumbent selections reuse their own baseline sample. The accepted Perseus model is retained; `perseus-after-echo-plateau.json` records all comparisons.

Echo and Perseus now meet the operational plateau criterion against the same field. Batch 18 trains Doreios, the weakest unchecked leader at 43.68% development-matrix share. Theseus is his hardest opponent (34.75% Doreios share). CPU utilization returned to 99.50% as the new batch started.

## Doreios plateau against promoted Echo

No batch-18 profile passed corrected confirmation. One selected the incumbent; the seven trained selections changed paired win share by +0.57, +1.38, +0.31, +0.25, +0.11, +0.68, and +1.27 percentage points. The largest gain had a simultaneous 95% interval of -0.79 to +3.55 points. All 15 distinct confirmation samples contained 3,584 games and passed replay verification. The accepted Doreios model is retained; `doreios-after-echo-plateau.json` records all comparisons.

Echo, Perseus, and Doreios now meet the operational plateau criterion against the same field. Batch 19 trains Theseus, the weakest unchecked leader at 44.82% development-matrix share. Thaleia is his hardest opponent (19.50% Theseus share). CPU utilization returned to 99.73% as the new batch started.

## Theseus plateau against promoted Echo

No batch-19 profile passed corrected confirmation. Four selected the incumbent; the four trained selections changed paired win share by -0.64, -0.03, +0.17, and -1.51 percentage points. The largest gain had a simultaneous 95% interval of -1.89 to +2.22 points. All 12 distinct confirmation samples contained 3,584 games and passed replay verification. The accepted Theseus model is retained; `theseus-after-echo-plateau.json` records all comparisons.

Echo, Perseus, Doreios, and Theseus now meet the operational plateau criterion against the same field. Batch 20 trains Melia, the weakest unchecked leader at 48.54% development-matrix share. Thaleia is her hardest opponent (24.00% Melia share). CPU utilization returned to 99.45% as the new batch started.

## Melia first promotion

Seven of eight batch-20 candidates passed corrected confirmation. Candidate 2, checkpoint `ppo-8`, had the largest confirmed gain: 48.38% to 58.02%, a +9.64 percentage-point change with a simultaneous 95% interval of +7.18 to +12.10 points. All 16 distinct confirmation samples contained 3,584 replay-verified games. The accepted actor hash matches the field manifest; `melia-first-promotion.json` records all eight comparisons.

The refreshed development matrix puts Melia at 59.07%, up from 48.54%; Thaleia remains her toughest opponent at 32.00% Melia share. These descriptive results are separate from the fresh paired promotion gate. All earlier plateau marks are cleared because the field changed. Batch 21 continues Melia from the accepted checkpoint, with eight profiles running. CPU utilization returned above 90% after the brief matrix-refresh handoff.

## Melia plateau after promotion

No batch-21 profile passed corrected confirmation. Four selected the incumbent; the four trained selections changed paired win share by +0.35, +1.79, -2.32, and +1.56 percentage points. The largest observed gain had a simultaneous 95% interval of -0.54 to +4.12 points. All 12 distinct confirmation samples contained 3,584 replay-verified games. The accepted batch-20 Melia model is retained; `melia-first-plateau.json` records all comparisons.

Melia now meets the operational plateau criterion against the current field. Batch 22 trains Perseus, the weakest unchecked leader at 35.50% development-matrix share. Thaleia remains his hardest opponent (16.25% Perseus share). Seven leaders still need a non-improving batch against this field. CPU utilization returned to 99.74% as the new batch started.

## Perseus second promotion

Two batch-22 profiles passed corrected confirmation. Candidate 7, checkpoint `ppo-7`, had the largest confirmed gain: 36.65% to 39.91%, a +3.26 percentage-point change with a simultaneous 95% interval of +0.69 to +5.83 points. Candidate 5 also passed (+2.68 points, interval +0.23 to +5.13). All 15 distinct confirmation samples contained 3,584 replay-verified games. The selected actor hash matches the field manifest; `perseus-second-promotion.json` records all comparisons.

The refreshed development matrix puts Perseus at 40.96%, up from 35.50%; Thaleia remains his hardest opponent at 19.00% Perseus share. These descriptive results are separate from the fresh paired promotion gate. All earlier plateau marks are cleared because the field changed. Batch 23 continues Perseus from the accepted checkpoint. CPU utilization briefly fell to 82.84% during the final-worker tail, then returned above 90% as the new eight-profile batch started.

## Perseus third promotion

Five batch-23 profiles passed corrected confirmation. Candidate 5, checkpoint `ppo-5`, had the largest confirmed gain: 40.00% to 45.05%, a +5.05 percentage-point change with a simultaneous 95% interval of +2.67 to +7.43 points. All 16 confirmation samples contained 3,584 replay-verified games. The selected actor hash matches the field manifest; `perseus-third-promotion.json` records all comparisons.

The refreshed development matrix puts Perseus at 46.29%, up from 40.96%; Thaleia remains his hardest opponent at 19.50% Perseus share. These descriptive results are separate from the fresh paired promotion gate. All plateau marks are cleared because the field changed. Batch 24 continues Perseus from the accepted checkpoint. Utilization dipped during the final-worker tail and matrix handoff, then returned to 99.18% in the new eight-profile batch.

## Independent audit after the ninth promotion

A fresh 5,600-game matrix (100 paired seeds, 200 games per matchup) evaluated the accepted batch-23 field while batch 24 was in confirmation. All 28 pairs, saved replays, seed identities, paired starting seats, manifest hash, and actor hashes were verified. This is an independent descriptive audit, not a promotion gate or a replacement for the development matrix. Full matchups and hashes are in `ninth-promotion-independent-audit.json`.

Win shares against the other seven leaders: Thaleia 69.36%, Melia 55.46%, Echo 51.04%, Achilles 47.89%, Perseus 47.29%, Doreios 43.61%, Nereon 43.32%, Theseus 42.04%.

The audit used four workers to occupy spare evaluation capacity. Host utilization fell below the 90% target during confirmation, then recovered to approximately 100%; no other projects were modified.

## Perseus plateau after the third promotion

No batch-24 profile passed corrected confirmation. Seven selected the incumbent. Candidate 1 selected `ppo-8`: 45.65% to 47.06%, a +1.41 percentage-point change with a simultaneous 95% interval of -0.99 to +3.80 points. All nine distinct confirmation samples contained 3,584 replay-verified games with matching paired seeds. The accepted batch-23 actor hash was verified unchanged; `perseus-third-promotion-plateau.json` records all comparisons.

Perseus now meets the operational plateau criterion against the current field. Batch 25 trains Theseus, the weakest unchecked leader at 41.64% development-matrix share; Thaleia remains his hardest opponent at 19.50% Theseus share. Seven leaders still need non-improving batches against this field. All eight new training processes were verified live, with utilization back above 99%.

## Theseus plateau against promoted Perseus

No batch-25 profile passed corrected confirmation. Four selected the incumbent; the four trained selections changed paired win share by -0.21, -0.22, +1.53, and -0.81 percentage points. The largest gain had a simultaneous 95% interval of -0.35 to +3.42 points. All 12 distinct confirmation samples contained 3,584 replay-verified games with matching paired seeds. The accepted batch-4 Theseus actor hash was verified unchanged; `theseus-after-perseus-plateau.json` records all comparisons.

Perseus and Theseus now meet the operational plateau criterion against this field. Batch 26 trains Doreios, the weakest unchecked leader at 42.11% development-matrix share; Theseus is his hardest opponent at 34.75% Doreios share. Six leaders still need non-improving batches against this field. All eight new workers were verified live. CPU utilization during batch 25 was frequently below the 90% target, generally around 50–60%, with occasional periods above 99%; no other projects were modified.

## Doreios plateau against promoted Perseus

No batch-26 profile passed corrected confirmation. Two selected the incumbent; the six trained selections changed paired win share by -0.27, +1.41, -0.35, +1.88, +1.59, and +1.26 percentage points. The largest gain had a simultaneous 95% interval of -0.45 to +4.21 points. All 14 distinct confirmation samples contained 3,584 replay-verified games with matching paired seeds and balanced starting seats. The original accepted Doreios actor hash was verified unchanged; `doreios-after-perseus-plateau.json` records all comparisons.

Perseus, Theseus, and Doreios now meet the operational plateau criterion against this field. Batch 27 trains Nereon, the weakest unchecked leader. Five leaders still need non-improving batches against the same field. CPU utilization recovered from earlier below-target periods to sustained 97–99% through the later training segments and most confirmation, then dropped as workers finished; no other projects were modified.

## Nereon first promotion

All eight batch-27 profiles passed corrected confirmation. Candidate 8 selected `ppo-8` and had the largest paired improvement: 43.05% to 52.46%, +9.40 percentage points with a simultaneous 95% interval of +6.83 to +11.97 points. All 16 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and balanced starting seats. The promoted actor hash was verified against the latest-field manifest; `nereon-first-promotion.json` records every comparison.

This is the tenth accepted promotion. It clears the three prior plateau marks because the field changed. The controller is refreshing the development matrix before continuing Nereon. CPU utilization stayed approximately 97–100% throughout this batch apart from the transition after confirmation workers finished; no other projects were modified.

The refreshed 5,600-game development matrix was verified against all 28 result files and saved replay metadata, paired seats, seed identities, and the manifest hash. Nereon now has 52.39% mean share, with Thaleia the hardest opponent at 36.25%. Batch 28 continues from the promoted checkpoint; all eight migrations preserve action probabilities exactly. This development matrix reuses the fixed development seeds and is not an independent confirmation sample.

## Nereon plateau after first promotion

No batch-28 profile passed corrected confirmation. Four selected the incumbent. The trained selections changed paired win share by -0.01, -2.80, -2.06, and +0.92 percentage points; the largest gain had a simultaneous 95% interval of -1.44 to +3.28 points. All 12 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and paired starting seats. The promoted Nereon actor hash was verified unchanged; `nereon-first-plateau.json` records every comparison.

Nereon now meets the operational plateau criterion against the current field. Seven other leaders still require non-improving batches against this field. The controller continues with the weakest unchecked leader. CPU utilization remained approximately 95–99% during training and confirmation, apart from brief worker handoffs; no other projects were modified.

## Theseus plateau after Nereon promotion

No batch-29 profile passed corrected confirmation. Three selected the incumbent. The best trained selection, candidate 6 at `ppo-8`, improved paired share by 0.96 percentage points, with a simultaneous 95% interval of -1.36 to +3.29 points. All 13 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and paired starting seats. The accepted Theseus actor hash was verified unchanged; `theseus-after-nereon-plateau.json` records every comparison.

Nereon and Theseus now meet the operational plateau criterion against the current field. Six leaders remain. Batch 30 trains Doreios, the weakest unchecked leader, whose development share is 41.00%; Theseus is its hardest opponent at 34.75%. CPU utilization averaged above 96% through the final Theseus training and confirmation stages. No other projects were modified.

## Doreios first promotion

Batch 30 promoted candidate 1 at `ppo-3`, the only profile passing corrected confirmation: 39.51% to 42.13%, a paired improvement of 2.62 percentage points with a simultaneous 95% interval of +0.25 to +4.99 points. All 14 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and paired starting seats. The promoted actor hash was verified against the latest-field manifest; `doreios-first-promotion.json` records every comparison.

This is the eleventh accepted promotion. It clears the Nereon and Theseus plateau marks because the field changed. The controller continues Doreios in batch 31 after refreshing the development matrix. CPU utilization averaged approximately 97–98% through the final training and confirmation stages, with a brief drop while completed workers handed off to matrix evaluation. No other projects were modified.

The refreshed 5,600-game development matrix was verified against every result row and saved replay metadata, paired starting seats, seed identities, and the manifest hash. Doreios now has 41.86% mean share, with Theseus the hardest opponent at 36.25%. All eight batch-31 migrations preserve the promoted checkpoint action probabilities exactly. This matrix reuses fixed development seeds and is not an independent confirmation sample.

## Doreios plateau after first promotion

No batch-31 profile passed corrected confirmation. Two selected the incumbent. The best trained selection, candidate 8 at `ppo-4`, improved paired share by 1.44 percentage points, with a simultaneous 95% interval of -1.03 to +3.91 points. All 14 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and paired starting seats. The promoted Doreios actor hash was verified unchanged; `doreios-after-first-promotion-plateau.json` records every comparison.

Doreios now meets the operational plateau criterion against the current field. Seven other leaders still need non-improving batches against this field. Batch 32 trains Theseus, the weakest unchecked leader, whose development share is 40.32%; Thaleia is its hardest opponent at 19.50%. CPU utilization averaged approximately 97–98% through later training and confirmation, apart from worker handoffs. No other projects were modified.

## Theseus plateau after Doreios promotion

No batch-32 profile passed corrected confirmation. One selected the incumbent. The best trained selection, candidate 8 at `ppo-6`, improved paired share by 1.90 percentage points, with a simultaneous 95% interval of -0.39 to +4.18 points. All 15 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and paired starting seats. The accepted Theseus actor hash was verified unchanged; `theseus-after-doreios-plateau.json` records every comparison.

Doreios and Theseus now meet the operational plateau criterion against the current field. Six leaders remain. Batch 33 trains Perseus, the weakest unchecked leader, whose development share is 45.50%; Thaleia is its hardest opponent at 19.50%. CPU utilization remained approximately 97–99% during confirmation, briefly fell as workers finished, and returned above 98% when the next batch began. No other projects were modified.

## Perseus fourth promotion

Batch 33 promoted candidate 7 at `ppo-8`, the only profile passing corrected confirmation: a paired improvement of 2.76 percentage points, with a simultaneous 95% interval of +0.03 to +5.49 points. This is a narrow pass, not evidence of a large or precisely estimated gain. All 14 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and paired starting seats. The promoted actor hash was verified against the latest-field manifest; `perseus-fourth-promotion.json` records every comparison.

This is the twelfth accepted promotion. It clears the Doreios and Theseus plateau marks because the field changed. The controller refreshes the development matrix before continuing Perseus. CPU utilization remained approximately 95–99% through training and confirmation, with a brief decline as confirmation workers finished. No other projects were modified.

The refreshed 5,600-game development matrix was verified against all result rows and saved replay metadata, paired starting seats, seed identities, and the manifest hash. Perseus now has 47.93% mean share, with Thaleia its hardest opponent at 30.75%. Batch 34 continues from the promoted checkpoint. This matrix reuses fixed development seeds and is not an independent confirmation sample.
## Perseus fifth promotion

Batch 34 promoted candidate 2 at `ppo-7`: a paired improvement of 5.29 percentage points, with a simultaneous 95% interval of +2.63 to +7.95 points. Five profiles passed corrected confirmation. Candidates 2 and 8 tied for the largest paired improvement, and the scheduler selected candidate 2. All 15 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and paired starting seats. The promoted actor hash was verified against the latest-field manifest; `perseus-fifth-promotion.json` records every comparison.

This is the thirteenth accepted promotion. The controller continues Perseus in batch 35 from the promoted checkpoint; all eight leaders still require non-improving batches against the latest field. During batch 34, CPU utilization temporarily fell to approximately 25–33% while process scheduling priority dropped, then recovered to 95–99%. The processes remained live and continued making progress. Attempts to clear background scheduling on the controller and one worker did not immediately change priority; normal priority later returned. No other projects were modified. Utilization briefly dropped again as confirmation workers completed, then recovered above 90% during the next batch handoff.

The refreshed 5,600-game development matrix was verified against every result row and saved replay metadata, paired starting seats, seed identities, and the manifest hash. Perseus now has 53.82% mean share, with Thaleia its hardest opponent at 36.75%. All eight batch-35 migrations preserve the promoted checkpoint action probabilities exactly. This matrix reuses fixed development seeds and is not an independent confirmation sample.

## Perseus plateau after fifth promotion

No batch-35 profile passed corrected confirmation. Four selected the incumbent. The best trained selection, candidate 8 at `ppo-8`, improved paired share by 2.44 percentage points, with a simultaneous 95% interval of -0.17 to +5.05 points. All 12 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and paired starting seats. The accepted Perseus actor hash was verified unchanged; `perseus-fifth-promotion-plateau.json` records every comparison.

Perseus now meets the operational plateau criterion against the current field; seven other leaders still require non-improving batches. Batch 36 trains Theseus, the weakest unchecked leader, whose development share is 39.18%; Thaleia is its hardest opponent at 19.50%. CPU utilization stayed approximately 95–99% through training and confirmation, then briefly declined as confirmation workers finished. No other projects were modified. Failure to find a significant improvement is not proof of equivalence or a theoretical ceiling.

## Theseus plateau after Perseus fifth promotion

No batch-36 profile passed corrected confirmation. Three selected the incumbent. The best trained selection, candidate 2 at `ppo-6`, improved paired share by 0.57 percentage points, with a simultaneous 95% interval of -1.70 to +2.84 points. All 13 distinct confirmation samples contained 3,584 replay-verified games with matching seeds and paired starting seats. The accepted Theseus actor hash was verified unchanged; `theseus-after-perseus-fifth-promotion-plateau.json` records every comparison.

Perseus and Theseus now meet the operational plateau criterion against the current field; six other leaders still require non-improving batches. The controller proceeds to the weakest unchecked leader in batch 37. CPU utilization stayed approximately 95–99% through training and confirmation, with brief handoff fluctuations and a return above 99% as the next batch began. No other projects were modified.


## Doreios second promotion

Batch 37 promoted candidate 2 at `ppo-8`, improving fresh paired win share by 3.59 percentage points with a simultaneous 95% interval of +1.29 to +5.89 points. Candidate 3 also passed, at +3.04 points, but candidate 2 had the larger improvement. All 15 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent seed identities. The promoted actor hash matches the latest-field manifest. `doreios-second-promotion.json` records all eight comparisons.

This is the fourteenth accepted promotion. All plateau marks must be re-established against the updated field. The controller is refreshing the development matrix before continuing Doreios. All 64 training checkpoints passed archive integrity checks and all 64 screening sets passed replay verification. CPU utilization remained approximately 95–99% during the active batch, declining briefly as confirmation workers finished and matrix evaluation started. No other projects were modified.

The refreshed 5,600-game development matrix was verified against all result rows, saved replay metadata, paired seats, exact seed identities, and the manifest hash. Doreios now averages 44.96% share; Theseus remains its hardest opponent at 36.25%. All eight batch-38 migrations preserve the promoted checkpoint probabilities exactly. The matrix uses fixed development seeds and is not independent confirmation. CPU utilization returned to approximately 99% during batch 38.

## Doreios plateau after second promotion

No batch-38 profile passed corrected confirmation. Three selected the incumbent. The best trained selection, candidate 1 at `ppo-7`, changed paired share by -0.014 percentage points with a simultaneous 95% interval of -2.47 to +2.44 points. The screening leader, candidate 8 at `ppo-8`, did not confirm its preliminary improvement: fresh paired change was -0.40 points, interval -2.87 to +2.06. All 13 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent seed identities. The accepted actor hash was verified unchanged; `doreios-second-promotion-plateau.json` records all comparisons.

Doreios now meets the operational plateau criterion against the current field; seven leaders remain unchecked. Batch 39 trains Theseus, whose development share is 39.18%; Thaleia is its hardest opponent at 19.50%. All 64 checkpoints and screening sets were verified. CPU utilization stayed approximately 95–99% during the active batch, briefly declined as confirmation workers completed, and recovered to 98% during the next batch handoff. No other projects were modified. A failed improvement batch does not prove equivalence or a theoretical ceiling.

## Theseus plateau after Doreios second promotion

No batch-39 profile passed corrected confirmation. Three selected the incumbent. The best trained selection, candidate 5 at `ppo-8`, improved paired share by 0.78 percentage points with a simultaneous 95% interval of -1.55 to +3.11 points. The screening leader, candidate 8 at `ppo-7`, did not confirm its preliminary improvement: fresh paired change was -0.31 points, interval -2.60 to +1.99. All 13 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent seed identities. The accepted actor hash was verified unchanged; `theseus-after-doreios-second-promotion-plateau.json` records all comparisons.

Doreios and Theseus now meet the operational plateau criterion against the current field; six leaders remain unchecked. Batch 40 trains Achilles, whose development share is 44.00%; Thaleia is its hardest opponent at 32.75%. All 64 checkpoints and screening sets were verified. CPU utilization stayed approximately 95–99% during the active batch, with brief handoff fluctuations and a return to 99% as the next batch began. No other projects were modified. A failed improvement batch does not prove equivalence or a theoretical ceiling.

## Achilles second promotion

Batch 40 promoted candidate 7 at `ppo-8`, improving fresh paired win share by 3.32 percentage points with a simultaneous 95% interval of +1.15 to +5.49 points. Candidates 3 and 8 also passed, at +2.30 and +2.41 points. All 15 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. The promoted actor hash matches the latest-field manifest; `achilles-second-promotion.json` records all comparisons.

This is the fifteenth accepted promotion. All plateau marks must be re-established against the updated field. The controller is refreshing the development matrix before continuing Achilles. All 64 training checkpoints and screening sets were verified. CPU utilization remained approximately 95–99% during training and most confirmation, declining as workers finished before the matrix handoff. No other projects were modified.

The refreshed 5,600-game development matrix was verified against every result row, saved replay metadata, exact seed identities, paired seats, and manifest hash. Achilles now averages 48.00% share; Thaleia is its hardest opponent at 27.50%. All eight batch-41 migrations preserve the promoted checkpoint action probabilities exactly. This matrix uses fixed development seeds and is not independent confirmation. CPU utilization returned to approximately 99% as the next batch began.

## Achilles third promotion

Batch 41 promoted candidate 1 at `ppo-8`, improving fresh paired win share by 2.73 percentage points with a simultaneous 95% interval of +1.01 to +4.46 points. Candidates 2 and 5 also passed, at +1.97 and +1.42 points, with lower confidence bounds close to zero. All 16 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. The promoted actor hash matches the latest-field manifest; `achilles-third-promotion.json` records all comparisons.

This is the sixteenth accepted promotion. All plateau marks must be re-established against the updated field. The controller is refreshing the development matrix before continuing Achilles. All 64 training checkpoints and screening sets were verified. CPU utilization remained approximately 96–99% during training and most confirmation, declining as workers finished before the matrix handoff. No other projects were modified.

The refreshed 5,600-game development matrix was verified against every result row, saved replay metadata, exact seed identities, paired seats, and manifest hash. Achilles now averages 50.46% share; Thaleia is its hardest opponent at 31.50%. All eight batch-42 migrations preserve the promoted checkpoint action probabilities exactly. This matrix uses fixed development seeds and is not independent confirmation. CPU utilization returned to approximately 99% as the next batch began.

## Achilles plateau after third promotion

No batch-42 profile passed corrected confirmation. Four selected the incumbent. The best trained selection, candidate 3 at `ppo-8`, improved paired share by 0.66 percentage points with a simultaneous 95% interval of -0.84 to +2.15 points. All 12 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. The accepted actor hash was verified unchanged; `achilles-third-promotion-plateau.json` records all comparisons.

Achilles now meets the operational plateau criterion against the current field; seven leaders remain unchecked. All 64 checkpoints and screening sets were verified. CPU utilization remained approximately 96–99% during training and most confirmation, declining as workers completed before the next batch handoff. No other projects were modified. Failure to find significant improvement does not establish equivalence or a theoretical ceiling.

## Theseus plateau after Achilles third promotion

No batch-43 profile passed corrected confirmation. Two selected the incumbent. The best trained selection, candidate 5 at `ppo-4`, improved paired share by 1.26 percentage points with a simultaneous 95% interval of -0.75 to +3.26 points. All 14 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. The accepted Theseus actor hash was verified unchanged; `theseus-after-achilles-third-promotion-plateau.json` records all comparisons.

Achilles and Theseus now meet the operational plateau criterion against the current field; six leaders remain unchecked. Batch 44 trains Doreios, whose development share is 45.07%; Theseus is its hardest opponent at 36.25%. All 64 checkpoints and screening sets were verified. CPU utilization remained approximately 96–99% during training and most confirmation, declining briefly as workers finished before the next batch handoff. No other projects were modified. Failure to find significant improvement does not establish equivalence or a theoretical ceiling.

## Doreios plateau after Achilles third promotion

No batch-44 profile passed corrected confirmation. Four selected the incumbent. The best trained selection, candidate 8 at `ppo-7`, improved paired share by 0.35 percentage points with a simultaneous 95% interval of -1.98 to +2.68 points. The screening leader, candidate 3 at `ppo-8`, failed to confirm its preliminary +3.35-point gain: fresh paired change was -2.15 points, interval -4.59 to +0.29. All 12 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. The accepted Doreios actor hash was verified unchanged; `doreios-after-achilles-third-promotion-plateau.json` records all comparisons.

Achilles, Theseus, and Doreios now meet the operational plateau criterion against the current field; five leaders remain unchecked. Batch 45 trains Perseus, whose development share is 46.07%; Achilles is its hardest opponent at 17.00%. All 64 checkpoints and screening sets were verified. All eight batch-45 migrations preserve the accepted checkpoint action probabilities exactly. CPU utilization remained approximately 95–99% during the active batch and returned to 99.59% after the handoff. No other projects were modified. Failure to find significant improvement does not establish equivalence or a theoretical ceiling.

## Perseus sixth promotion

Batch 45 promoted candidate 5 at `ppo-8`, improving fresh paired win share by 18.18 percentage points with a simultaneous 95% interval of +15.17 to +21.19 points. Its confirmation share rose from 42.79% to 60.97%. All eight profiles passed corrected confirmation; candidate 5 had the largest gain. All 16 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. The promoted actor hash matches the latest-field manifest; `perseus-sixth-promotion.json` records all comparisons and the refreshed matrix.

This is the seventeenth accepted promotion. All plateau marks must be re-established against the updated field. All 64 training checkpoints and screening sets were verified. The refreshed 5,600-game development matrix was verified against every result row, saved replay metadata, exact seed identities, paired seats, and manifest hash. Perseus now averages 61.32% share, with Thaleia its hardest opponent at 31.75%. Its development matchup against Achilles changed from 17.00% to 100.00% across 200 games; this is a fixed-seed development result, not an independent estimate or guarantee.

Batch 46 continues Perseus from the promoted checkpoint; all eight migrations preserve its action probabilities exactly. CPU utilization remained approximately 96–99% during the active batch, briefly dropping during the confirmation-to-matrix handoff and returning above 97% afterward. No other projects were modified.

## Perseus seventh promotion

Batch 46 promoted candidate 8 at `ppo-6`, improving fresh paired win share by 2.89 percentage points with a simultaneous 95% interval of +0.64 to +5.14 points. Candidate 3 also passed (+2.37 points, interval +0.08 to +4.66); candidate 8 had the larger gain. The preliminary screening leader, candidate 5, did not pass corrected confirmation (+1.99 points, interval -0.26 to +4.25). All 13 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. The promoted actor hash matches the latest-field manifest; `perseus-seventh-promotion.json` records all comparisons.

This is the eighteenth accepted promotion. All plateau marks must be re-established against the updated field. All 64 training checkpoints and screening sets were verified. The refreshed 5,600-game development matrix was verified against all result rows, replay metadata, exact seed identities, paired seats, manifest hash, and controller state. Perseus averages 62.82%; its hardest matchup remains Thaleia at 34.25%. These fixed-seed development results are not independent estimates. Batch 47 continues Perseus from the promoted checkpoint. CPU utilization remained approximately 98–100% through training and most confirmation, declining as workers completed before matrix refresh. No other projects were modified.

## Perseus eighth promotion

Batch 47 promoted candidate 5 at `ppo-3`, improving fresh paired win share by 2.33 percentage points with a simultaneous 95% interval of +0.12 to +4.54 points. It was the only profile to pass corrected confirmation. The screening leader, candidate 1, did not confirm its preliminary +5.13-point gain: fresh paired change was +1.74 points, interval -0.78 to +4.26. Four profiles selected the incumbent. All 12 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. The promoted actor hash matches the latest-field manifest; `perseus-eighth-promotion.json` records all comparisons.

This is the nineteenth accepted promotion. All plateau marks must be re-established against the updated field. All 64 training checkpoints and screening sets were verified. The refreshed 5,600-game development matrix was verified against all result rows, replay metadata, exact seed identities, paired seats, manifest hash, and controller state. Perseus averages 63.64%; its hardest matchup remains Thaleia at 39.75%. These fixed-seed development results are not independent estimates. Batch 48 continues Perseus from the promoted checkpoint. CPU utilization remained approximately 95–100% through training and most confirmation, declining as workers completed before matrix refresh. No other projects were modified.
## Perseus plateau after eighth promotion

Batch 48 found no confirmed improvement. Seven profiles selected the incumbent; candidate 5 selected `ppo-5` after a +2.85-point screening improvement, but fresh paired confirmation changed win share by -0.11 percentage points (simultaneous 95% interval -2.34 to +2.12). All nine distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. Corrected gates were recomputed and the accepted Perseus actor hash remains unchanged. `perseus-eighth-promotion-plateau.json` records all comparisons.

All 64 training checkpoints and screening sets were verified before confirmation. This establishes one of eight required plateau marks for the current field, not evidence of equivalence or a theoretical ceiling. Batch 49 trains Achilles, the weakest remaining leader at 38.61% in the development matrix; its hardest matchup is Perseus (0% on that fixed sample). CPU utilization was about 99.5% at the new batch start. No other projects were modified.

## Achilles fourth promotion

Batch 49 promoted candidate 3 at `ppo-8`, improving fresh paired win share by 6.00 percentage points (simultaneous 95% interval +3.92 to +8.07). Candidate 1 also passed, at +5.19 points (interval +3.10 to +7.28). The selected candidate improved from 39.45% to 45.45% on its fresh confirmation set. All 14 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. Corrected gates were recomputed (floating-point intervals matched within 1e-14) and the promoted actor hash matches the latest-field manifest. `achilles-fourth-promotion.json` records all comparisons.

This is the twentieth accepted promotion. All 64 training checkpoints and screening sets were verified. All plateau marks reset; batch 50 continues Achilles from the promoted model. The refreshed 5,600-game development matrix was verified against every result and replay metadata record, exact seed identities, paired seats, manifest hash, and controller state. Achilles averages 45.43%, up from 38.61%; its matchup against Perseus rises from 0% to 48.5% on these fixed development seeds, while Thaleia remains its hardest opponent at 31.5%. These are development results, not independent estimates. All eight batch-50 checkpoint migrations preserve policy outputs exactly. Utilization remained approximately 98–100% through active training and most confirmation, briefly dropping as workers finished, then recovering to 98.38% at batch 50 start. No other projects were modified.

## Achilles fifth promotion

Batch 50 promoted candidate 1 at `ppo-2`, improving fresh paired win share by 1.79 percentage points (simultaneous 95% interval +0.25 to +3.32). It was the only profile to pass corrected confirmation. Screening leader candidate 8 did not confirm its +3.13-point preliminary gain: fresh paired change was -0.06 points, interval -1.89 to +1.78. All 16 distinct confirmation samples contained 3,584 replay-verified games with unique seeds, paired starting seats, and matching candidate/incumbent identities. Corrected gates were recomputed within floating-point tolerance and the promoted actor hash matches the latest-field manifest. `achilles-fifth-promotion.json` records all comparisons.

This is the twenty-first accepted promotion. All 64 training checkpoints and screening sets were verified. All plateau marks reset; batch 51 continues Achilles from the promoted model. The refreshed 5,600-game development matrix was verified against all result rows and replay metadata, exact seed identities, paired seats, manifest hash, and controller state. Achilles averages 47.75%, up from 45.43%; against Perseus it rises from 48.5% to 57%, and against its hardest opponent Thaleia from 31.5% to 37.5%. These fixed development results are not independent estimates. All eight batch-51 migrations preserve policy outputs exactly. Utilization stayed approximately 95–99% during active training and confirmation, briefly dropping during handoff, then reaching 100% at batch 51 start. No other projects were modified.


### Batch 51: Achilles plateau after fifth promotion

All eight profiles completed 2,097,152 training decisions and eight checkpoint screens. None passed fresh confirmation with the eight-comparison adjusted gate. The largest positive confirmation delta was candidate 4 (ppo-1): +0.837 percentage points, simultaneous 95% interval −0.889 to +2.563 points. Two profiles selected the incumbent. Verified all 14 distinct confirmation samples (3,584 games each), unique seeds, replay flags, paired starting seats, and candidate/incumbent seed identities. All 64 checkpoint archives and screen samples were verified during training. The batch 50 actor remains unchanged. This is a failed improvement batch, not proof of equivalence or a theoretical ceiling.

The controller advanced to batch 52, Theseus, with Achilles the only current plateau mark. Theseus has 39.18% development win share and 19.5% against its strongest opponent, Thaleia. Active CPU utilization at handoff was 99.46%. See `achilles-fifth-promotion-plateau.json`.

### Batch 52: Theseus plateau against the fifth Achilles promotion

All eight profiles completed 2,097,152 decisions and all 64 checkpoint archives and 896-game screens passed validation. All 14 distinct fresh confirmation samples passed checks for 3,584 unique replay-verified games, paired starting seats, and matching candidate/incumbent identities. No profile passed the eight-comparison adjusted gate. The largest positive delta was candidate 5 (ppo-7), +1.018 percentage points, simultaneous 95% interval −1.107 to +3.144 points. Two profiles selected the incumbent. Theseus remains unchanged; this failed improvement batch does not establish equivalence or a theoretical ceiling.

Batch 53 starts Doreios, whose current development share is 43.18%; its strongest opponent is Theseus (36.25% share against Theseus). Current plateau marks are Achilles and Theseus. CPU briefly fell to 89.46% as confirmation workers finished and returned to 97.6% with all eight new workers live. See `theseus-after-achilles-fifth-promotion-plateau.json`.

### Batch 53: Doreios plateau against the fifth Achilles promotion

All eight profiles completed 2,097,152 decisions. Verified all 64 checkpoint archives and screening samples, plus all 13 distinct 3,584-game fresh confirmation samples: unique seeds, replay flags, paired seats, and matching candidate/incumbent game identities. No candidate passed the eight-comparison adjusted gate; all five selected trained checkpoints had negative confirmation deltas. Candidate 5 (ppo-3) was closest to zero at −0.572 percentage points, simultaneous 95% interval −3.064 to +1.920 points. Three profiles selected the incumbent. The accepted batch 37 Doreios actor remains unchanged. A failed improvement batch does not establish equivalence or a theoretical ceiling.

The controller advanced to batch 54, Nereon, at 48.93% development share; its toughest opponent is Perseus (23.25% share). Current plateau marks are Achilles, Theseus and Doreios. Utilization fell as confirmation workers finished, then returned to 99.65% with eight new workers live. See `doreios-after-achilles-fifth-promotion-plateau.json`.

### Batch 54: Nereon plateau after Achilles’s fifth promotion

All eight candidates completed 2,097,152 decisions and eight screening checkpoints. None passed the Bonferroni-eight simultaneous 95% improvement gate; the batch-27 Nereon actor remains unchanged. Verified all 64 checkpoint archives/screens and all 13 distinct confirmation samples (3,584 games each), including replay verification, unique seeds, paired seats, and candidate/incumbent game identity. Corrected intervals were recomputed and matched the controller result. Full results: `nereon-after-achilles-fifth-promotion-plateau.json`.

The unchanged field now has plateau checks for Achilles, Theseus, Doreios, and Nereon. Batch 55 proceeds to Melia. CPU utilization remained approximately 99% during confirmation. A failed improvement gate is not evidence of equivalence or a theoretical ceiling.

### Batch 55: Melia second promotion

Candidate 1 checkpoint 8 passed fresh confirmation with a +4.4224 percentage-point gain (simultaneous 95% interval +1.9825 to +6.8624 points), increasing its confirmation win share from 50.2093% to 54.6317%. Four candidates passed the Bonferroni-eight gate; candidate 1 had the largest paired improvement and was promoted. This is the 22nd accepted promotion overall.

Verified all 64 checkpoint archives/screens and all 14 distinct confirmation samples of 3,584 games, including unique seeds, replay verification, paired seats, and candidate/incumbent identity. Recomputed corrected gates and verified the selected actor hash against the accepted manifest. Full results: `melia-second-promotion.json`. The 5,600-game development matrix refresh is verified: all 28 pairs, replay metadata, seed identities, paired seats, manifest hash, and computed shares match the controller. These fixed development seeds are not an independent estimate. All prior plateau checks must be repeated against the changed field. CPU was approximately 98–99% during active confirmation and declined as workers finished.

### Batch 56: Melia plateau after second promotion

All eight profiles completed 2,097,152 decisions and eight checkpoint screens. All 64 checkpoint archives/screens were verified during training. Verified all 13 distinct fresh confirmation samples of 3,584 games each: unique seeds, replay flags, paired seats, and matching candidate/incumbent identities. Recomputed all eight corrected gates; none passed. Candidate 8 (ppo-7) had the largest paired gain, +2.023 percentage points, with simultaneous 95% interval −0.243 to +4.289 points. The batch 55 Melia actor remains unchanged. This failed improvement batch does not establish equivalence or a theoretical ceiling. Full results: `melia-second-promotion-plateau.json`.

Batch 57 continues with Theseus, the weakest leader at 39.61% development share; its strongest opponent is Thaleia (19.5% share against her). Melia is the sole current plateau mark. CPU fell as confirmation workers finished and returned to 99.7% with all eight new workers live.

### Batch 57: Theseus plateau after Melia’s second promotion

All eight profiles completed 2,097,152 decisions. Verified all 64 checkpoint archives/screens and all 13 distinct fresh confirmation samples of 3,584 games each, including unique seeds, replay flags, paired seats, and matching candidate/incumbent identities. Recomputed the eight corrected gates; none passed. Candidate 2 (ppo-7) had the largest fresh paired gain, +1.130 percentage points, simultaneous 95% interval −0.663 to +2.923 points. The screening leader, candidate 5, confirmed at −0.544 points. The accepted batch 4 Theseus actor remains unchanged. This failed improvement batch does not establish equivalence or a theoretical ceiling. See `theseus-after-melia-second-promotion-plateau.json`.

The controller advanced to batch 58; plateau checks now cover Melia and Theseus against the current field. CPU remained approximately 99% during active confirmation, and was 98.13% at the new batch handoff.

### Batch 58: Doreios plateau after Melia’s second promotion

All eight profiles completed 2,097,152 decisions. Verified all 64 checkpoint archives/screens and all 12 distinct fresh confirmation samples of 3,584 games each, including unique seeds, replay flags, paired seats, and matching candidate/incumbent identities. Recomputed all eight corrected gates; none passed. Candidates 6 and 8 tied for the largest fresh paired gain at +0.391 percentage points; their simultaneous 95% intervals were −2.076 to +2.857 and −2.017 to +2.798 points respectively. The screening leader, candidate 2, confirmed at −2.679 points (interval −4.809 to −0.548). The accepted batch 37 Doreios actor remains unchanged. This failed improvement batch does not establish equivalence or a theoretical ceiling. See `doreios-after-melia-second-promotion-plateau.json`.

The controller advanced to batch 59, Achilles. Plateau checks now cover Melia, Theseus, and Doreios against the current field. CPU fell to 83.8% as confirmation workers finished, then returned to 97.84% with all eight new workers live.

### Batch 59: Achilles plateau after Melia’s second promotion

All eight profiles completed 2,097,152 decisions. All 64 checkpoint archives/screens were verified during training. Verified all 14 distinct fresh confirmation samples of 3,584 games each, including unique seeds, replay flags, paired seats, and candidate/incumbent game identity. Recomputed all eight corrected gates; none passed. The best trained candidate was candidate 1 (ppo-4), +0.516 percentage points, simultaneous 95% interval -1.334 to +2.367 points. The accepted batch 50 Achilles actor remains unchanged. This failed improvement batch does not establish equivalence or a theoretical ceiling. See `achilles-after-melia-second-promotion-plateau.json`.

The controller advanced to batch 60, Nereon. Current plateau checks cover Melia, Theseus, Doreios, and Achilles. Nereon’s development share is 48.93%, with Perseus its strongest opponent (23.25% share). Reported CPU utilization at handoff was 99.7%.

### Batch 60: Nereon plateau after Melia’s second promotion

All eight profiles completed 2,097,152 decisions. All 64 checkpoint archives/screens were verified during training. Verified all 15 distinct fresh confirmation samples of 3,584 games each, including unique seeds, replay flags, paired seats, and candidate/incumbent game identity. Recomputed all eight corrected gates; none passed. Candidate 5 (ppo-5) had the best confirmation gain, +0.698 percentage points, simultaneous 95% interval −1.190 to +2.585 points. The screening leader, candidate 2 (ppo-3), confirmed at −1.953 points, interval −4.240 to +0.333. The accepted batch 27 Nereon actor remains unchanged. This failed improvement batch does not establish equivalence or a theoretical ceiling. See `nereon-after-melia-second-promotion-plateau.json`.

The controller advanced to batch 61, Echo. Plateau checks now cover Melia, Theseus, Doreios, Achilles, and Nereon against the current field. Echo’s development share is 51.36%; its strongest opponent is Nereon (40.25% share). CPU was approximately 99% throughout active confirmation and 95.69% at handoff.

### Batch 61: Echo plateau after Melia’s second promotion

All eight profiles completed 2,097,152 decisions. All 64 checkpoint archives/screens were verified during training. Verified all 13 distinct fresh confirmation samples of 3,584 games each, including unique seeds, replay flags, paired seats, and candidate/incumbent game identity. Recomputed all eight corrected gates; none passed. Candidate 2 (ppo-8) had the best confirmation gain, +1.186 percentage points, simultaneous 95% interval -1.568 to +3.939 points. The accepted batch 15 Echo actor remains unchanged. This failed improvement batch does not establish equivalence or a theoretical ceiling. See `echo-after-melia-second-promotion-plateau.json`.

The controller advanced to batch 62, Perseus. Plateau checks now cover Melia, Theseus, Doreios, Achilles, Nereon, and Echo against the current field. Perseus’s development share is 54.14%; its strongest opponent is Thaleia (39.75% share). CPU fell briefly to 21.83% as workers exited, then returned to 100% as the new batch began.

## Stalemate-loss continuation (December 2)

Current work continues under the user-approved [stalemate-loss policy](stalemate-loss-policy.md). The active run directory is `balance-diagnostics/pile43-plateau-league-20261129/stalemate-loss-v1/`. Earlier batch-62 records remain preserved and are not a completed result.
