/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { formatValue } from './helpers.ts'
import { RefDisplay } from './ref_display.tsx'
import { HasDisplay } from './has_display.tsx'
import { DateDisplay } from './date_display.tsx'
import { EnumDisplay } from './enum_display.tsx'
import { NumberDisplay } from './number_display.tsx'
import { BooleanDisplay } from './boolean_display.tsx'
import type { FieldPrimitiveProps, FieldPrimitiveRegistry } from '../types.ts'

const warnedKinds = new Set<string>()

/**
 * Rendered when a field kind has no display primitive — a plain fallback plus a
 * one-time dev warning, so an unmapped kind is visible but never throws in the
 * render path. Not exported: it reaches consumers as the registry's `fallback`
 * entry, so a host swaps it the same way it swaps any other primitive.
 */
function FallbackDisplay({ field, value }: FieldPrimitiveProps): React.ReactNode {
  if (!warnedKinds.has(field.kind)) {
    warnedKinds.add(field.kind)
    console.warn(
      `[backlit] no display primitive registered for field kind "${field.kind}"; rendering a plain fallback.`
    )
  }
  return formatValue(value)
}

/**
 * The built-in display primitives, keyed by `${kind}Display`. Text has no
 * primitive of its own — it renders its wire value straight through
 * `formatValue`; number and date format by their `format` hint. `fallback`
 * catches any kind without an entry.
 */
export const displayPrimitives: FieldPrimitiveRegistry = {
  textDisplay: ({ value }) => formatValue(value),
  numberDisplay: NumberDisplay,
  dateDisplay: DateDisplay,
  booleanDisplay: BooleanDisplay,
  enumDisplay: EnumDisplay,
  refDisplay: RefDisplay,
  hasDisplay: HasDisplay,
  fallback: FallbackDisplay,
}
