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
import { RecordValue, useDefect } from '@usebacklit/ui-core'

import { useBacklit } from '../context.ts'
import { FallbackValue } from './fallback/fallback_value.tsx'
import type { FieldValueProps } from '../types.ts'

/**
 * Shows one value of a field, through the component of its kind and its
 * role, such as `booleanSummary`. `RecordValue` moves the options of the
 * record onto the field first. A kind and role with no component shows the
 * value as plain text, and reports a defect once.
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
  const Component =
    registry[`${field.kind}${field.role.charAt(0).toUpperCase()}${field.role.slice(1)}`]

  useDefect(
    Component === undefined
      ? `no component for role "${field.role}" and field kind "${field.kind}"; showing the value as plain text.`
      : undefined
  )

  const Shown = Component ?? registry.fallbackValue ?? FallbackValue
  const record = new RecordValue(field, value)
  return <Shown field={record.field} value={record.value} />
}
