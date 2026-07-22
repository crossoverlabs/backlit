/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { HasField } from '@backlit/contract'

import { relationDisplay } from './helpers.ts'
import type { FieldPrimitiveProps } from '../types.ts'

export function HasDisplay({ field, value }: FieldPrimitiveProps<HasField>): React.ReactNode {
  return relationDisplay(field, value)
}
