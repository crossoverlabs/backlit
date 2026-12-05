/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import type { Field } from '@usebacklit/protocol'

import { useBacklit } from '../context.ts'
import { FallbackInput } from './registry.ts'
import type { FieldInputProps } from '../types.ts'

/**
 * Renders the control that edits one field, through the component registered
 * under the kind and the `input` role, such as `booleanInput`. It must render
 * inside the form that holds the value.
 *
 * A kind with no input component uses `fallbackInput`, which shows the
 * current value of the form as plain text, and reports a defect.
 */
export function FieldInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<Field, { role: 'input' }>>): React.ReactNode {
  const { components, onDefect } = useBacklit()
  const registry = components as Record<string, React.ComponentType<FieldInputProps> | undefined>

  let Component = registry[`${field.kind}Input`]

  if (Component === undefined) {
    onDefect({
      message: `no input component for field kind "${field.kind}"; showing the value as plain text.`,
    })
    Component = registry.fallbackInput ?? FallbackInput
  }

  return <Component field={field} name={name} disabled={disabled} />
}
