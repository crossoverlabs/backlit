/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField } from '@usebacklit/protocol'

import type { FieldValueProps } from '../../types.ts'

/**
 * The component of `design-system` that draws a formatted number:
 * `NumberValue` for the full value, or `CompactNumberValue` for the short
 * form. A format component gives it the value, the options of
 * `Intl.NumberFormat` of its format, the tone of the field, and the free
 * text around the value.
 */
export type NumberText = React.ComponentType<{
  value: number | null
  format?: Intl.NumberFormatOptions | undefined
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}>

/**
 * The props of the value component of a format, such as `UnitValue`: the
 * field and its value, the component that draws the formatted number, and
 * the free text around the value.
 */
export type NumberFormatValueProps<F extends NumberField = NumberField> = FieldValueProps<F> & {
  text: NumberText
  prefix?: string | undefined
  suffix?: string | undefined
}
