import { test } from '@japa/runner'
import { compatibilityDate } from 'workerd'
import { E_NO_TEST_FILES } from '../src/errors.ts'
import { WorkerdSuite } from '../src/workerd_suite.ts'
import { FIXTURES, runInFixture } from './helpers/fixtures.ts'

// Each run bundles the suite with Wrangler and starts `workerd`. That takes more than the
// default 2 seconds, most of all on a GitHub runner.
const RUN_TIMEOUT = 60_000

test('runs the suite of a package inside workerd, and exits with code 0 when each test passes', async ({
  assert,
}) => {
  const { code, output } = await runInFixture('passing')

  assert.equal(code, 0)
  assert.include(output, 'adds two numbers')
  assert.include(output, 'reads a Web API of each runtime')
  assert.include(output, '[ PASS ] main')
}).timeout(RUN_TIMEOUT)

test('exits with a non-zero code when a test fails inside workerd', async ({ assert }) => {
  const { code, output } = await runInFixture('failing')

  assert.notEqual(code, 0)
  assert.include(output, 'fails on purpose')
  assert.include(output, 'Japa reported a failure')
  assert.include(output, '[ FAIL ] main')
}).timeout(RUN_TIMEOUT)

test('runs the Worker with the newest compatibility date of workerd, and no compatibility flags', async ({
  assert,
}) => {
  const { config, output } = await runInFixture('passing')
  const date = WorkerdSuite.compatibilityDate(new Date())

  assert.isAtLeast(Date.parse(date), Date.parse('2026-08-04'))
  assert.include(config, `compatibilityDate = "${date}"`)
  assert.include(config, 'compatibilityFlags = []')
  assert.include(output, `compatibility date ${date}, no compatibility flags`)
}).timeout(RUN_TIMEOUT)

test('caps the compatibility date of workerd at the current date', ({ assert }) => {
  assert.equal(WorkerdSuite.compatibilityDate(new Date('2026-08-04T12:00:00Z')), '2026-08-04')
  assert.equal(WorkerdSuite.compatibilityDate(new Date('2999-01-01T00:00:00Z')), compatibilityDate)
})

test('fails when the package has no test files', async ({ assert }) => {
  await assert.rejects(() => new WorkerdSuite(FIXTURES).run(), E_NO_TEST_FILES)
})
