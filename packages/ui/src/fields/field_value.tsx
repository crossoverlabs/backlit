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
import { resolveField } from '@usebacklit/ui-core'

import { useBacklit } from '../context.ts'
import { FallbackValue } from './registry.ts'
import type { FieldValueProps } from '../types.ts'

/** The key of a field component in the registry, such as `booleanSummary`. */
function componentKey(kind: string, role: string): string {
  return `${kind}${role.charAt(0).toUpperCase()}${role.slice(1)}`
}

/**
 * Shows one value of a field, through the component registered under the
 * kind and the role of the field node, such as `booleanSummary`. The server
 * picked the role and normalized the value for it, so no other component can
 * be trusted with the value.
 *
 * The value of a record can carry its own options, as `{ value, ...options }`.
 * `resolveField` moves them onto the field first, so the component reads each
 * option from the field and gets the plain value.
 *
 * A kind with no component for the role shows the value as plain text with
 * `fallbackValue`, and reports a defect.
 */
export function FieldValue({
  field,
  value,
}: {
  field: Exclude<Field, { role: 'input' }>
  value: unknown
}): React.ReactElement {
  const { components, onDefect } = useBacklit()
  const registry = components as Record<string, React.ComponentType<FieldValueProps> | undefined>

  let Component = registry[componentKey(field.kind, field.role)]

  if (Component === undefined) {
    onDefect({
      message: `no component for role "${field.role}" and field kind "${field.kind}"; showing the value as plain text.`,
    })
    Component = registry.fallbackValue ?? FallbackValue
  }

  const resolved = resolveField(field, value)
  return <Component field={resolved.field} value={resolved.value} />
}
