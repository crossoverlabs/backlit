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
import type { UrlStateOptions, UrlStateWriteOptions } from '../types.ts'
import { StateQuery } from './state_query.ts'

type DependencyCounts = {
  definesResult: number
  dependsOnResult: number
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

  register(scopeKey: string, key: string, options: UrlStateOptions): () => void {
    const definesResult = options.definesResult === true
    const dependsOnResult = options.dependsOnResult === true
    if (!definesResult && !dependsOnResult) {
      return () => {}
    }

    let keys = this.#scopes.get(scopeKey)
    if (keys === undefined) {
      keys = new Map()
      this.#scopes.set(scopeKey, keys)
    }

    let counts = keys.get(key)
    if (counts === undefined) {
      counts = { definesResult: 0, dependsOnResult: 0 }
      keys.set(key, counts)
    }

    if (definesResult) {
      counts.definesResult += 1
    }
    if (dependsOnResult) {
      counts.dependsOnResult += 1
    }

    return () => {
      if (definesResult) {
        counts.definesResult -= 1
      }
      if (dependsOnResult) {
        counts.dependsOnResult -= 1
      }
      if (counts.definesResult === 0 && counts.dependsOnResult === 0) {
        keys.delete(key)
        if (keys.size === 0) {
          this.#scopes.delete(scopeKey)
        }
      }
    }
  }

  definesResult(scopeKey: string, key: string): boolean {
    return (this.#scopes.get(scopeKey)?.get(key)?.definesResult ?? 0) > 0
  }

  dependentKeys(scopeKey: string, excludingKey: string): string[] {
    const keys = this.#scopes.get(scopeKey)
    if (keys === undefined) {
      return []
    }
    const dependents: string[] = []
    for (const [entryKey, counts] of keys) {
      if (entryKey !== excludingKey && counts.dependsOnResult > 0) {
        dependents.push(entryKey)
      }
    }
    return dependents
  }
}

/** Internal context contract shared by `useUrlState`, `useView`, and `useZone`. */
export type UrlStateContextValue = {
  readonly stateQuery: StateQuery
  readonly registerKeyDependency: (
    embedId: string | null,
    key: string,
    options: UrlStateOptions
  ) => () => void
  readonly writeStateValue: (
    embedId: string | null,
    key: string,
    nextValue: RawStateValue | undefined,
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
  const stateQuery = useMemo(() => StateQuery.parse(search), [search])
  const [registry] = useState(() => new ScopeDependencyRegistry())
  const pendingWriteRef = useRef<PendingWrite | null>(null)

  const registerKeyDependency = useCallback(
    (embedId: string | null, key: string, options: UrlStateOptions) =>
      registry.register(embedId === null ? 'v' : `e:${embedId}`, key, options),
    [registry]
  )

  const writeStateValue = useCallback(
    (
      embedId: string | null,
      key: string,
      nextValue: RawStateValue | undefined,
      writeOptions?: UrlStateWriteOptions
    ) => {
      const pending = pendingWriteRef.current
      const isPending = pending !== null && pending.baseLocation === locationToken
      const currentSearch = isPending ? pending.search : search
      const currentQuery = isPending ? pending.stateQuery : stateQuery

      const scopeKey = embedId === null ? 'v' : `e:${embedId}`
      const clearKeys = registry.definesResult(scopeKey, key)
        ? registry.dependentKeys(scopeKey, key)
        : []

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
    () => ({ stateQuery, registerKeyDependency, writeStateValue }),
    [stateQuery, registerKeyDependency, writeStateValue]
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
