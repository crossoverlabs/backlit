/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RawStateValue } from '@usebacklit/protocol'
import type React from 'react'
import { createContext, use, useCallback, useMemo, useRef, useState } from 'react'

import { E_MISSING_URL_STATE_PROVIDER } from '../errors.ts'
import { useRouter } from '../router/router_provider.tsx'
import type { UrlStateWriteOptions } from '../types.ts'
import { StateQuery } from './state_query.ts'

type DependencyCounts = {
  defines: number
  depends: number
}

type RegistrationFlags = {
  isResultDefining: boolean
  isDependentOnResult: boolean
}

type PendingWrite = {
  baseLocation: object
  search: string
  stateQuery: StateQuery
}

/**
 * Tracks ref-counted `definesResult` and `dependsOnResult` registrations per
 * state scope (`'v'` or `'e:<embedId>'`) so sibling blocks sharing one key
 * register and unregister independently.
 */
class ScopeDependencyRegistry {
  readonly #scopes = new Map<string, Map<string, DependencyCounts>>()

  register(scopeKey: string, key: string, flags: RegistrationFlags): () => void {
    if (!flags.isResultDefining && !flags.isDependentOnResult) {
      return () => {}
    }

    let keys = this.#scopes.get(scopeKey)
    if (keys === undefined) {
      keys = new Map()
      this.#scopes.set(scopeKey, keys)
    }

    let counts = keys.get(key)
    if (counts === undefined) {
      counts = { defines: 0, depends: 0 }
      keys.set(key, counts)
    }

    if (flags.isResultDefining) {
      counts.defines += 1
    }
    if (flags.isDependentOnResult) {
      counts.depends += 1
    }

    return () => {
      if (flags.isResultDefining) {
        counts.defines -= 1
      }
      if (flags.isDependentOnResult) {
        counts.depends -= 1
      }
      if (counts.defines === 0 && counts.depends === 0) {
        keys.delete(key)
        if (keys.size === 0) {
          this.#scopes.delete(scopeKey)
        }
      }
    }
  }

  isResultDefining(scopeKey: string, key: string): boolean {
    return (this.#scopes.get(scopeKey)?.get(key)?.defines ?? 0) > 0
  }

  dependentKeys(scopeKey: string, excludingKey: string): string[] {
    const keys = this.#scopes.get(scopeKey)
    if (keys === undefined) {
      return []
    }
    const dependents: string[] = []
    for (const [entryKey, counts] of keys) {
      if (entryKey !== excludingKey && counts.depends > 0) {
        dependents.push(entryKey)
      }
    }
    return dependents
  }
}

/** Internal context contract shared by `useUrlState`, `useView`, and `useZone`. */
export type UrlStateContextValue = {
  readonly stateQuery: StateQuery
  readonly getLatestStateQuery: () => StateQuery
  readonly registerKeyDependency: (
    embedId: string | null,
    key: string,
    flags: RegistrationFlags
  ) => () => void
  readonly writeStateValue: (
    embedId: string | null,
    key: string,
    nextValue: RawStateValue | undefined,
    flags: { isResultDefining: boolean },
    writeOptions?: UrlStateWriteOptions
  ) => void
}

const UrlStateContext = createContext<UrlStateContextValue | null>(null)

/**
 * Owns Backlit's URL state (`v[...]` and `e[embedId][...]`) over the active
 * `RouterProvider`. Parses the raw query string with `picoquery`, tracks
 * per-scope `definesResult` / `dependsOnResult` registrations, and commits
 * atomic URL writes while preserving foreign host query parameters.
 */
export function UrlStateProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const router = useRouter()
  const { pathname, search } = router.useLocation()
  const navigate = router.useNavigate()
  const locationToken = useMemo(() => ({ pathname, search }), [pathname, search])
  const stateQuery = useMemo(() => new StateQuery(search), [search])
  const [registry] = useState(() => new ScopeDependencyRegistry())
  const pendingWriteRef = useRef<PendingWrite | null>(null)

  const getLatestStateQuery = useCallback(() => {
    const pending = pendingWriteRef.current
    if (pending !== null && pending.baseLocation === locationToken) {
      return pending.stateQuery
    }
    return stateQuery
  }, [locationToken, stateQuery])

  const registerKeyDependency = useCallback(
    (embedId: string | null, key: string, flags: RegistrationFlags) =>
      registry.register(embedId === null ? 'v' : `e:${embedId}`, key, flags),
    [registry]
  )

  const writeStateValue = useCallback(
    (
      embedId: string | null,
      key: string,
      nextValue: RawStateValue | undefined,
      flags: { isResultDefining: boolean },
      writeOptions?: UrlStateWriteOptions
    ) => {
      const pending = pendingWriteRef.current
      const isPending = pending !== null && pending.baseLocation === locationToken
      const currentSearch = isPending ? pending.search : search
      const currentQuery = isPending ? pending.stateQuery : stateQuery

      const scopeKey = embedId === null ? 'v' : `e:${embedId}`
      const shouldResetDependents =
        flags.isResultDefining || registry.isResultDefining(scopeKey, key)
      const clearKeys = shouldResetDependents ? registry.dependentKeys(scopeKey, key) : []

      const nextQuery = currentQuery.updateScope(embedId, key, nextValue, clearKeys)
      const nextSearch = nextQuery.toSearch()
      if (nextSearch === currentSearch) {
        return
      }

      pendingWriteRef.current = {
        baseLocation: locationToken,
        search: nextSearch,
        stateQuery: nextQuery,
      }
      navigate(`${pathname}${nextSearch}`, {
        replace: writeOptions?.replace === true,
        scroll: false,
      })
    },
    [locationToken, pathname, search, stateQuery, navigate, registry]
  )

  const value = useMemo<UrlStateContextValue>(
    () => ({ stateQuery, getLatestStateQuery, registerKeyDependency, writeStateValue }),
    [stateQuery, getLatestStateQuery, registerKeyDependency, writeStateValue]
  )

  return <UrlStateContext value={value}>{children}</UrlStateContext>
}

/**
 * Read the nearest `UrlStateProvider` context. Throws `E_MISSING_URL_STATE_PROVIDER`
 * outside a provider.
 */
export function useUrlStateContext(): UrlStateContextValue {
  const context = use(UrlStateContext)
  if (context === null) {
    throw new E_MISSING_URL_STATE_PROVIDER()
  }
  return context
}
