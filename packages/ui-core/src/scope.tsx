/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneAddress } from '@usebacklit/protocol'
import type React from 'react'
import { createContext, use, useMemo } from 'react'

import { ZoneQueryAddress } from './queries/zone_query_address.ts'
import type { CurrentZone, RequestState } from './types.ts'

type ScopeValue = {
  readonly zonePrefix: readonly string[]
  readonly state: RequestState
  readonly currentZone: CurrentZone | null
}

const ROOT_SCOPE: ScopeValue = {
  zonePrefix: ZoneQueryAddress.rootQueryKey,
  state: 'ready',
  currentZone: null,
}

const ScopeContext = createContext<ScopeValue>(ROOT_SCOPE)

/**
 * Scope a view's request state so descendant zones and blocks can read it
 * through `useRequestState()`. Resets any enclosing zone key prefix and
 * clears the enclosing zone returned by `useCurrentZone()`.
 */
export function ViewScope({
  state,
  children,
}: {
  state: RequestState
  children: React.ReactNode
}): React.ReactElement {
  const value = useMemo<ScopeValue>(
    () => ({ zonePrefix: ROOT_SCOPE.zonePrefix, state, currentZone: null }),
    [state]
  )

  return <ScopeContext value={value}>{children}</ScopeContext>
}

/**
 * Scope nested zones under a parent zone's query key prefix, request state,
 * and current zone identity. Refreshing a parent cancels and resets only its
 * descendants, and `'refreshing'` propagates down to nested scopes.
 */
export function ZoneScope({
  id,
  address,
  state = 'ready',
  children,
}: {
  id: string
  address: ZoneAddress
  state?: RequestState
  children: React.ReactNode
}): React.ReactElement {
  const parent = use(ScopeContext)
  const effectiveState = parent.state === 'refreshing' ? 'refreshing' : state
  const value = useMemo<ScopeValue>(
    () => ({
      zonePrefix: ZoneQueryAddress.scopePrefix(parent.zonePrefix, id),
      state: effectiveState,
      currentZone: { id, address },
    }),
    [parent.zonePrefix, id, address, effectiveState]
  )

  return <ScopeContext value={value}>{children}</ScopeContext>
}

/** Return the request state of the nearest enclosing view or zone (`'ready'` outside both). */
export function useRequestState(): RequestState {
  return use(ScopeContext).state
}

/** Return the nearest enclosing mounted zone, or `null` outside any zone or after a `ViewScope` reset. */
export function useCurrentZone(): CurrentZone | null {
  return use(ScopeContext).currentZone
}

/** Return the query key prefix for zones rendered inside the current scope. */
export function useZoneScope(): readonly string[] {
  return use(ScopeContext).zonePrefix
}
