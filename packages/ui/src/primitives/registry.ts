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
import { TextDisplay } from './text_display.tsx'
import { RefDisplay } from './ref_display.tsx'
import { RefInput } from './ref_input.tsx'
import { TextInput } from './text_input.tsx'
import { NumberInput } from './number_input.tsx'
import { BooleanInput } from './boolean_input.tsx'
import { DateInput } from './date_input.tsx'
import { HasInput } from './has_input.tsx'
import { GroupInput } from './group_input.tsx'
import { EnumInput } from './enum_input.tsx'
import { DateDisplay } from './date_display.tsx'
import { EnumDisplay } from './enum_display.tsx'
import { GroupDisplay } from './group_display.tsx'
import { NumberDisplay } from './number_display.tsx'
import { BooleanDisplay } from './boolean_display.tsx'
import { JsonDisplay } from './json_display.tsx'
import { JsonInput } from './json_input.tsx'
import { ImageDisplay } from './image_display.tsx'
import { ImageInput } from './image_input.tsx'
import { TextFilterControl } from './text_filter.tsx'
import { SelectFilterControl } from './select_filter.tsx'
import { ToggleFilterControl } from './toggle_filter.tsx'
import { PeriodFilterControl } from './period_filter.tsx'
import { DateRangeFilterControl } from './date_range_filter.tsx'
import { NumberRangeFilterControl } from './number_range_filter.tsx'
import type {
  FieldInputProps,
  FieldPrimitiveProps,
  FieldPrimitiveRegistry,
  FieldRolePrimitiveMap,
  FilterControlProps,
} from '../types.ts'

const warnedKinds = new Set<string>()

const warnedInputKinds = new Set<string>()

/**
 * Renders any field whose kind has no component registered. It prints the value
 * plainly and warns once in development, so an unrecognised kind still shows
 * something rather than throwing while rendering.
 *
 * It is not exported: it is reached as the registry's `fallbackDisplay` entry,
 * which is also how an application replaces it.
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
 * Renders any field whose kind has no control registered. It draws nothing and
 * warns once in development — an input that cannot edit is worse than a gap,
 * because a control that looks editable and submits nothing lies twice.
 *
 * It is not exported: it is reached as the registry's `fallbackInput` entry,
 * which is also how an application replaces it.
 */
function FallbackInput({ field }: FieldInputProps): React.ReactNode {
  if (!warnedInputKinds.has(field.kind)) {
    warnedInputKinds.add(field.kind)
    console.warn(
      `[backlit] no input primitive registered for field kind "${field.kind}"; rendering nothing.`
    )
  }
  return null
}

/**
 * The components Backlit renders each field kind with when showing it read-only,
 * keyed by kind.
 *
 * Text prints the remapped value as it arrived. Number and date render their
 * display variants. Group renders the fields it holds, so it reaches back into
 * this map for each of them. `fallbackDisplay` covers any kind with no entry.
 */
export const builtinDisplayPrimitives = {
  textDisplay: TextDisplay,
  numberDisplay: NumberDisplay,
  dateDisplay: DateDisplay,
  booleanDisplay: BooleanDisplay,
  enumDisplay: EnumDisplay,
  refDisplay: RefDisplay,
  hasDisplay: RefDisplay,
  groupDisplay: GroupDisplay,
  jsonDisplay: JsonDisplay,
  imageDisplay: ImageDisplay,
  fallbackDisplay: FallbackDisplay,
} satisfies FieldRolePrimitiveMap<'display'> & Pick<FieldPrimitiveRegistry, 'fallbackDisplay'>

/**
 * The controls Backlit edits each field kind with, keyed by kind. A ref edits
 * through a picker over its lookup ([[0099]]). `fallbackInput` covers an
 * extension kind that has no registered input primitive.
 */
export const builtinInputPrimitives = {
  textInput: TextInput,
  numberInput: NumberInput,
  booleanInput: BooleanInput,
  dateInput: DateInput,
  enumInput: EnumInput,
  refInput: RefInput,
  hasInput: HasInput,
  groupInput: GroupInput,
  jsonInput: JsonInput,
  imageInput: ImageInput,
  fallbackInput: FallbackInput,
} satisfies FieldRolePrimitiveMap<'input'> & Pick<FieldPrimitiveRegistry, 'fallbackInput'>

const warnedFilterKinds = new Set<string>()

/**
 * Stands in for any filter whose kind has no control registered. It draws
 * nothing and warns once in development, for the reason the input fallback
 * does: a control that looks editable and writes nothing lies twice.
 *
 * It is not exported: it is reached as the registry's `fallbackFilter`
 * entry, which is also how an application replaces it.
 */
function FallbackFilter({ filter }: FilterControlProps): React.ReactNode {
  if (!warnedFilterKinds.has(filter.kind)) {
    warnedFilterKinds.add(filter.kind)
    console.warn(
      `[backlit] no control registered for filter kind "${filter.kind}"; rendering nothing.`
    )
  }
  return null
}

/**
 * The controls Backlit edits each filter kind with, keyed by kind. One
 * component per kind, in the same registry as the field primitives, replaced
 * and extended the same way.
 */
export const builtinFilterControls: FieldPrimitiveRegistry = {
  'textFilter': TextFilterControl,
  'selectFilter': SelectFilterControl,
  'toggleFilter': ToggleFilterControl,
  'date-rangeFilter': DateRangeFilterControl,
  'number-rangeFilter': NumberRangeFilterControl,
  'periodFilter': PeriodFilterControl,
  'fallbackFilter': FallbackFilter,
}
