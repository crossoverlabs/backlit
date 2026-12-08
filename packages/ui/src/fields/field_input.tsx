/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useEffect } from 'react'
import type { Field } from '@usebacklit/protocol'

import { useBacklit } from '../context.ts'
import { FallbackInput } from './fallback/fallback_input.tsx'
import type { FieldInputProps } from '../types.ts'

/**
 * Edits one value of a field in the form around it, through the input
 * component of its kind, such as `booleanInput`. A kind with no input
 * component shows the value as plain text, and reports a defect once.
 */
export function FieldInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<Field, { role: 'input' }>>): React.ReactNode {
  const { components, onDefect } = useBacklit()
  const registry = components as Record<string, React.ComponentType<FieldInputProps> | undefined>
  const Component = registry[`${field.kind}Input`]
  const isMissing = Component === undefined

  useEffect(() => {
    if (isMissing) {
      onDefect({
        message: `no input component for field kind "${field.kind}"; showing the value as plain text.`,
      })
    }
  }, [isMissing, field.kind, onDefect])

  const Shown = Component ?? registry.fallbackInput ?? FallbackInput
  return <Shown field={field} name={name} disabled={disabled} />
}
