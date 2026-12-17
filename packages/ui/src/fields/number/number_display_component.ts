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
 * Choose `NumberValue` for the full number or `CompactNumberValue` for the
 * short form. Both accept the same formatting options, tone and affixes.
 */
export type NumberDisplayComponent = React.ComponentType<{
  value: number | null
  format?: Intl.NumberFormatOptions | undefined
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}>

/**
 * Each format receives the field, its value, a display component and any
 * prefix or suffix the caller wants to show.
 */
export type NumberFormatValueProps<F extends NumberField = NumberField> = FieldValueProps<F> & {
  numberDisplay: NumberDisplayComponent
  prefix?: string | undefined
  suffix?: string | undefined
}
