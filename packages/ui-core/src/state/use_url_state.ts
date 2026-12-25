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
  const { stateQuery, register, write } = useUrlStateContext()
  const currentZone = useCurrentZone()
  const embedId = currentZone === null ? null : currentZone.id
  const definesResult = options?.definesResult === true
  const dependsOnResult = options?.dependsOnResult === true

  useEffect(
    () => register(embedId, key, { definesResult, dependsOnResult }),
    [register, embedId, key, definesResult, dependsOnResult]
  )

  const value = embedId === null ? stateQuery.viewValue(key) : stateQuery.embedValue(embedId, key)

  const set = useCallback(
    (next: RawStateValue | undefined, writeOptions?: UrlStateWriteOptions) => {
      write(embedId, key, next, { definesResult }, writeOptions)
    },
    [write, embedId, key, definesResult]
  )

  const clear = useCallback(
    (writeOptions?: UrlStateWriteOptions) => {
      write(embedId, key, undefined, { definesResult }, writeOptions)
    },
    [write, embedId, key, definesResult]
  )

  return useMemo(() => ({ value, set, clear }), [value, set, clear])
}
