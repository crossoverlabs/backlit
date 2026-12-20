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

import type { RequestState } from './types.ts'

type ScopeValue = {
  readonly zonePrefix: readonly string[]
  readonly state: RequestState
}

const ROOT_SCOPE: ScopeValue = {
  zonePrefix: ['zone'],
  state: 'ready',
}

const ScopeContext = createContext<ScopeValue>(ROOT_SCOPE)

/**
 * Scope a view's request state so descendant zones and blocks can read it
 * through `useRequestState()`. Resets any enclosing zone key prefix.
 */
export function ViewScope({
  state,
  children,
}: {
  state: RequestState
  children: React.ReactNode
}): React.ReactElement {
  const value = useMemo<ScopeValue>(() => ({ zonePrefix: ROOT_SCOPE.zonePrefix, state }), [state])

  return <ScopeContext value={value}>{children}</ScopeContext>
}

/**
 * Scope nested zones under a parent zone's query key prefix and request state.
 * Refreshing a parent cancels and resets only its descendants, and `'refreshing'`
 * propagates down to nested scopes.
 */
export function ZoneScope({
  id,
  state = 'ready',
  children,
}: {
  id: string
  state?: RequestState
  children: React.ReactNode
}): React.ReactElement {
  const parent = use(ScopeContext)
  const effectiveState = parent.state === 'refreshing' ? 'refreshing' : state
  const value = useMemo<ScopeValue>(
    () => ({ zonePrefix: [...parent.zonePrefix, id], state: effectiveState }),
    [parent.zonePrefix, id, effectiveState]
  )

  return <ScopeContext value={value}>{children}</ScopeContext>
}

/** Return the request state of the nearest enclosing view or zone (`'ready'` outside both). */
export function useRequestState(): RequestState {
  return use(ScopeContext).state
}

/** Return the query key prefix for zones rendered inside the current scope. */
export function useZoneScope(): readonly string[] {
  return use(ScopeContext).zonePrefix
}
