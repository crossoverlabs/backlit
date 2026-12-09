/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createError } from '@poppinss/exception'

/**
 * Thrown when code reads the body of an HTTP call as JSON and then as form
 * data, or as form data and then as JSON. `ctx.http` reads the body once, in
 * one form. Args fill the message: the form of the first read.
 */
export const E_BODY_ALREADY_READ = createError<[form: string]>(
  'The body of the request was already read as %s. Read it with the same method again.',
  'E_BODY_ALREADY_READ'
)
