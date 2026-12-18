/*
 * @usebacklit/test-workerd
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { compatibilityDate } from 'workerd'
import { E_NO_TEST_FILES } from '../src/errors.ts'
import { WorkerdSuite } from '../src/workerd_suite.ts'
import { FIXTURES, runInFixture } from './helpers/fixtures.ts'

test.group('WorkerdSuite', () => {
  /**
   * Each run bundles the suite with Wrangler and starts `workerd`. That takes
   * more than the default 2 seconds, most of all on a GitHub runner.
   */
  const RUN_TIMEOUT_MILLISECONDS = 60_000

  test('exit with code 0 when all tests pass in workerd', async ({ assert }) => {
    const { code, output } = await runInFixture('passing')

    assert.equal(code, 0)
    assert.include(output, 'adds two numbers')
    assert.include(output, 'reads the pathname from a URL')
    assert.include(output, '[ PASS ] main')
  }).timeout(RUN_TIMEOUT_MILLISECONDS)

  test('exit with a non-zero code when a test fails inside workerd', async ({ assert }) => {
    const { code, output } = await runInFixture('failing')

    assert.notEqual(code, 0)
    assert.include(output, 'fails on purpose')
    assert.include(output, 'Japa reported a failure')
    assert.include(output, '[ FAIL ] main')
  }).timeout(RUN_TIMEOUT_MILLISECONDS)

  test('run the Worker with the calculated compatibility date and no compatibility flags', async ({
    assert,
  }) => {
    const { config, output } = await runInFixture('passing')
    const date = WorkerdSuite.compatibilityDate(new Date())

    assert.isAtLeast(Date.parse(date), Date.parse('2026-08-04'))
    assert.include(config, `compatibilityDate = "${date}"`)
    assert.include(config, 'compatibilityFlags = []')
    assert.include(output, `compatibility date ${date}, no compatibility flags`)
  }).timeout(RUN_TIMEOUT_MILLISECONDS)

  test('use the current date when it is earlier than workerd’s compatibility date', ({
    assert,
  }) => {
    assert.equal(WorkerdSuite.compatibilityDate(new Date('2026-08-04T12:00:00Z')), '2026-08-04')
  })

  test('cap the compatibility date at workerd’s supported date when today is later', ({
    assert,
  }) => {
    assert.equal(
      WorkerdSuite.compatibilityDate(new Date('2999-01-01T00:00:00Z')),
      compatibilityDate
    )
  })

  test('list all test files when no exclusions are supplied', async ({ assert }) => {
    const folder = `${FIXTURES}node_only`

    assert.deepEqual(await new WorkerdSuite(folder).testFiles(), [
      'tests/math.spec.ts',
      'tests/node/process.spec.ts',
    ])
  })

  test('exclude test files that match the supplied glob', async ({ assert }) => {
    const folder = `${FIXTURES}node_only`

    assert.deepEqual(await new WorkerdSuite(folder, { exclude: ['tests/node/**'] }).testFiles(), [
      'tests/math.spec.ts',
    ])
  })

  test('run the math test and skip the Node test matched by --exclude', async ({ assert }) => {
    const { code, output } = await runInFixture('node_only', ['--exclude', 'tests/node/**'])

    assert.equal(code, 0)
    assert.include(output, 'adds two numbers')
    assert.notInclude(output, 'starts a child process')
    assert.include(output, '[ PASS ] main')
  }).timeout(RUN_TIMEOUT_MILLISECONDS)

  test('fail when the package has no test files', async ({ assert }) => {
    await assert.rejects(
      () => new WorkerdSuite(FIXTURES).run(),
      E_NO_TEST_FILES,
      `No test files matched tests/**/*.spec.ts in "${FIXTURES}" after applying exclusions.`
    )
  })
})
