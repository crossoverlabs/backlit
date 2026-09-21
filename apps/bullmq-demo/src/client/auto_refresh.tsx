import { useEffect } from 'react'
import { useZoneRefresh } from '@backlit/ui'

/** Data zones refresh independently. Forms remain outside the data zones. */
export function AutoRefresh() {
  const refresh = useZoneRefresh()
  useEffect(() => {
    let pending = false
    const timer = setInterval(() => {
      if (
        document.visibilityState !== 'visible' ||
        pending ||
        document.querySelector('[role="dialog"]')
      )
        return
      pending = true
      void refresh().finally(() => {
        pending = false
      })
    }, 5000)
    return () => clearInterval(timer)
  }, [refresh])
  return null
}
