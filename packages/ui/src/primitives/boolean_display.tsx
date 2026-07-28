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
  return value ? 'Yes' : 'No'
}
