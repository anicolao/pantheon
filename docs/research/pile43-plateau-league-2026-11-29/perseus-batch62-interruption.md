# Perseus batch 62: nonterminating evaluation game

The batch is interrupted, not a plateau result. The accepted field and development matrix remain unchanged from batch 55. The controller and all eight candidate worker processes have exited.

Candidate 4, checkpoint `ppo-5`, exceeded the evaluation guard on seed `pile43-plateau-20261129:batch-62:candidate-3:eval:screen:70`, against Echo. The original event stream is preserved in `perseus-batch62-stalled-game.json.gz`.

Replaying all 5,005 events through the batch's frozen production reducer succeeds. At the guard, each player has completed 476 turns. Neither player owns any Treasure or Territory. Perseus owns only three Ariadne’s Threads and one Seed Keeper; Echo owns only Temple of Zeus. Those cards can seek Treasures, trash cards, add Actions/Worship, or echo those effects; none can produce money or gain a card from the supply. Both available worships cost money. Obol and Hamlet are empty; every remaining supply card costs money. Four Acropolis remain, and only two piles are empty. Consequently no legal continuation can change supply or satisfy the normal end condition. This is a genuine reachable stalemate, not an insufficient time allowance.

The last purchase was event index 832 (zero-based); 834 turn endings followed it without another purchase. Raising the action guard cannot fix this game. The midgame `standings()` function reports both players tied on zero VP, but the engine has not declared the game finished; that is not an evaluation outcome.

All eight workers saved checkpoint 5. Candidate 7 was stopped partway through that segment (1,309,928 total decisions); the others reached 1,310,720. Its checkpoint must not be treated as a full segment. Candidate 4's status file is stale because its bridge failed during screening. Existing checkpoint and evaluation files are preserved. No replacement seeds, excluded games, invented losses/draws, or promotions have been introduced.

Pending study decision: disqualify checkpoints that produce stalemates, or adopt an explicit game-level stalemate rule. Either needs a documented protocol amendment before this interrupted batch can be interpreted. There is no evidence yet that this batch satisfies the statistical plateau criterion.

Original trajectory SHA-256: `8892ea550774d2d016a5501a2521aca80587adb366db9a7af0d8d1cfa4cd2622`.

## Checkpoint integrity audit

All 48 checkpoint archives passed ZIP integrity verification; their SHA-256 hashes and stored decision counts are recorded in `perseus-batch62-recovery-inventory.json`. All 46 completed screening files contain 896 distinct seed rows with successful replay verification (41,216 game records). Six profiles completed checkpoint-5 screening. Candidate 4 failed that screen; candidate 7 did not reach it. All eight have complete checkpoint-4 archives and screens. No checkpoint-6 archives exist. This verifies recoverability of saved models and completed evaluations, not exact continuation of unsaved environment or random-generator state.
