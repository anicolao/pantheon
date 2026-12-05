# Stalemate loss policy, approved December 2, 2026

The user requested that a stalemate count as a loss for the model being trained. Proven economic stalemates now terminate the research episode with reward -1 and win share 0. No score-margin shaping is applied to this penalty. The same adjudication applies to training, candidate screens, and incumbent/candidate confirmations. The production game rules and reducer are unchanged.

The proof is conservative: no unresolved effects or pending normal ending, no coins, no available free supply or free worship, and no owned card or leader effect capable of creating money or gaining cards. Unknown effects and games that merely exceed the action guard still fail loudly. The proof examines all zones, including opponent cards available to Echo. Stalemates are explicitly flagged, counted in summaries, and saved as replay trajectories with content-dependent filenames. Neither participant is marked as an in-game winner. In matrix summaries both sides receive zero rather than awarding a fictitious win to the column player; matrix entries therefore need not sum to 100% if stalemates occur.

The original failing checkpoint and exact seed reproduce the original event prefix and now terminate after Perseus completes turn 61, with reward -1, share 0, and a verified replay. See `stalemate-loss-reproduction.json` and its compressed trajectory. No games are removed or replacement seeds substituted.

## Recovery

Original batch 62, its 48 checkpoint archives, and all completed screens remain intact. The revised continuation lives in `balance-diagnostics/pile43-plateau-league-20261129/stalemate-loss-v1/`, with an immutable source snapshot in `source/`. It retains the accepted batch-55 field and historical results, restarts all eight batch-62 profiles from their accepted Perseus checkpoint, and uses the original batch/profile seed prefixes. The interrupted batch is not a plateau or promotion. Existing plateau marks are cleared because the scoring protocol changed; all leaders must qualify under the amended protocol. Original source-v2 and original protocol/state files remain unchanged.

Validation: three replay-based regression tests (49 assertions), four statistical/matrix protocol unit tests, and Svelte/TypeScript checking with zero errors or warnings. Recovery-possibility tests ensure money, gain cards, Nereon’s trigger, free supply, unresolved effects, and pending normal endings prevent false adjudication.
