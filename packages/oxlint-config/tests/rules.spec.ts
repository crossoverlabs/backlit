import { test } from '@japa/runner'
import { lintFixture } from './helpers/lint_fixture.ts'

test('the rules of {$self} report each finding that its fixture expects, and no other')
  .with(['protocol', 'foundation', 'sdk', 'design-system', 'ui-core', 'ui'])
  .run(async ({ assert }, name) => {
    const { expected, actual } = await lintFixture(name)
    assert.deepEqual(actual, expected)
  })
  // Each test starts oxlint with the type-aware rules and the React plugin. On a GitHub runner,
  // with the browser tests of other packages beside it, a React fixture takes more than the
  // default 2 seconds.
  .timeout(30_000)
