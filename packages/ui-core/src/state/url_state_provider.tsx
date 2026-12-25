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
import { createContext, use, useCallback, useMemo, useRef } from 'react'

import { E_MISSING_URL_STATE_PROVIDER } from '../errors.ts'
import { useRouter } from '../router/router_provider.tsx'
import type { UrlStateOptions, UrlStateWriteOptions } from '../types.ts'
import { StateQuery } from './state_query.ts'

type KeyRegistration = {
  embedId: string | null
  key: string
  definesResult: boolean
  dependsOnResult: boolean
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
  const stateQuery = useMemo(() => StateQuery.parse(search), [search])
  const registrationsRef = useRef(new Set<KeyRegistration>())

  const registerKeyDependency = useCallback(
    (embedId: string | null, key: string, options: UrlStateOptions) => {
      const entry: KeyRegistration = {
        embedId,
        key,
        definesResult: options.definesResult === true,
        dependsOnResult: options.dependsOnResult === true,
      }
      registrationsRef.current.add(entry)
      return () => {
        registrationsRef.current.delete(entry)
      }
    },
    []
  )

  const writeStateValue = useCallback(
    (
      embedId: string | null,
      key: string,
      nextValue: RawStateValue | undefined,
      writeOptions?: UrlStateWriteOptions
    ) => {
      const scopeEntries = [...registrationsRef.current].filter(
        (entry) => entry.embedId === embedId
      )
      const isResultDefiner = scopeEntries.some((entry) => entry.key === key && entry.definesResult)
      const clearKeys = isResultDefiner
        ? scopeEntries
            .filter((entry) => entry.dependsOnResult && entry.key !== key)
            .map((entry) => entry.key)
        : []

      const nextSearch = stateQuery.toSearchWith(embedId, key, nextValue, clearKeys)
      if (nextSearch === search) {
        return
      }

      navigate(`${pathname}${nextSearch}`, {
        replace: writeOptions?.replace === true,
        scroll: false,
      })
    },
    [pathname, search, stateQuery, navigate]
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
