/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { HasField, RefField } from '@backlit/contract'

/** Renders a scalar wire value as text, stringifying objects as a last resort. */
export function formatValue(value: unknown): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'object') {
    return JSON.stringify(value)
  }
  return String(value)
}

/**
 * Renders a relation (one record or many) as a comma-joined list of display
 * keys. Shared by the `ref` and `has` primitives, which differ only in field
 * type.
 */
export function relationDisplay(field: RefField | HasField, value: unknown): React.ReactNode {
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
