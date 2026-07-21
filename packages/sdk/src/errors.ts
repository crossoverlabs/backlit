/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createError } from '@poppinss/exception'

/**
 * Thrown at emit when a field kind reaches coercion with no registered remapper.
 * That is a configuration gap — a kind added to `Fields` but never given a
 * coercion — not bad data, so it fails loud. Args fill the message: field kind,
 * then field key.
 */
export const E_MISSING_FIELD_REMAPPER = createError<[kind: string, key: string]>(
  'No remapper for field kind "%s" (field "%s"). Register one globally with ' +
    'registerRemapper() or per-table via useRemapper().',
  'E_MISSING_FIELD_REMAPPER'
)
