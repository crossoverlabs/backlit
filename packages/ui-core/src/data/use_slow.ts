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
 * True when the running request takes longer than `slowAfter` of the
 * provider. `request` names the running request, such as the hash of its
 * query key, and is `null` while no request runs.
 *
 * The value changes once for each request, so the hook renders once, not
 * each second. Each request is a new object, so a slow mark of an old
 * request does not stay on a new one, and a new request starts not slow.
 */
export function useSlow(request: string | null): boolean {
  const { slowAfter } = useData()
  const running = useMemo(() => (request === null ? null : { request }), [request])
  const [slowRequest, setSlowRequest] = useState<object | null>(null)

  useEffect(() => {
    if (running === null) {
      return
    }
    const timer = setTimeout(() => {
      setSlowRequest(running)
    }, slowAfter)
    return () => {
      clearTimeout(timer)
    }
  }, [running, slowAfter])

  return running !== null && slowRequest === running
}
