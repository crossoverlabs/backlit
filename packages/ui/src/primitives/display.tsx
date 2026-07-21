/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { EnumField, HasField, RefField } from '@backlit/contract'

import { Badge } from '../components/ui/badge.tsx'
import type { FieldPrimitiveProps, FieldPrimitiveRegistry } from '../types.ts'

function formatValue(value: unknown): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'object') {
    return JSON.stringify(value)
  }
  return String(value)
}

function relationDisplay(field: RefField | HasField, value: unknown): React.ReactNode {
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

/** Text, number and date all render their wire value verbatim for now. */
export function PlainDisplay({ value }: FieldPrimitiveProps): React.ReactNode {
  return formatValue(value)
}

export function BooleanDisplay({ value }: FieldPrimitiveProps): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }
  return value ? 'Yes' : 'No'
}

export function EnumDisplay({ field, value }: FieldPrimitiveProps<EnumField>): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }

  const values = Array.isArray(value) ? value : [value]
  const labelOf = (raw: unknown) =>
    field.options.find((option) => option.value === raw)?.label ?? String(raw)

  if (field.displayHint === 'badge') {
    return (
      <span className="flex flex-wrap gap-1">
        {values.map((raw) => (
          <Badge key={String(raw)} variant="secondary">
            {labelOf(raw)}
          </Badge>
        ))}
      </span>
    )
  }

  return values.map(labelOf).join(', ')
}

export function RefDisplay({ field, value }: FieldPrimitiveProps<RefField>): React.ReactNode {
  return relationDisplay(field, value)
}

export function HasDisplay({ field, value }: FieldPrimitiveProps<HasField>): React.ReactNode {
  return relationDisplay(field, value)
}

const warnedKinds = new Set<string>()

/**
 * Rendered when a field kind has no display primitive — a plain fallback plus a
 * one-time dev warning, so an unmapped kind is visible but never throws in the
 * render path.
 */
export function FallbackDisplay({ field, value }: FieldPrimitiveProps): React.ReactNode {
  if (!warnedKinds.has(field.kind)) {
    warnedKinds.add(field.kind)
    console.warn(
      `[backlit] no display primitive registered for field kind "${field.kind}"; rendering a plain fallback.`
    )
  }
  return formatValue(value)
}

/** The built-in display primitives, keyed by `${kind}Display`. */
export const displayPrimitives: FieldPrimitiveRegistry = {
  textDisplay: PlainDisplay,
  numberDisplay: PlainDisplay,
  booleanDisplay: BooleanDisplay,
  dateDisplay: PlainDisplay,
  enumDisplay: EnumDisplay,
  refDisplay: RefDisplay,
  hasDisplay: HasDisplay,
}
