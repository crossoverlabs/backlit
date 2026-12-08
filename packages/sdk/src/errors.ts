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

/**
 * Thrown when a block gets the value of a record for a number field in the
 * `bar` variant, and neither the field nor the `configure` callbacks of the
 * record give `max`. A bar shows the value against `max`, so it has nothing to
 * show without one. The type of `fields.number` asks for `max` with `bar`, so
 * this is a mistake of the developer, not bad data. Args fill the message: the
 * field name.
 */
export const E_MISSING_BAR_MAX = createError<[name: string]>(
  'The number field "%s" shows a bar, but it has no max. Set max on the field, or return it ' +
    'from a configure callback.',
  'E_MISSING_BAR_MAX'
)

/**
 * Thrown when a block gets the value of a record for a number field in the
 * `slider` variant, and neither the field nor the `configure` callbacks of
 * the record give `min`, or neither gives `max`. A slider picks a number
 * between its two ends, so it cannot draw a track without both. The type of
 * `fields.number` asks for `min` and `max` with `slider`, so this is a mistake
 * of the developer, not bad data. Args fill the message: the field name.
 */
export const E_MISSING_SLIDER_RANGE = createError<[name: string]>(
  'The number field "%s" shows a slider, but it has no min or no max. Set min and max on the ' +
    'field, or return them from a configure callback.',
  'E_MISSING_SLIDER_RANGE'
)
