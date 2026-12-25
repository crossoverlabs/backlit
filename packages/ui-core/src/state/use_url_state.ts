/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RawStateValue } from '@usebacklit/protocol'
import { useCallback, useEffect, useMemo } from 'react'

import { useCurrentZone } from '../scope.tsx'
import type { UrlStateOptions, UrlStateResult, UrlStateWriteOptions } from '../types.ts'
import { useUrlStateContext } from './url_state_provider.tsx'

/**
 * Read and write a single key in the active URL state scope (`v` outside any
 * `ZoneScope`, or `e[currentZone.id]` inside a `ZoneScope`).
 *
 * Writes default to history push (`replace: false`, `scroll: false`) and prune
 * empty values (`undefined`, `''`, `[]`, `{}`) from the URL. When a key marked
 * `definesResult` writes, every `dependsOnResult` key registered in the same
 * scope is removed in the same URL write.
 */
export function useUrlState(key: string, options?: UrlStateOptions): UrlStateResult {
  const { stateQuery, registerKeyDependency, writeStateValue } = useUrlStateContext()
  const currentZone = useCurrentZone()
  const embedId = currentZone === null ? null : currentZone.id
  const isResultDefining = options?.definesResult === true
  const isDependentOnResult = options?.dependsOnResult === true

  useEffect(
    () => registerKeyDependency(embedId, key, { isResultDefining, isDependentOnResult }),
    [registerKeyDependency, embedId, key, isResultDefining, isDependentOnResult]
  )

  const value = embedId === null ? stateQuery.viewValue(key) : stateQuery.embedValue(embedId, key)

  const set = useCallback(
    (next: RawStateValue | undefined, writeOptions?: UrlStateWriteOptions) => {
      writeStateValue(embedId, key, next, { isResultDefining }, writeOptions)
    },
    [writeStateValue, embedId, key, isResultDefining]
  )

  const clear = useCallback(
    (writeOptions?: UrlStateWriteOptions) => {
      writeStateValue(embedId, key, undefined, { isResultDefining }, writeOptions)
    },
    [writeStateValue, embedId, key, isResultDefining]
  )

  return useMemo(() => ({ value, set, clear }), [value, set, clear])
}
