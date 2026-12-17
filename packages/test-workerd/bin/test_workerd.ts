#!/usr/bin/env node
/*
 * @usebacklit/test-workerd
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { parseArgs } from 'node:util'
import { WorkerdSuite } from '../src/workerd_suite.ts'

/**
 * `--exclude <glob>` leaves out the test files that match the glob. A
 * package repeats it for each glob.
 */
const { values } = parseArgs({
  options: { exclude: { type: 'string', multiple: true } },
})

process.exitCode = await new WorkerdSuite(process.cwd(), { exclude: values.exclude ?? [] }).run()
