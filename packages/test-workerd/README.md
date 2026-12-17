# `@usebacklit/test-workerd`

This private package runs a server package’s Japa tests in `workerd`, the Cloudflare Workers runtime.

Run `test-workerd` from the package directory. The command performs three steps.

1. Generate an entry file in `node_modules/.cache/test-workerd/` that imports the tests matching `tests/**/*.spec.ts` after exclusions.
2. Bundle the entry with `wrangler deploy --dry-run --outdir`.
3. Run the bundle with `workerd test` without compatibility flags. The compatibility date is the latest date the installed version of `workerd` supports, capped at today’s date.

The command exits with code 0 if all tests pass. It exits with a nonzero code if a test fails, including when a test calls an API that workerd does not support.

Add `@usebacklit/test-workerd` as a dev dependency with version `workspace:*` and define the script `"test:workerd": "test-workerd"`.

Use `--exclude <glob>` to skip tests that depend on unsupported frameworks. Patterns are relative to the package directory. Repeat the flag for each pattern. For example, `test-workerd --exclude 'tests/adonisjs/**'` skips AdonisJS tests.
