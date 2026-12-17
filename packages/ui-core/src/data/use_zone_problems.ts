/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Slot } from '@usebacklit/protocol'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'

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
  const { zones, slowAfterMilliseconds } = useData()

  const subscribe = useCallback((listener: () => void) => zones.subscribe(listener), [zones])
  const failedSnapshot = useCallback(
    () => JSON.stringify(zones.failedIn(content)),
    [zones, content]
  )
  const emptySnapshot = useCallback(() => '[]', [])
  const failedJson = useSyncExternalStore(subscribe, failedSnapshot, emptySnapshot)
  const failed = useMemo(
    () => (failedJson === '[]' ? NO_FAILED_ZONES : (JSON.parse(failedJson) as string[])),
    [failedJson]
  )

  const [hasSlowZone, setHasSlowZone] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined

    const update = () => {
      if (timer !== undefined) {
        clearTimeout(timer)
        timer = undefined
      }

      const earliestFetchStartMilliseconds = zones.earliestFetchStartIn(content)
      if (earliestFetchStartMilliseconds === null) {
        setHasSlowZone(false)
        return
      }

      const remainingMilliseconds =
        earliestFetchStartMilliseconds + slowAfterMilliseconds - Date.now()
      if (remainingMilliseconds <= 0) {
        setHasSlowZone(true)
        return
      }

      setHasSlowZone(false)
      timer = setTimeout(() => {
        timer = undefined
        update()
      }, remainingMilliseconds)
    }

    update()
    const unsubscribe = zones.subscribeFetches(update)
    return () => {
      unsubscribe()
      if (timer !== undefined) {
        clearTimeout(timer)
      }
    }
  }, [zones, content, slowAfterMilliseconds])

  return useMemo(() => ({ failed, slow: hasSlowZone }), [failed, hasSlowZone])
}
