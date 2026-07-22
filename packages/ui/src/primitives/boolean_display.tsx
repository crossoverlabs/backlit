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

export function BooleanDisplay({ value }: FieldPrimitiveProps): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }
  return value ? 'Yes' : 'No'
}
