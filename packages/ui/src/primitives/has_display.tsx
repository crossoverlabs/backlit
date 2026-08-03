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

import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Renders a field holding related records — the ones this record owns — as a
 * comma-joined run of labels.
 *
 * It draws text where a `ref` draws links ([[0093]]), and the direction is what
 * decides it: a ref is one record and reaching it reads naturally, while a has
 * is a set whose members may be many, and a long run of links is noise. Its
 * target still names a row view, so making these reachable is a change here and
 * nowhere else.
 */
export function HasDisplay({ field, value }: FieldPrimitiveProps<HasField>): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }

  const records = Array.isArray(value) ? value : [value]

  return records
    .map((record) =>
      record !== null && typeof record === 'object'
        ? String((record as Record<string, unknown>)[field.target.displayKey] ?? '')
        : String(record)
    )
    .join(', ')
}
