/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { TextField } from '@backlit/contract'

import type { FieldPrimitiveProps } from '../types.ts'

/** Renders the remapped text value without changing it. */
export function TextDisplay({ value }: FieldPrimitiveProps<TextField>): React.ReactNode {
  return value === null || value === undefined ? '' : String(value)
}
