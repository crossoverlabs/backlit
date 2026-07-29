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
import { GroupDisplay } from './group_display.tsx'
import { NumberDisplay } from './number_display.tsx'
import { BooleanDisplay } from './boolean_display.tsx'
import type { FieldPrimitiveProps, FieldPrimitiveRegistry } from '../types.ts'

const warnedKinds = new Set<string>()

/**
 * Renders any field whose kind has no component registered. It prints the value
 * plainly and warns once in development, so an unrecognised kind still shows
 * something rather than throwing while rendering.
 *
 * It is not exported: it is reached as the registry's `fallback` entry, which is
 * also how an application replaces it.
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
 * The components Backlit renders each field kind with when showing it read-only,
 * keyed by kind.
 *
 * Text has no component of its own: its value is printed as it arrived. Number
 * and date each format according to the `format` their field declares. Group
 * renders the fields it holds, so it reaches back into this map for each of
 * them. `fallback` covers any kind with no entry.
 */
export const displayPrimitives: FieldPrimitiveRegistry = {
  textDisplay: ({ value }) => formatValue(value),
  numberDisplay: NumberDisplay,
  dateDisplay: DateDisplay,
  booleanDisplay: BooleanDisplay,
  enumDisplay: EnumDisplay,
  refDisplay: RefDisplay,
  hasDisplay: HasDisplay,
  groupDisplay: GroupDisplay,
  fallback: FallbackDisplay,
}
