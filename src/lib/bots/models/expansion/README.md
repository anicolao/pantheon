# Eight-house playtest models

These eight actors are exact exports of the final 4-Acropolis/3-Action league field.
See `docs/research/pile43-final-2026-12-04/README.md` for the matrix, statistical limits, and recoverable PPO checkpoints. `provenance.json` records the selected field and actor hashes.

Training and browser workers share the observation/action and Deploy-queue schemas. Inference uses deterministic masked argmax without a planner or hidden opponent hands/deck order.

Create an online table at `/play/?expansion=1`, then use Invite friends → Invite bot. Shared-screen play is at `/expansion/tabletop/`. Heads-up strength is measured; three/four-player games remain playtest-only.
