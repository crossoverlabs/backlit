/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type {
  Field,
  FieldRole,
  LinkTargetAddress,
  LinkTargetValue,
  SearchParams,
} from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveComponent } from '../types.ts'

/** Missing role and kind pairs already reported by this client. */
const warnedPrimitives = new Set<string>()

/** Reads the navigation address attached to a display field. */
function linkAddress(field: Field): LinkTargetAddress | undefined {
  return 'link' in field ? field.link : undefined
}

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

  // The field first renders its complete display variant. Its link then
  // wraps that result without changing how the value itself is shown.
  const address = role === 'display' ? linkAddress(field) : undefined
  if (address !== undefined && typeof value === 'object' && value !== null) {
    const link = value as { value?: unknown } & LinkTargetValue
    const inner = <Primitive field={field} value={link.value} />
    const args = (link.args ?? []).map((member) => String(member ?? ''))
    const complete = args.every((member) => member !== '')

    if (!complete) {
      return inner
    }

    return (
      <LinkedValue address={address} args={args} search={link.search}>
        {inner}
      </LinkedValue>
    )
  }

  return <Primitive field={field} value={value} />
}

/** Wraps a field's rendered value in the host's link ([[0065]]). */
function LinkedValue({
  address,
  args,
  search,
  children,
}: {
  address: LinkTargetAddress
  args: string[]
  search: SearchParams | undefined
  children: React.ReactNode
}): React.ReactElement {
  const { link: Link } = useBacklit()

  return (
    <Link
      resource={address.resource}
      view={address.view}
      {...(args.length > 0 && { args })}
      {...(address.mode !== undefined && { mode: address.mode })}
      {...(search !== undefined && { search })}
      className="text-blue-700 underline"
    >
      {children}
    </Link>
  )
}
