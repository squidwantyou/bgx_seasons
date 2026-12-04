# Console Host Integration

The console uses the existing plugin option, action, view and replay contracts.
No production host API, persistence schema or chat/lobby implementation changes
are required.

`console-host-tests.patch` applies to boardgamex `7b9fe72`:

- Replace the obsolete assertion that Seasons has exactly two room options.
- Add one real in-memory SQLite integration test covering console edits,
  public card-name logs, independent card instances, undo frame pruning and
  read-only replay perspective projection.
- Normalize the SSR smoke loader's filesystem URL on Windows and use the
  migrated Seasons protocol export; its semantic assertions, sample count
  and default 6ms budget remain unchanged.

Apply in the host repository, after updating its Seasons workspace dependency:

```bash
git apply --check bgx_seasons/docs/integration/console-host-tests.patch
git apply bgx_seasons/docs/integration/console-host-tests.patch
pnpm install
pnpm --filter @bgx/protocol build
pnpm --filter @bgx/game-kit build
pnpm --filter @bgx/seasons build
pnpm --filter @bgx/server test
pnpm --filter @bgx/web build
pnpm --filter @bgx/web smoke
```

The plugin now declares its restored asset-audit tooling and Vite client types.
Update the host lockfile with its normal package-manager workflow before using
`--frozen-lockfile`. There is no plugin-to-host source mirror to regenerate.
