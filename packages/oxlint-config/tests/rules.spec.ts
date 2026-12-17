import { test } from '@japa/runner'
import { lintFixture } from './helpers/lint_fixture.ts'

test('oxlint reports exactly the violations marked in the {$self} fixture')
  .with(['protocol', 'foundation', 'sdk', 'design-system', 'ui-core', 'ui'])
  .run(async ({ assert }, name) => {
    const { expected, actual } = await lintFixture(name)
    assert.deepEqual(actual, expected)
  })
  // Linting a React fixture can exceed the two-second timeout when browser
  // tests run on the same CI runner.
  .timeout(30_000)
