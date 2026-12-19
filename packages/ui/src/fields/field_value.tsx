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
import { RecordValue, useReportDefect } from '@usebacklit/ui-core'

import { useBacklit } from '../context.ts'
import { FallbackValue } from './fallback/fallback_value.tsx'
import type { FieldValueProps } from '../types.ts'

/**
 * Apply record-specific options with `RecordValue`, then render the component
 * registered for the field kind and role. If none is registered, report a
 * defect and use the fallback component.
 */
export function FieldValue({
  field,
  value,
}: {
  field: Exclude<Field, { role: 'input' }>
  value: unknown
}): React.ReactElement {
  const { components } = useBacklit()
  const registry = components as Record<string, React.ComponentType<FieldValueProps> | undefined>
  const key = `${field.kind}${field.role.charAt(0).toUpperCase()}${field.role.slice(1)}`
  const Component = Object.hasOwn(registry, key) ? registry[key] : undefined

  useReportDefect(
    Component === undefined
      ? `no component for role "${field.role}" and field kind "${field.kind}". Using the fallback value component.`
      : undefined
  )

  const ValueComponent = Component ?? registry.fallbackValue ?? FallbackValue
  const resolvedFieldValue = new RecordValue(field, value)
  return <ValueComponent field={resolvedFieldValue.field} value={resolvedFieldValue.value} />
}
