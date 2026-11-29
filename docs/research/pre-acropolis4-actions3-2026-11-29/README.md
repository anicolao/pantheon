# Pre-pile-size-change model checkpoint

Git tag: `models/pre-acropolis4-actions3-20261129`.

`models.tar.gz` contains all eight final accepted actor JSON files and trainable PPO checkpoints, the legacy bootstrap field, checksums, and a portable field manifest. Melia is the accepted draw-one/discard-one ppo-8 model; `original-melia.*` additionally preserves the pre-nerf model. The other seven models are from the completed full-field league. These are the models used in the quantity sweeps.

The code at this tag still has the prior production rules and deployed models. The archived experimental Melia expects draw one, then mandatory discard one; her training used 3 Acropolis/player and 4 copies of each market Action/player. The next rules commit changes those quantities to 4 and 3 respectively. No deployment is implied by this archive.

To recover: extract the archive; verify every file against `models/checksums.json`; resolve actor/checkpoint paths in `field.json` and actor paths in `legacy-field.json` relative to the extracted `models` directory; resolve `baseField` there too. Load checkpoint ZIPs with the pinned flake RL environment.
