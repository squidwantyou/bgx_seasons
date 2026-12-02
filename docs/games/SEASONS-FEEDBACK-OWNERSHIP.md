# Seasons Feedback Ownership

The only current Seasons feedback documents are on `bgx_seasons/main`:

- `docs/games/seasons-feedback.md`: original exported player feedback.
- `docs/games/seasons-feedback-triage.md`: current status and clearly separated history.

`TO_DS.md` is also maintained on `main` (identically in both repositories).
`Angel-develop` delivers accepted code and resources; it must not retain stale
copies of these three documents. Select `main` when reviewing the handoff or ledger.
The host repository must not recreate either Seasons feedback document.

All 63 original entries through #68 were moved from `boardgamex 25ec7db`
without rewriting player input. The database remains in the host; document
ownership does not move it or affect feedback submission.

Set `SEASONS_REPO` to a Seasons checkout on `main` (normally the submodule).
`export-seasons-feedback.mjs` validates repository identity and rejects host
output paths. `sync-feedback.sh` commits each game's raw feedback only in its
own repository, on `main`; it refuses dirty feedback and development branches.
Review and commit triage manually. No automatic checkout, rebase or force-push.

Before enabling the revised cron, initialize the Seasons checkout on `main`,
configure push credentials for both repositories, and integrate the exporter,
sync and mirror scripts together. The mirror excludes both Seasons documents
from copying, pruning and drift checks. Script tests do not prove the production
cron has been switched; the deployment owner must confirm an actual export/push.
