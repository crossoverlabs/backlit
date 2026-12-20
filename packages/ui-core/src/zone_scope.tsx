/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { createContext, use, useMemo } from 'react'

const ROOT_ZONE_PREFIX: readonly string[] = ['zone']

const ZoneScopeContext = createContext<readonly string[]>(ROOT_ZONE_PREFIX)

/**
 * Scope nested zones under a parent zone's query key prefix so refreshing the
 * parent cancels and resets only its descendants.
 */
export function ZoneScope({
  id,
  children,
}: {
  id: string
  children: React.ReactNode
}): React.ReactElement {
  const parentPrefix = use(ZoneScopeContext)
  const prefix = useMemo(() => [...parentPrefix, id], [parentPrefix, id])

  return <ZoneScopeContext value={prefix}>{children}</ZoneScopeContext>
}

/** Return the query key prefix for zones rendered inside the current scope. */
export function useZoneScope(): readonly string[] {
  return use(ZoneScopeContext)
}
