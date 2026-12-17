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
 * Thrown by `test-workerd` when the package folder has no file that matches
 * `tests/**\/*.spec.ts`. A run with no test file would pass and prove nothing.
 * Args fill the message: the package folder.
 */
export const E_NO_TEST_FILES = createError<[folder: string]>(
  'No test files in "%s". test-workerd runs the files that match tests/**/*.spec.ts.',
  'E_NO_TEST_FILES'
)

/**
 * Thrown when `test-workerd` cannot start a command, such as `wrangler` or
 * `workerd`. Args fill the message: the command.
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
  'Japa reported a failure. The output above gives each failing test.',
  'E_TESTS_FAILED'
)
