/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Slot } from '@usebacklit/protocol'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

import type { ZoneProblems } from '../types.ts'
import { useData } from './data_provider.tsx'

/** Shared empty list so `failed` keeps its reference when no zone has failed. */
const NO_FAILED_ZONES: string[] = []

/**
 * Gives the failed zones and slow state of the zones inside `content`, at any
 * depth. It reads the failed zones from the zone cache, and runs one timer for
 * the earliest running zone request instead of one timer per zone.
 *
 * Returns a new object only when the list of failed zone IDs or `slow` changes.
 */
export function useZoneProblems(content: Slot): ZoneProblems {
  const { zones, slowAfter } = useData()

  const subscribe = useCallback((listener: () => void) => zones.subscribe(listener), [zones])
  const failedSnapshot = useCallback(
    () => JSON.stringify(zones.failedIn(content)),
    [zones, content]
  )
  const failedJson = useSyncExternalStore(subscribe, failedSnapshot, () => '[]')
  const failed = useMemo(
    () => (failedJson === '[]' ? NO_FAILED_ZONES : (JSON.parse(failedJson) as string[])),
    [failedJson]
  )

  const [slow, setSlow] = useState(false)
  const slowRef = useRef(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined

    const setNextSlow = (next: boolean) => {
      if (slowRef.current !== next) {
        slowRef.current = next
        setSlow(next)
      }
    }

    const update = () => {
      if (timer !== undefined) {
        clearTimeout(timer)
        timer = undefined
      }

      const earliest = zones.earliestFetchStartIn(content)
      if (earliest === null) {
        setNextSlow(false)
        return
      }

      const remaining = earliest + slowAfter - Date.now()
      if (remaining <= 0) {
        setNextSlow(true)
        return
      }

      setNextSlow(false)
      timer = setTimeout(() => {
        timer = undefined
        update()
      }, remaining)
    }

    update()
    const unsubscribe = zones.subscribeFetches(update)
    return () => {
      unsubscribe()
      if (timer !== undefined) {
        clearTimeout(timer)
      }
    }
  }, [zones, content, slowAfter])

  return useMemo(() => ({ failed, slow }), [failed, slow])
}
