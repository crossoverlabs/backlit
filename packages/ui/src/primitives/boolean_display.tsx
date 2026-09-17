/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Renders a boolean field as "Yes" or "No". A value that was never set renders
 * as empty, which is distinct from a value that is false.
 */
export function BooleanDisplay({ value }: FieldPrimitiveProps): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }

  // The wire value is read as a boolean here rather than tested for truth.
  // The value is unknown, and a type of unknown that is not null reads to the
  // compiler as always true, which hides the false the field exists to show.
  const held = Boolean(value)

  return held ? 'Yes' : 'No'
}
