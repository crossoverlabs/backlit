/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo } from 'react'

import { ViewAddressContext } from '../context.ts'

/**
 * Provides the address of one view, or of one zone in a view by its ID, to the
 * components below it ([[0189]]). The scope draws nothing and adds no element.
 *
 * The value gets a new identity only when a part of the address changes. A
 * caller gives a new `args` list on each render, so the list is compared by
 * its content and not by its identity.
 */
export function ViewAddressScope({
  resource,
  view,
  args,
  zone,
  children,
}: {
  resource: string
  view: string
  args?: string[] | undefined
  zone?: string | undefined
  children: React.ReactNode
}): React.ReactElement {
  const serializedArgs = JSON.stringify(args ?? [])

  const address = useMemo(
    () => ({
      resource,
      view,
      args: JSON.parse(serializedArgs) as string[],
      ...(zone !== undefined && { zone }),
    }),
    [resource, view, serializedArgs, zone]
  )

  return <ViewAddressContext value={address}>{children}</ViewAddressContext>
}
