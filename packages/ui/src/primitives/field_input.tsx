/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Field, FieldRole } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldInputComponent } from '../types.ts'

/** Missing role and kind pairs already reported by this client. */
const warnedPrimitives = new Set<string>()

/**
 * Renders one field's control with the component registered for its kind and
 * selected role. A missing role component warns once and uses the input
 * component for the kind. A missing input component uses the input fallback.
 *
 * It is `FieldValue`'s input-role twin: every block that edits a field goes
 * through here, so an application changing how one kind edits changes it
 * everywhere at once.
 */
export function FieldInput({
  field,
  name,
  role = 'input',
  disabled,
}: {
  field: Field
  name: string
  role?: FieldRole
  disabled?: boolean
}): React.ReactElement {
  const { primitives } = useBacklit()
  const roleName = `${field.kind}${role.charAt(0).toUpperCase()}${role.slice(1)}`
  const inputName = `${field.kind}Input`
  const registered = (primitives as Record<string, unknown>)[roleName] as
    FieldInputComponent | undefined

  if (registered === undefined && role !== 'input') {
    const warning = `${role}:${field.kind}`
    if (!warnedPrimitives.has(warning)) {
      warnedPrimitives.add(warning)
      console.warn(
        `[backlit] no primitive registered for role "${role}" and field kind "${field.kind}"; ` +
          'using the input primitive.'
      )
    }
  }

  const Primitive = (registered ??
    (primitives as Record<string, unknown>)[inputName] ??
    primitives.fallbackInput) as FieldInputComponent

  return <Primitive field={field} name={name} disabled={disabled ?? false} />
}
