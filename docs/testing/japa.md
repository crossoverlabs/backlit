---
description: Read when authoring or editing tests for a Backlit server package (`foundation`, `sdk`). Covers the Japa setup, lifecycle hooks, datasets, assertions on thrown errors, and type-level assertions on the public API.
---

# Testing: Japa

## Contents

Read when authoring or editing tests for a Backlit server package.

- Bootstrapping the Japa test runner (`bin/test.ts`, plugins)
- Asserting on thrown errors and rejected promises
- Parameterizing a test across many rows with datasets
- Lifecycle hooks: per-test vs per-group, cleanup-from-setup
- Filtering, tagging, skipping, pinning, retrying tests
- Async patterns beyond `async/await` (event-driven, callbacks)
- Organizing test setup with scenario helpers
- Reusable test resources via `test.macro` and `getActiveTest`
- Working with the file-system plugin for file I/O tests
- Asserting on the TypeScript types of the public API

## Recommended Defaults

- Tests run sequentially in one long-lived process. No parallel execution.
- Tests must be order-independent and restore any mutated state before exit. Anything a test changes, the test must clean up.
- Run tests with `node bin/test.ts` from the package folder.
- Run the same tests on Bun with `pnpm test:bun`, and inside `workerd`, the runtime of Cloudflare Workers, with `pnpm test:workerd`. CI runs each one. A server package with tests has the scripts `"test:bun": "bun bin/test.ts"` and `"test:workerd": "test-workerd"`, and `@usebacklit/test-workerd` as a dev dependency.
- The tests of a framework adapter run only on the runtimes that its framework supports. They live in `tests/<framework>/`. `bin/test.ts` leaves them out on Bun with the Japa option `exclude`, and the script `test:workerd` leaves them out of `workerd` with `test-workerd --exclude 'tests/<framework>/**'`. For example, the AdonisJS tests of `sdk` run only on Node.js.
- In `workerd`, a test has no file system and no child process. `test-workerd` registers only `assert()` and `expectTypeOf()`, and ignores `bin/test.ts`. A new plugin in `bin/test.ts` needs the same change in `packages/test-workerd`.
- Filter by file or folder with `--files="builders/table"` — matches by suffix, so a folder name narrows scope without a glob.
- Filter by title with `--tests="<exact title>"` or by group with `--groups="<exact title>"`. Both require an exact match.
- Filter by tag with `--tags="@tag"`. Negate with `--tags="~@slow"`. Require every tag with `--tags="@a,@b" --match-all`.
- Re-run only the last failed tests with `--failed`.
- Stop on the first failure with `--bail`.
- If the test process does not exit after the suite finishes, pass `--force-exit` (`node bin/test.ts --force-exit`). The hang means an open handle survived the run — an unstopped timer, an open socket, a long-lived listener — and `--force-exit` kills the process so CI does not stall. It is a workaround; the open handle is still there to find.
- Configure the runner in `bin/test.ts` with `configure({ files, plugins })`. Tests live in `tests/**/*.spec.ts`. Register `assert()` from `@japa/assert` and `expectTypeOf()` from `@japa/expect-type`.
- Pick hook scope by how often the side effect must repeat:
  - `group.each.setup(fn)` / `group.each.teardown(fn)` run before/after every test in the group. Use for per-test resets.
  - `group.setup(fn)` / `group.teardown(fn)` run once per group. Use for expensive group-wide prep every test reuses.
- Return a cleanup function from `setup` instead of writing a separate `teardown` — Japa pairs the cleanup with its own setup, so a failed earlier setup never runs an orphaned teardown.
- Skip a test with `.skip(condition, 'reason?')`. Pass a boolean for static skips and a `() => boolPromise` callback for runtime checks.
- Tag tests with `.tags(['@slow'])` so `--tags="@slow"` and `--tags="~@slow"` can include or exclude them.
- Mark a known-failing regression with `.fails('reason')` — Japa fails the test if it stops throwing, so the bug ticket auto-closes when the fix lands.
- Retry a flaky external-dependent test with `.retry(n)`. Use only when the flake is in the dependency, not the code under test.
- Pin tests with `.pin()` during local debug — Japa runs only pinned tests when any exist. List them with `node bin/test.ts --list-pinned`.
- Disable the per-test timeout for a single long-running case with `.disableTimeout()`. Extend it mid-run with `ctx.test.resetTimeout(ms)`.
- Assert thrown errors with `assert.throws` (sync) and `assert.rejects` (async). For a test whose entire purpose is verifying the throw, chain `.throws('msg' | /regex/)` on the test builder instead of try/catch.
- Parameterize a test across rows with `test('...').with([...]).run((ctx, row) => {...})`. Use the chained `.with(dataset).run(fn)` form so TypeScript infers the row type. Reference fields in the title with `{field}`, `{$self}`, `{$i}`.
- Group setup that describes a meaningful situation into a scenario helper under `tests/helpers/`, grouped by domain:
  - Name the situation the helper guarantees, not the values it creates.
  - Extract for meaning. A helper can serve one test.
  - Guarantee what the name promises. Keep related values consistent.
  - Before writing setup, look for an existing helper for that situation and use it.
  - Build on smaller helpers.
  - Accept one options object for values the test chooses. Return the named values the caller needs.
  - Keep different situations distinct: write a second helper, not an option on the first one.
  - Keep simple setup simple: do not write a helper that only forwards one call.
- Put shared test helpers in `tests/helpers.ts` (or grouped under `tests/helpers/`). Import from there. Never declare helpers at the top of a test file.
- A test file has only imports and tests at its top level. Setup that one test uses lives inside the body of that test.

## Valid Alternatives

- Add the `fileSystem()` plugin from `@japa/file-system` when tests read or write files. Test context exposes `fs` for `fs.create(path, contents)`, `fs.contents(path)`, `fs.cleanup()` and assertions like `assert.fileExists(path)`, `assert.fileContains(path, substring)`. Files auto-clean per test.
- Assert on the types of the public API with `expectTypeOf<X>().toEqualTypeOf<Y>()` inside a test body. The types of the public API are part of what the package ships, and a regression silently breaks consumers.
- Use `freezeTime(date)` or `timeTravel('<n> days')` from `@japa/runner` for time-dependent flows. Both auto-restore. Affect `Date` only, not timers.
- Wrap a reusable create-resource-with-cleanup pattern in `test.macro(...)` when several tests share the same setup→cleanup pair and need to pass arguments. Plain helpers stay fine when no cleanup is needed.
- For an argument-less helper that still needs per-test cleanup, call `getActiveTest()` inside the helper and register `test.cleanup(...)`. Same effect as `test.macro` but reads as a normal function call.
- Use the `(ctx, done) => {...}` signature with `.waitForDone()` when the code under test fires a Node event or invokes a callback. Otherwise promisify with `node:util.promisify`, `node:timers/promises.setTimeout`, `p-event`, or `get-stream` and stay on `async/await`.

## Avoid By Default

- Do not register Sinon, Jest mocks, or other generic mocking libraries.

## Invalid Patterns

- Do not assume parallel-runner isolation — tests run sequentially. Restore each state change before the test ends.
- Do not mutate module-scope variables without restoring at scope exit — the next test sees the leak.
- Do not subscribe to a Node event or pass a callback inside a plain `async` test without `.waitForDone()` — the test resolves before the listener fires and the assertion is silently skipped. Either await a promise, or use the `(ctx, done) => {...}` + `.waitForDone()` form.
- Do not hand-roll a `for` loop to run the same test against many inputs — use `.with(rows).run(fn)` so Japa reports each row as its own pass/fail.

## Recipes

### Parameterized test with a dataset

```ts title="tests/url.spec.ts"
import { test } from '@japa/runner'

test('rejects invalid url "{url}"')
  .with([{ url: 'no-scheme' }, { url: 'http://' }, { url: '://example.com' }])
  .run(({ assert }, { url }) => {
    assert.throws(() => new URL(url))
  })
```

### Assert a rejected promise

```ts title="tests/files.spec.ts"
import { test } from '@japa/runner'
import { readFile } from 'node:fs/promises'

test('rejects a missing file', async ({ assert }) => {
  await assert.rejects(() => readFile('missing.txt'), /ENOENT/)
})
```

### Test whose purpose is the throw

```ts title="tests/json.spec.ts"
import { test } from '@japa/runner'

test('throws on malformed JSON', () => {
  JSON.parse('{')
}).throws(/JSON/)
```

### Group-once setup with a cleanup function

Use `group.setup` when the prep is expensive and every test in the group can share the result. Return the cleanup function instead of a separate `teardown` so a failed setup never runs an orphaned teardown.

```ts title="tests/server.spec.ts"
import { test } from '@japa/runner'
import { createServer } from 'node:http'

test.group('Server', (group) => {
  group.setup(async () => {
    const server = createServer((_, res) => res.end('ok'))
    await new Promise<void>((resolve) => server.listen(3333, resolve))
    return () => new Promise<void>((resolve) => server.close(() => resolve()))
  })

  test('responds', async () => {
    // every test in this group shares the same server
  })
})
```

### Event-driven test with `.waitForDone()`

Use the `(ctx, done)` signature when the code under test fires a Node event or invokes a callback and there is no promise to await. Call `done(error)` to fail the test from inside the listener.

```ts title="tests/emitter.spec.ts"
import { test } from '@japa/runner'
import { EventEmitter } from 'node:events'

test('emits ready', (_, done) => {
  const emitter = new EventEmitter()
  emitter.on('ready', () => done())
  emitter.emit('ready')
}).waitForDone()
```

### Reusable resource via `test.macro`

```ts title="tests/helpers/files.ts"
import { test } from '@japa/runner'
import { rm, writeFile } from 'node:fs/promises'

export const useTempFile = test.macro(async (t, name: string, contents: string) => {
  const path = `./tmp/${name}`
  await writeFile(path, contents)
  t.cleanup(() => rm(path))
  return path
})
```

### Argument-less resource via `getActiveTest`

```ts title="tests/helpers/dirs.ts"
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getActiveTest } from '@japa/runner'
import { mkdtemp, rm } from 'node:fs/promises'

export async function useTempDir() {
  const test = getActiveTest()
  if (!test) throw new Error('useTempDir must be called inside a test')
  const dir = await mkdtemp(join(tmpdir(), 'test-'))
  test.cleanup(() => rm(dir, { recursive: true, force: true }))
  return dir
}
```

### Type-level assertion

Use when the input or output of the public API must stay locked to a specific shape and a runtime test cannot catch silent regressions.

```ts title="tests/types.spec.ts"
import { test } from '@japa/runner'
import { expectTypeOf } from '@japa/expect-type'

test('Object.keys returns string keys', () => {
  expectTypeOf(Object.keys({ a: 1 })).toEqualTypeOf<string[]>()
})
```

### File-system plugin

```ts title="bin/test.ts"
import { assert } from '@japa/assert'
import { fileSystem } from '@japa/file-system'
import { expectTypeOf } from '@japa/expect-type'
import { configure, processCLIArgs, run } from '@japa/runner'

processCLIArgs(process.argv.slice(2))

configure({
  files: ['tests/**/*.spec.ts'],
  plugins: [assert(), expectTypeOf(), fileSystem()],
})

await run()
```

```ts title="tests/config.spec.ts"
import { test } from '@japa/runner'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'

test('reads a config file', async ({ fs, assert }) => {
  await fs.create('config.json', '{"name":"demo"}')

  const contents = await readFile(join(fs.basePath, 'config.json'), 'utf8')
  assert.deepEqual(JSON.parse(contents), { name: 'demo' })
})
```
