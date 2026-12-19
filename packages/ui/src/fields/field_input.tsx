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
import { useReportDefect } from '@usebacklit/ui-core'

import { useBacklit } from '../context.ts'
import { FallbackInput } from './fallback/fallback_input.tsx'
import type { FieldInputProps } from '../types.ts'

/**
 * Render the input registered for this field kind, such as `booleanInput`.
 * If none is registered, report a defect and use the fallback input.
 */
export function FieldInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<Field, { role: 'input' }>>): React.ReactNode {
  const { components } = useBacklit()
  const registry = components as Record<string, React.ComponentType<FieldInputProps> | undefined>
  const key = `${field.kind}Input`
  const Component = Object.hasOwn(registry, key) ? registry[key] : undefined

  useReportDefect(
    Component === undefined
      ? `no input component for field kind "${field.kind}". Using the fallback input.`
      : undefined
  )

  const InputComponent = Component ?? registry.fallbackInput ?? FallbackInput
  return <InputComponent field={field} name={name} disabled={disabled} />
}
