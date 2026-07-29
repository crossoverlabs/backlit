/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Field } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveComponent } from '../types.ts'

/**
 * Renders one field's value with the component registered for its kind, falling
 * back to the registry's plain renderer when a kind has none.
 *
 * Every block that shows a field goes through here, so an application changing
 * how one kind looks changes it everywhere at once. `parent` is handed straight
 * to the component, which is how the same kind can read differently in a table
 * cell and on a record page without the field saying where it is.
 */
export function FieldValue({
  field,
  value,
  parent,
}: {
  field: Field
  value: unknown
  parent: React.ElementType
}): React.ReactElement {
  const { primitives } = useBacklit()
  const Primitive = (primitives[`${field.kind}Display`] ??
    primitives.fallback) as FieldPrimitiveComponent

  return <Primitive field={field} value={value} parent={parent} />
}
