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
import type { FieldPrimitiveComponent } from '../types.ts'

/** Missing role and kind pairs already reported by this client. */
const warnedPrimitives = new Set<string>()

/**
 * Renders one field's value with the component registered for its kind and
 * selected role. A missing role component warns once and uses the display
 * component for the kind. A missing display component uses the plain fallback.
 *
 * Every block that shows a field goes through here. A block selects a different
 * role when one field must render differently in that block.
 */
export function FieldValue({
  field,
  value,
  role = 'display',
}: {
  field: Field
  value: unknown
  role?: FieldRole
}): React.ReactElement {
  const { primitives } = useBacklit()
  const roleName = `${field.kind}${role.charAt(0).toUpperCase()}${role.slice(1)}`
  const displayName = `${field.kind}Display`
  const registered = (primitives as Record<string, unknown>)[roleName] as
    FieldPrimitiveComponent | undefined

  if (registered === undefined && role !== 'display') {
    const warning = `${role}:${field.kind}`
    if (!warnedPrimitives.has(warning)) {
      warnedPrimitives.add(warning)
      console.warn(
        `[backlit] no primitive registered for role "${role}" and field kind "${field.kind}"; ` +
          'using the display primitive.'
      )
    }
  }

  const Primitive = (registered ??
    (primitives as Record<string, unknown>)[displayName] ??
    primitives.fallbackDisplay) as FieldPrimitiveComponent

  return <Primitive field={field} value={value} />
}
