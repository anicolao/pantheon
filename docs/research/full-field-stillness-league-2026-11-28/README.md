# Six-hour full-field Stillness league

User authorization: train the entire field under the new rules for 3–6 hours, keep making progress until they return, save useful checkpoints, and aim for full host CPU utilization. No deployment is authorized by this training request.

## Starting point

Use the exact eight deployed actors from `src/lib/bots/models/expansion/provenance.json`, including Perseus's 52.5949% confirmation checkpoint. The rules are independent FIFO Deploy with Action/Treasure repetitions and Territory draws; Perseus triggers Bind 2; Stillness costs 2 Coins plus Worship and pays bound VP (1/3/6), with favoured Bind 2 summing both payments. No engine rules change during this study.

The baseline actors, checkpoints and legacy bootstrap actors are copied into the output directory. Every shipped actor is checked against its recorded hash. Protocol source hashes prevent mixed-rule training after an edit.

## Repeated rounds

All eight leaders train against the same frozen field for each round. Each gets 4,194,304 decisions with eight checkpoints, one every 524,288 decisions. Checkpoints are selected on 896 screening games and confirmed against their incumbent on 3,584 separate matched games. Only a positive paired 95% lower bound promotes a candidate. Promotions are applied together for the next round, preserving rejected incumbents and every candidate checkpoint.

Rounds cycle through standard optimization, higher exploration with a smaller learning rate, and an intermediate exploration profile. Training and selection prefixes are new for every round and leader. Architecture, observation encoding, and reward remain unchanged. Monitoring matrices contain all 28 unordered matchups, 256 games each, balanced across seats, using the same monitoring seeds across rounds. These matrices are development monitoring rather than an untouched final audit. They describe the field at the start of that round, not the newly promoted field at its end.

Initial concurrency: eight independent jobs, each training with eight environment workers. Vacant job slots run the planned matrix evaluations (four workers each). Measured initial host CPU utilization: 99.4–99.8%, with no additional swap-ins or swap-outs during sampling. Other projects were left untouched. Worker count is configurable via the output directory's `concurrency.json`; changing it only changes job scheduling, not an in-flight training run's workers or seeds.

## Time budget and recovery

Output: `balance-diagnostics/full-field-stillness-league-20261128/`.
Log: `/tmp/pantheon-full-field-stillness-league.log`.
Start: 2026-11-29 00:04:52 UTC (Nov 28 evening in Toronto).
Training deadline: **2026-11-29 06:04:52 UTC** (about 01:05 Toronto).

The controller repeatedly trains full rounds until the six-hour deadline or a `STOP` marker in the output directory. During training, the callback checks that deadline/marker on each step and saves a reloadable partial checkpoint before stopping. An already-running evaluation finishes rather than dropping games; shutdown may therefore take a few extra minutes. No unconfirmed partial checkpoint is promoted.

`status.json` records the round, active process IDs, completed leaders and time remaining. `round-history.json` stores completed round outcomes and rankings. `latest-field.json` contains the most recent accepted field. Each round retains its initial field, checkpoints, evaluations, paired comparisons, selected field and matrix rows. Partial rounds retain completed confirmed promotions; unfinished leaders retain their prior accepted model. Failures are recorded in `failure.json` and request checkpointed stops for the controller's own children.

Resume with `--resume` uses the original deadline and verifies source hashes; it does not grant a fresh six hours. Completed jobs are reused. An interrupted unfinished job directory is preserved and its replacement starts from the accepted incumbent. No model or rules are deployed automatically.

```sh
nix develop /tmp/pantheon-design-nix#rl --command python scripts/rl/expansion/timed_league.py \
  --output balance-diagnostics/full-field-stillness-league-20261128 \
  --hours 6 --jobs 8
```

The Nix directory is the existing exact flake/lock copy, avoiding a copy of large research artifacts into the Nix store.

## Validation

Python compilation and repository typechecking passed. A real tiny training smoke run hit its deadline after 6,599 decisions, wrote `ppo-1.zip`, and successfully reloaded that checkpoint with SB3. Its samples are not part of this study. All eight full-field jobs started from their snapshotted deployed checkpoints.
