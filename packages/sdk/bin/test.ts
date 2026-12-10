/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { assert } from '@japa/assert'
import { expectTypeOf } from '@japa/expect-type'
import { configure, processCLIArgs, run } from '@japa/runner'

processCLIArgs(process.argv.slice(2))

/**
 * The tests of a framework adapter run only on the runtimes that its framework
 * supports. AdonisJS runs only on Node.js, so Bun leaves out its tests. The
 * script `test:workerd` leaves them out of `workerd` with `--exclude`.
 */
const NOT_ON_BUN = ['tests/adonisjs/**']

configure({
  files: ['tests/**/*.spec.ts'],
  exclude: 'bun' in process.versions ? NOT_ON_BUN : [],
  plugins: [assert(), expectTypeOf()],
})

await run()
