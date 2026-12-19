/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useEffect, useMemo, useState } from 'react'

import { useData } from './data_provider.tsx'

/**
 * Return true once the current request exceeds the provider’s time limit.
 * Pass `null` when idle. Each new request gets a distinct object so it
 * starts with a fresh timer even if it reuses the previous request’s key.
 */
export function useIsRequestSlow(requestKey: string | null, generation = 0): boolean {
  const { slowAfterMilliseconds } = useData()
  const currentRequest = useMemo(
    () => (requestKey === null ? null : { requestKey, generation }),
    [requestKey, generation]
  )
  const [slowRequest, setSlowRequest] = useState<object | null>(null)

  useEffect(() => {
    if (currentRequest === null) {
      return
    }
    const timer = setTimeout(() => {
      setSlowRequest(currentRequest)
    }, slowAfterMilliseconds)
    return () => {
      clearTimeout(timer)
    }
  }, [currentRequest, slowAfterMilliseconds])

  return currentRequest !== null && slowRequest === currentRequest
}
