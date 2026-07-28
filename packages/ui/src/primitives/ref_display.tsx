/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { RefField } from '@backlit/contract'

import { relationDisplay } from './helpers.ts'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Renders a field pointing at another record by showing what the reference
 * resolved to.
 */
export function RefDisplay({ field, value }: FieldPrimitiveProps<RefField>): React.ReactNode {
  return relationDisplay(field, value)
}
