/*
 * @usebacklit/test-workerd
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createError } from '@poppinss/exception'

/**
 * Throw when no test files remain after applying the exclusion patterns.
 * Include the package folder in the error message.
 */
export const E_NO_TEST_FILES = createError<[folder: string]>(
  'No test files matched tests/**/*.spec.ts in "%s" after applying exclusions.',
  'E_NO_TEST_FILES'
)

/**
 * Thrown when `test-workerd` cannot start a command, such as `wrangler` or
 * `workerd`. The error message includes the command name.
 */
export const E_COMMAND_NOT_STARTED = createError<[command: string]>(
  'Cannot start "%s".',
  'E_COMMAND_NOT_STARTED'
)

/**
 * Thrown inside `workerd` by the test entry, when Japa reports a failing test
 * or an uncaught error. `workerd test` then fails, and exits with a non-zero
 * code.
 */
export const E_TESTS_FAILED = createError(
  'Japa reported a failure. See the output above for the failed test or uncaught error.',
  'E_TESTS_FAILED'
)
