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
import type { FieldInputComponent } from '../types.ts'

/**
 * Renders one field's control with the component registered for its kind,
 * falling back to the registry's input fallback when a kind has none.
 *
 * It is `FieldValue`'s input-target twin: every block that edits a field goes
 * through here, so an application changing how one kind edits changes it
 * everywhere at once.
 */
export function FieldInput({ field, name }: { field: Field; name: string }): React.ReactElement {
  const { primitives } = useBacklit()
  const Primitive = (primitives[`${field.kind}Input`] ??
    primitives.fallbackInput) as FieldInputComponent

  return <Primitive field={field} name={name} />
}
