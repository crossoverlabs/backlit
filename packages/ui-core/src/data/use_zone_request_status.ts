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

import type { ZoneRequestStatus } from '../types.ts'
import { useData } from './data_provider.tsx'

/** Reuse the empty list so its reference stays stable between renders. */
const NO_FAILED_ZONE_IDS: string[] = []

/**
 * Return failed zone IDs and whether any zone request is slow. Include nested
 * zones and use one timer for the oldest active request.
 */
export function useZoneRequestStatus(content: Slot): ZoneRequestStatus {
  const { zones, slowAfterMilliseconds } = useData()

  const subscribe = useCallback((listener: () => void) => zones.subscribe(listener), [zones])
  const getFailedZoneIdsSnapshot = useCallback(
    () => JSON.stringify(zones.getFailedZoneIds(content)),
    [zones, content]
  )
  const getEmptySnapshot = useCallback(() => '[]', [])
  const failedZoneIdsJson = useSyncExternalStore(
    subscribe,
    getFailedZoneIdsSnapshot,
    getEmptySnapshot
  )
  const failedZoneIds = useMemo(
    () =>
      failedZoneIdsJson === '[]' ? NO_FAILED_ZONE_IDS : (JSON.parse(failedZoneIdsJson) as string[]),
    [failedZoneIdsJson]
  )

  const [hasSlowZone, setHasSlowZone] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined

    const updateSlowZoneStatus = () => {
      if (timer !== undefined) {
        clearTimeout(timer)
        timer = undefined
      }

      const earliestFetchStartMilliseconds = zones.getEarliestFetchStartMilliseconds(content)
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
        updateSlowZoneStatus()
      }, remainingMilliseconds)
    }

    updateSlowZoneStatus()
    const unsubscribe = zones.subscribeToFetchesAndCacheWrites(updateSlowZoneStatus)
    return () => {
      unsubscribe()
      if (timer !== undefined) {
        clearTimeout(timer)
      }
    }
  }, [zones, content, slowAfterMilliseconds])

  return useMemo(() => ({ failedZoneIds, hasSlowZone }), [failedZoneIds, hasSlowZone])
}
