# `@usebacklit/test-workerd`

Runs the Japa suite of a server package inside `workerd`, the runtime of Cloudflare Workers. It is private, and it is not published.

Run `test-workerd` in a package folder. It:

1. Writes a test entry that loads each file of `tests/**/*.spec.ts`, except the files that `--exclude` matches, into `node_modules/.cache/test-workerd/`.
2. Bundles the entry with `wrangler deploy --dry-run --outdir`.
3. Runs the bundle with `workerd test`. The Worker has no compatibility flags, and its compatibility date is the newest date that the installed `workerd` supports, capped at the current date. This is the default compatibility of a new Worker.

The command exits with code 0 if all tests pass. It exits with a nonzero code if a test fails, including when a test calls an API that workerd does not support.

A package uses it as a dev dependency (`workspace:*`), with the script `"test:workerd": "test-workerd"`.

`--exclude <glob>` leaves out the test files that match the glob, relative to the package folder. Give it once for each glob. A package uses it for the tests of a framework that does not run in `workerd`, such as `"test:workerd": "test-workerd --exclude 'tests/adonisjs/**'"`.
