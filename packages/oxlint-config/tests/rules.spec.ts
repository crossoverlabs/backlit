import { test } from '@japa/runner'
import { lintFixture } from './helpers/lint_fixture.ts'

test('the rules of {$self} report each finding that its fixture expects, and no other')
  .with(['protocol', 'foundation', 'sdk', 'design-system', 'ui-core', 'ui'])
  .run(async ({ assert }, name) => {
    const { expected, actual } = await lintFixture(name)
    assert.deepEqual(actual, expected)
  })
