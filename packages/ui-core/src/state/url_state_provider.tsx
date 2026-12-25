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
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { E_MISSING_URL_STATE_PROVIDER } from '../errors.ts'
import { useRouter } from '../router/router_provider.tsx'
import type { UrlStateWriteOptions } from '../types.ts'
import { StateQuery } from './state_query.ts'

type DependencyCounts = {
  definesResultCount: number
  dependsOnResultCount: number
}

type RegistrationFlags = {
  definesResult: boolean
  dependsOnResult: boolean
}

type PendingLocationWrite = {
  basePathname: string
  baseSearch: string
  pathname: string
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

  /** Register a key's dependency flags in `scopeKey` and return its cleanup function. */
  register(scopeKey: string, key: string, flags: RegistrationFlags): () => void {
    if (!flags.definesResult && !flags.dependsOnResult) {
      return () => {}
    }

    let keys = this.#scopes.get(scopeKey)
    if (keys === undefined) {
      keys = new Map<string, DependencyCounts>()
      this.#scopes.set(scopeKey, keys)
    }

    let counts = keys.get(key)
    if (counts === undefined) {
      counts = { definesResultCount: 0, dependsOnResultCount: 0 }
      keys.set(key, counts)
    }

    if (flags.definesResult) {
      counts.definesResultCount += 1
    }
    if (flags.dependsOnResult) {
      counts.dependsOnResultCount += 1
    }

    return () => {
      if (flags.definesResult) {
        counts.definesResultCount -= 1
      }
      if (flags.dependsOnResult) {
        counts.dependsOnResultCount -= 1
      }
      if (counts.definesResultCount === 0 && counts.dependsOnResultCount === 0) {
        keys.delete(key)
        if (keys.size === 0) {
          this.#scopes.delete(scopeKey)
        }
      }
    }
  }

  /** Return true when at least one mounted hook marks `key` as `definesResult` in `scopeKey`. */
  isResultDefining(scopeKey: string, key: string): boolean {
    const counts = this.#scopes.get(scopeKey)?.get(key)
    return counts !== undefined && counts.definesResultCount > 0
  }

  /** Return every `dependsOnResult` key registered in `scopeKey` other than `excludingKey`. */
  dependentKeys(scopeKey: string, excludingKey: string): string[] {
    const keys = this.#scopes.get(scopeKey)
    if (keys === undefined) {
      return []
    }
    const dependents: string[] = []
    for (const [entryKey, counts] of keys) {
      if (entryKey !== excludingKey && counts.dependsOnResultCount > 0) {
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
  readonly register: (embedId: string | null, key: string, flags: RegistrationFlags) => () => void
  readonly write: (
    embedId: string | null,
    key: string,
    nextValue: RawStateValue | undefined,
    flags: { definesResult: boolean },
    writeOptions?: UrlStateWriteOptions
  ) => void
}

const UrlStateContext = createContext<UrlStateContextValue | null>(null)

/**
 * Hold any synchronous URL writes made before React commits the resulting
 * location update, clearing the buffer once `pathname` or `search` changes.
 */
function usePendingLocationWriteRef(
  pathname: string,
  search: string
): React.RefObject<PendingLocationWrite | null> {
  const pendingWriteRef = useRef<PendingLocationWrite | null>(null)

  useEffect(() => {
    pendingWriteRef.current = null
  }, [pathname, search])

  return pendingWriteRef
}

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
  const stateQuery = useMemo(() => new StateQuery(search), [search])
  const [registry] = useState(() => new ScopeDependencyRegistry())
  const pendingWriteRef = usePendingLocationWriteRef(pathname, search)

  const getLatestStateQuery = useCallback(() => {
    const pending = pendingWriteRef.current
    const isPendingForCurrentLocation =
      pending !== null && pending.basePathname === pathname && pending.baseSearch === search
    return isPendingForCurrentLocation ? pending.stateQuery : stateQuery
  }, [pendingWriteRef, pathname, search, stateQuery])

  const register = useCallback(
    (embedId: string | null, key: string, flags: RegistrationFlags) => {
      const scopeKey = embedId === null ? 'v' : `e:${embedId}`
      return registry.register(scopeKey, key, flags)
    },
    [registry]
  )

  const write = useCallback(
    (
      embedId: string | null,
      key: string,
      nextValue: RawStateValue | undefined,
      flags: { definesResult: boolean },
      writeOptions?: UrlStateWriteOptions
    ) => {
      const pending = pendingWriteRef.current
      const isPendingForCurrentLocation =
        pending !== null && pending.basePathname === pathname && pending.baseSearch === search
      const currentPathname = isPendingForCurrentLocation ? pending.pathname : pathname
      const currentSearch = isPendingForCurrentLocation ? pending.search : search
      const currentQuery = isPendingForCurrentLocation ? pending.stateQuery : stateQuery

      const scopeKey = embedId === null ? 'v' : `e:${embedId}`
      const shouldResetDependents = flags.definesResult || registry.isResultDefining(scopeKey, key)
      const dependentKeys = shouldResetDependents ? registry.dependentKeys(scopeKey, key) : []

      let nextQuery =
        embedId === null
          ? currentQuery.withViewValue(key, nextValue)
          : currentQuery.withEmbedValue(embedId, key, nextValue)

      if (dependentKeys.length > 0) {
        nextQuery =
          embedId === null
            ? nextQuery.withoutViewKeys(dependentKeys)
            : nextQuery.withoutEmbedKeys(embedId, dependentKeys)
      }

      const nextSearch = nextQuery.toSearch()
      if (nextSearch === currentSearch) {
        return
      }

      pendingWriteRef.current = {
        basePathname: pathname,
        baseSearch: search,
        pathname: currentPathname,
        search: nextSearch,
        stateQuery: nextQuery,
      }
      navigate(`${currentPathname}${nextSearch}`, {
        replace: writeOptions?.replace === true,
        scroll: false,
      })
    },
    [pendingWriteRef, pathname, search, stateQuery, navigate, registry]
  )

  const value = useMemo<UrlStateContextValue>(
    () => ({ stateQuery, getLatestStateQuery, register, write }),
    [stateQuery, getLatestStateQuery, register, write]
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
