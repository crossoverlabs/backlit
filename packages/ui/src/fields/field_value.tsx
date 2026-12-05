/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Field, FieldRole } from '@backlit/protocol'

import { useBacklit } from '../context.ts'
import { FallbackValue } from './registry.ts'
import type { FieldValueProps } from '../types.ts'

/** The key of a field component in the registry, such as `booleanSummary`. */
function componentKey(kind: string, role: string): string {
  return `${kind}${role.charAt(0).toUpperCase()}${role.slice(1)}`
}

/**
 * Shows one value of a field in one role, through the component registered
 * under the kind and the role, such as `booleanSummary`.
 *
 * A role with no component for the kind falls back to the summary component
 * of the kind, and reports a defect. A kind with no summary component either
 * falls back to `fallbackValue`, which shows the value as plain text, and
 * reports a defect.
 */
export function FieldValue({
  field,
  value,
  role = 'summary',
}: {
  field: Field
  value: unknown
  role?: Exclude<FieldRole, 'input'>
}): React.ReactElement {
  const { components, onDefect } = useBacklit()
  const registry = components as Record<string, React.ComponentType<FieldValueProps> | undefined>

  let Component = registry[componentKey(field.kind, role)]

  if (Component === undefined && role !== 'summary') {
    onDefect({
      message: `no component for role "${role}" and field kind "${field.kind}"; using the summary component.`,
    })
    Component = registry[componentKey(field.kind, 'summary')]
  }

  if (Component === undefined) {
    onDefect({
      message: `no summary component for field kind "${field.kind}"; showing the value as plain text.`,
    })
    Component = registry.fallbackValue ?? FallbackValue
  }

  return <Component field={field} value={value} />
}
