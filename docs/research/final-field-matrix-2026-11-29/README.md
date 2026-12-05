# Final full-field model matrix

Fresh audit of the accepted field after four complete six-hour league rounds. Partial round-five checkpoints are excluded. This is a research evaluation, not a deployment.

28,000 games: 28 unordered leader pairings × 1,000 games, using 500 fresh seeds each with both starting seats. All games independently reconstructed and checked for identity, equal turns, complete standings, and outcomes. No games excluded. Both players use the exact browser-compatible actor implementation, including the Deploy queue observations.

[Full matrix and matchup confidence intervals](REPORT.md).

## Frozen checkpoints

| Leader | Selected checkpoint |
|---|---|
| Echo | round-003 / echo / ppo-5.zip |
| Thaleia | round-004 / thaleia / ppo-6.zip |
| Nereon | round-001 / nereon / ppo-8.zip |
| Melia | round-002 / melia / ppo-7.zip |
| Doreios | round-002 / doreios / ppo-4.zip |
| Theseus | round-001 / theseus / ppo-4.zip |
| Achilles | round-004 / achilles / ppo-8.zip |
| Perseus | round-004 / perseus / ppo-5.zip |

## Reproduction

```sh
nix develop /tmp/pantheon-design-nix --command bun scripts/rl/expansion/matrix.ts \
  balance-diagnostics/final-field-matrix-20261129/field.json \
  balance-diagnostics/final-field-matrix-20261129/games \
  1000 16 final-field-stillness-audit-20261129-v1
nix develop /tmp/pantheon-design-nix --command bun scripts/rl/expansion/audit_matrix.ts \
  balance-diagnostics/final-field-matrix-20261129/games 16
nix develop /tmp/pantheon-design-nix --command python scripts/rl/expansion/report_matrix.py \
  balance-diagnostics/final-field-matrix-20261129/games
```

Protocol and field files preserve source/actor hashes and exact seed prefix. Complete compressed replay records remain in the local output directory. The Nix directory is the existing exact project flake/lock copy.

The matrix runner passed a separate 112-game smoke test and independent replay audit before the full run. Typechecking passed with zero errors/warnings. CPU samples during the full matrix showed zero idle time. No new training was started, and the deployed preview was not changed.
