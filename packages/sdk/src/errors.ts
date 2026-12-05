/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createError } from '@poppinss/exception'

/**
 * Thrown at emit when a field kind has no remapper in the role that the block
 * asks for, nor in the fallback role of the block. That is a configuration
 * gap, not bad data, so it fails loud. Args fill the message: field role,
 * field kind, then field name.
 */
export const E_MISSING_FIELD_REMAPPER = createError<[role: string, kind: string, name: string]>(
  'No remapper for role "%s" and field kind "%s" (field "%s"). Register one with ' +
    'remappers.registerRole() or remappers.registerRemappers().',
  'E_MISSING_FIELD_REMAPPER'
)

/** Thrown when remappers are added to a role that has not been registered. */
export const E_UNKNOWN_FIELD_REMAPPER_ROLE = createError<[role: string]>(
  'Cannot register remappers for field role "%s". Register the complete role first with ' +
    'remappers.registerRole().',
  'E_UNKNOWN_FIELD_REMAPPER_ROLE'
)
