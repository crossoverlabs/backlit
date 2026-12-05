/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { BooleanInput } from './boolean_input.tsx'
import { BooleanDetail, BooleanSummary } from './boolean_value.tsx'
import type { FieldInputProps, ComponentRegistry, FieldValueProps } from '../types.ts'

/** Shows a value as plain text, for a field kind that has no component. */
export function FallbackValue({ value }: FieldValueProps): React.ReactNode {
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

/** Renders nothing, for a field kind that has no input component. */
export function FallbackInput(_props: FieldInputProps): React.ReactNode {
  return null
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
  fallbackValue: FallbackValue,
  fallbackInput: FallbackInput,
} satisfies ComponentRegistry
