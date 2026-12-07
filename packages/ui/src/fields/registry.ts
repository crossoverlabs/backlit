/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useWatch } from 'react-hook-form'

import { BooleanInput } from './boolean_input.tsx'
import { BooleanDetail, BooleanSummary } from './boolean_value.tsx'
import { TextInput } from './text_input.tsx'
import { TextDetail, TextSummary } from './text_value.tsx'
import { NumberInput } from './number_input.tsx'
import { NumberDetail, NumberSummary } from './number_value.tsx'
import type { FieldInputProps, ComponentRegistry, FieldValueProps } from '../types.ts'

/** Writes a value as plain text. A value that is not set is an empty string. */
function toPlainText(value: unknown): string {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'string') {
    return value
  }
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value)
  }
  return JSON.stringify(value)
}

/** Shows a value as plain text, for a field kind that has no component for its role. */
export function FallbackValue({ value }: FieldValueProps): React.ReactNode {
  return toPlainText(value)
}

/**
 * Shows the current value of the form as plain text, for a field kind that
 * has no input component. The user cannot edit it, but sees the value.
 */
export function FallbackInput({ name }: FieldInputProps): React.ReactNode {
  const value: unknown = useWatch({ name })
  return toPlainText(value)
}

/**
 * The field components that Backlit gives, for each built-in kind and role.
 * Each key is present, so an app that adds a variant can draw its own variant
 * and hand the other variants to the built-in component.
 */
export const builtinComponents = {
  booleanSummary: BooleanSummary,
  booleanDetail: BooleanDetail,
  booleanInput: BooleanInput,
  textSummary: TextSummary,
  textDetail: TextDetail,
  textInput: TextInput,
  numberSummary: NumberSummary,
  numberDetail: NumberDetail,
  numberInput: NumberInput,
  fallbackValue: FallbackValue,
  fallbackInput: FallbackInput,
} satisfies ComponentRegistry
